"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { createAdminClient } from "@/lib/supabase/admin";

export type ResultadoDono = { ok: boolean; mensagem: string; link?: string } | null;

const texto = (v: FormDataEntryValue | null) => String(v ?? "").trim();
/** Data digitada (AAAA-MM-DD) vira o fim daquele dia no horário de Brasília; vazio vira "sem prazo" (nulo). */
const fimDoDia = (d: string) => (d === "" ? null : `${d}T23:59:59-03:00`);

async function rodar(nome: string, args: Record<string, unknown>, ok: string): Promise<ResultadoDono> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc(nome, args);
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/dono");
  return { ok: true, mensagem: ok };
}

/** Prorroga ou reativa; campo vazio = sem prazo. */
export async function definirAcesso(_a: ResultadoDono, f: FormData) {
  return rodar("owner_set_access", { p_store: texto(f.get("loja")), p_access_until: fimDoDia(texto(f.get("data"))) }, "Acesso atualizado.");
}

export async function registrarPagamento(_a: ResultadoDono, f: FormData) {
  const data = texto(f.get("data"));
  if (data === "") return { ok: false, mensagem: mensagemDeErro("data_invalida") };
  return rodar("owner_mark_paid", { p_store: texto(f.get("loja")), p_paid_until: fimDoDia(data) }, "Pagamento registrado.");
}

export async function bloquearLoja(_a: ResultadoDono, f: FormData) {
  return rodar("owner_block", { p_store: texto(f.get("loja")) }, "Loja bloqueada.");
}

/** Cria o convite e devolve o caminho do link (o dono envia ao parceiro; o envio automático por e-mail depende do SMTP). */
export async function convidarParceiro(_a: ResultadoDono, f: FormData): Promise<ResultadoDono> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("owner_invite_partner", {
    p_email: texto(f.get("email")),
    p_access_until: fimDoDia(texto(f.get("data"))),
    p_label: texto(f.get("rotulo")),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/dono");
  return { ok: true, mensagem: "Convite criado. Envie este link ao parceiro:", link: `/convite/${data}` };
}

export async function trocarCnpj(_a: ResultadoDono, f: FormData) {
  const r = await rodar("owner_change_cnpj", { p_store: texto(f.get("loja")), p_cnpj: texto(f.get("cnpj")) }, "CNPJ alterado.");
  if (r?.ok) revalidatePath(`/dono/loja/${texto(f.get("loja"))}`);
  return r;
}

export async function excluirGestor(_a: ResultadoDono, f: FormData) {
  const sucessor = texto(f.get("sucessor"));
  const r = await rodar(
    "owner_remove_manager",
    { p_store: texto(f.get("loja")), p_user: texto(f.get("pessoa")), p_successor: sucessor === "" ? null : sucessor },
    "Gestor excluído.",
  );
  if (r?.ok) revalidatePath(`/dono/loja/${texto(f.get("loja"))}`);
  return r;
}

/**
 * Adiciona outro dono pelo e-mail. Se a pessoa ainda não tem conta, cria a conta (só depois de o banco
 * confirmar que quem pede é dono) e pede que ela defina a senha em "Primeiro acesso".
 */
export async function adicionarDono(_a: ResultadoDono, f: FormData): Promise<ResultadoDono> {
  const email = texto(f.get("email")).toLowerCase();
  const supabase = await createServerClient();
  let criou = false;
  let { error } = await supabase.rpc("owner_add_owner", { p_email: email });
  if (error && error.message.includes("usuario_nao_encontrado")) {
    const { error: erroConta } = await createAdminClient().auth.admin.createUser({ email, email_confirm: true });
    if (erroConta) return { ok: false, mensagem: "Não foi possível criar a conta deste e-mail. Confira se ele está certo." };
    criou = true;
    ({ error } = await supabase.rpc("owner_add_owner", { p_email: email }));
  }
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/dono");
  return {
    ok: true,
    mensagem: criou
      ? `Dono adicionado. Peça para abrir a página "Primeiro acesso" (/primeiro-acesso) e usar o e-mail ${email} para criar a senha.`
      : "Dono adicionado.",
  };
}

export async function removerDono(_a: ResultadoDono, f: FormData) {
  return rodar("owner_remove_owner", { p_user: texto(f.get("pessoa")) }, "Dono removido.");
}

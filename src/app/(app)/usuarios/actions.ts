"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export type Resultado = { ok: boolean; mensagem: string } | null;

const NIVEIS_CONVIDAVEIS = ["supervisor", "seller", "cashier"];

/**
 * Cadastra uma pessoa na loja de quem está logado. Quem pode: só quem tem a permissão
 * "manage_users" (conferida no banco). A pessoa depois define a própria senha em /primeiro-acesso.
 */
export async function cadastrarUsuario(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, mensagem: mensagemDeErro("nao_autenticado") };

  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_users" });
  if (!pode) return { ok: false, mensagem: mensagemDeErro("sem_permissao") };

  const { data: meu } = await supabase.from("profiles").select("store_id").eq("user_id", auth.user.id).single();
  if (!meu) return { ok: false, mensagem: mensagemDeErro("sem_permissao") };

  const nome = String(formData.get("nome") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const celular = String(formData.get("celular") ?? "").trim();
  const nivel = String(formData.get("nivel") ?? "");
  if (!nome || !email || !celular) return { ok: false, mensagem: mensagemDeErro("campos_obrigatorios") };
  if (!NIVEIS_CONVIDAVEIS.includes(nivel)) return { ok: false, mensagem: mensagemDeErro("ninguem_vira_gestor") };

  const admin = createAdminClient();
  const { data: criado, error: erroAuth } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (erroAuth || !criado.user) {
    return { ok: false, mensagem: "Não foi possível cadastrar este e-mail. Ele pode já estar em uso." };
  }

  const { error } = await admin.rpc("create_profile", {
    p_user: criado.user.id,
    p_store: meu.store_id,
    p_name: nome,
    p_role: nivel,
    p_phone: celular,
  });
  if (error) {
    await admin.auth.admin.deleteUser(criado.user.id); // não deixa conta solta sem loja
    return { ok: false, mensagem: mensagemDeErro(error.message) };
  }

  revalidatePath("/usuarios");
  return { ok: true, mensagem: `${nome} cadastrado(a). Peça para abrir a página "Primeiro acesso" e usar o e-mail ${email}.` };
}

/** Ativa ou inativa uma pessoa da loja (a regra e a permissão estão no banco). */
export async function alternarAtivo(formData: FormData): Promise<void> {
  const supabase = await createServerClient();
  await supabase.rpc("set_user_active", {
    p_user: String(formData.get("usuario")),
    p_active: formData.get("ativar") === "1",
  });
  revalidatePath("/usuarios");
}

/** Corrige o nome de uma pessoa da loja. Só o gestor; a regra está no banco. */
export async function corrigirNome(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("rename_user", {
    p_user: String(formData.get("usuario")),
    p_name: String(formData.get("nome") ?? ""),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/", "layout"); // o nome também aparece no menu
  return { ok: true, mensagem: "Nome corrigido." };
}

/** Nomeia outra pessoa como gestora. Quem nomeia continua gestor (não há troca). A regra está no banco. */
export async function nomearGestor(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("set_role", { p_user: String(formData.get("usuario")), p_role: "manager" });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/usuarios");
  return { ok: true, mensagem: "Gestor nomeado." };
}

/** Define (ou remove) a escala de uma pessoa. Só o gestor; a regra está no banco. Sem dias marcados remove a escala. */
export async function definirEscala(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const dias = formData.getAll("dias").map((d) => Number(d));
  const inicio = String(formData.get("inicio") ?? "");
  const fim = String(formData.get("fim") ?? "");
  const remover = dias.length === 0 && inicio === "" && fim === "";
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("set_user_schedule", {
    p_user: String(formData.get("usuario")),
    p_days: remover ? null : dias,
    p_starts: remover ? null : inicio || null,
    p_ends: remover ? null : fim || null,
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/usuarios");
  return { ok: true, mensagem: remover ? "Escala removida: a pessoa segue o expediente da loja." : "Escala salva." };
}

/** Libera a pessoa fora da escala até uma hora combinada (no máximo 24 h), com motivo. */
export async function liberarTemporariamente(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const horas = Number(formData.get("horas"));
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("grant_override", {
    p_user: String(formData.get("usuario")),
    p_until: new Date(Date.now() + horas * 3600 * 1000).toISOString(),
    p_reason: String(formData.get("motivo") ?? ""),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/usuarios");
  return { ok: true, mensagem: `Liberado por ${horas} hora(s).` };
}

/** Pausa o acesso de uma pessoa agora, com motivo (gestor ou supervisor). A regra está no banco. */
export async function pausarAcesso(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("pause_user", {
    p_user: String(formData.get("usuario")),
    p_reason: String(formData.get("motivo") ?? ""),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/usuarios");
  return { ok: true, mensagem: "Acesso pausado." };
}

/** Tira a pausa: a pessoa volta a acessar na ação seguinte. */
export async function liberarPausa(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("unpause_user", { p_user: String(formData.get("usuario")) });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/usuarios");
  return { ok: true, mensagem: "Acesso liberado." };
}

/** Um gestor exclui outro gestor: o principal exclui qualquer um; os demais, só quem nomearam. */
export async function excluirGestor(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("remove_manager", { p_user: String(formData.get("usuario")) });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/usuarios");
  return { ok: true, mensagem: "Gestor excluído." };
}

/** Pedido de saída do próprio gestor. O principal indica quem assume; depois disso a conta dele é encerrada e ele sai do sistema. */
export async function pedirMinhaExclusao(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const sucessor = String(formData.get("sucessor") ?? "");
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("leave_management", { p_successor: sucessor === "" ? null : sucessor });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  await supabase.auth.signOut();
  redirect("/login");
}

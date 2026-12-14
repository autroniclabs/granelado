"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

// Resultado das operações de estoque. `etiquetaDe` (quando há) é o grupo cuja etiqueta deve ser impressa.
export type ResultadoEstoque = { ok: boolean; mensagem: string; etiquetaDe?: string; copias?: number } | null;

const num = (v: FormDataEntryValue | null) => String(v ?? "").trim().replace(",", ".");
const texto = (v: FormDataEntryValue | null) => String(v ?? "");

/** Inclui uma quantidade de um produto: sempre cria um grupo novo (R4/R6). */
export async function incluirGrupo(_a: ResultadoEstoque, f: FormData): Promise<ResultadoEstoque> {
  // Uma etiqueta para cada unidade incluída (2,5 viram 3), de 1 a 60.
  const copias = Math.min(Math.max(Math.ceil(Number(num(f.get("quantidade")))) || 1, 1), 60);
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("include_group", {
    p_product: texto(f.get("produto")),
    p_qty: num(f.get("quantidade")),
    p_copies: copias,
    p_reason: texto(f.get("motivo")),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/estoque");
  return { ok: true, mensagem: `Grupo ${data[0].code} criado.`, etiquetaDe: data[0].group_id, copias };
}

/** Baixa por perda ou ajuste (R12). */
export async function darBaixa(_a: ResultadoEstoque, f: FormData): Promise<ResultadoEstoque> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("write_off", {
    p_group: texto(f.get("grupo")),
    p_qty: num(f.get("quantidade")),
    p_reason: texto(f.get("motivo")),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/estoque");
  return { ok: true, mensagem: "Baixa registrada." };
}

/** Exclui o grupo: o saldo sai do estoque e a etiqueta deixa de valer (R9). */
export async function excluirGrupo(_a: ResultadoEstoque, f: FormData): Promise<ResultadoEstoque> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("exclude_group", {
    p_group: texto(f.get("grupo")),
    p_reason: texto(f.get("motivo")),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/estoque");
  return { ok: true, mensagem: "Grupo excluído." };
}

/** Etiqueta extraviada: cria um grupo novo com o mesmo saldo e já abre a impressão da nova etiqueta. */
export async function substituirEtiqueta(_a: ResultadoEstoque, f: FormData): Promise<ResultadoEstoque> {
  const supabase = await createServerClient();
  const { data: codigo, error } = await supabase.rpc("replace_label", {
    p_group: texto(f.get("grupo")),
    p_reason: texto(f.get("motivo")),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  const { data: novo } = await supabase.from("groups").select("id").eq("code", codigo).maybeSingle();
  revalidatePath("/estoque");
  return { ok: true, mensagem: `Nova etiqueta: ${codigo}.`, etiquetaDe: novo?.id, copias: 1 };
}

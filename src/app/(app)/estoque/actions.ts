"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { ehInteiroPositivo, MENSAGEM_INTEIRO } from "@/lib/inteiro";

// Resultado das operações de estoque. `etiquetaDe` (quando há) é o grupo cuja etiqueta deve ser impressa.
export type ResultadoEstoque = { ok: boolean; mensagem: string; etiquetaDe?: string; copias?: number } | null;

const num = (v: FormDataEntryValue | null) => String(v ?? "").trim().replace(",", ".");
const texto = (v: FormDataEntryValue | null) => String(v ?? "");

/** Inclui uma quantidade de um produto: sempre cria um grupo novo (R4/R6). */
export async function incluirGrupo(_a: ResultadoEstoque, f: FormData): Promise<ResultadoEstoque> {
  // A entrada é sempre em número inteiro, na unidade de venda (menos de 1 kg se registra em g, e assim por diante).
  const quantidade = num(f.get("quantidade"));
  if (!ehInteiroPositivo(quantidade) || quantidade.includes(".")) return { ok: false, mensagem: MENSAGEM_INTEIRO };
  // Uma etiqueta para cada unidade incluída, de 1 a 60.
  const copias = Math.min(Number(quantidade), 60);
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("include_group", {
    p_product: texto(f.get("produto")),
    p_qty: quantidade,
    p_copies: copias,
    p_reason: texto(f.get("motivo")),
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/estoque");
  return { ok: true, mensagem: `Grupo ${data[0].code} criado.`, etiquetaDe: data[0].group_id, copias };
}

/** Baixa por perda ou ajuste (R12). */
export async function darBaixa(_a: ResultadoEstoque, f: FormData): Promise<ResultadoEstoque> {
  const quantidade = num(f.get("quantidade"));
  if (!ehInteiroPositivo(quantidade) || quantidade.includes(".")) return { ok: false, mensagem: MENSAGEM_INTEIRO };
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("write_off", {
    p_group: texto(f.get("grupo")),
    p_qty: quantidade,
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

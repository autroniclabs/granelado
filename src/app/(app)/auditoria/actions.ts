"use server";

import { MENSAGEM_INTEIRO } from "@/lib/inteiro";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export type ResultadoAuditoria = { ok: boolean; mensagem: string } | null;
export type Divergencia = { code: number; product_name: string; balance: number; movements_sum: number; difference: number };
export type ResultadoConsistencia = { ok: boolean; mensagem: string; divergencias: Divergencia[] } | null;

const texto = (v: FormDataEntryValue | null) => String(v ?? "");

/** Abre uma auditoria (de um produto ou de todos) e vai para a tela de contagem. */
export async function abrirAuditoria(_a: ResultadoAuditoria, f: FormData): Promise<ResultadoAuditoria> {
  const produto = texto(f.get("produto"));
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("open_audit", { p_product: produto === "" ? null : produto });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  redirect(`/auditoria/${data}`);
}

/** Compara o saldo de cada grupo com a soma dos seus movimentos. Só lê; nunca corrige nada. */
export async function verificarConsistencia(): Promise<ResultadoConsistencia> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("check_consistency");
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message), divergencias: [] };
  const divergencias = (data ?? []).map((d: Divergencia) => ({
    code: d.code,
    product_name: d.product_name,
    balance: Number(d.balance),
    movements_sum: Number(d.movements_sum),
    difference: Number(d.difference),
  }));
  return {
    ok: true,
    mensagem: divergencias.length === 0 ? "Tudo certo: o saldo de todos os grupos bate com os seus movimentos." : `${divergencias.length} grupo(s) com diferença.`,
    divergencias,
  };
}

export type ResultadoContagem =
  | { ok: true; code: number; counted: string; difference: number; movedSinceRead: boolean }
  | { ok: false; mensagem: string }
  | null;

/** Grava a quantidade encontrada de um grupo. Nunca altera o saldo. */
export async function registrarContagem(auditoria: string, code: number, counted: string): Promise<ResultadoContagem> {
  const valor = counted.trim().replace(",", ".");
  if (!Number.isInteger(code) || code <= 0) return { ok: false, mensagem: mensagemDeErro("etiqueta_invalida") };
  // Contagem é número inteiro (pode ser 0, se não restou nada).
  if (!/^\d+$/.test(valor)) return { ok: false, mensagem: MENSAGEM_INTEIRO.replace("inteiro, sem vírgula", "inteiro, sem vírgula (pode ser 0)") };
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("record_count", { p_audit: auditoria, p_group_code: code, p_counted: valor });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  if (!Array.isArray(data) || data.length === 0) return { ok: false, mensagem: mensagemDeErro("etiqueta_invalida") };
  revalidatePath(`/auditoria/${auditoria}`);
  return { ok: true, code, counted: valor, difference: Number(data[0].difference), movedSinceRead: data[0].moved_since_read };
}

/** Encerra a auditoria: a partir daí só dá para ver e baixar o relatório. */
export async function encerrarAuditoria(_a: ResultadoAuditoria, f: FormData): Promise<ResultadoAuditoria> {
  const id = texto(f.get("auditoria"));
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("close_audit", { p_audit: id });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath(`/auditoria/${id}`);
  revalidatePath("/auditoria");
  return { ok: true, mensagem: "Auditoria encerrada." };
}

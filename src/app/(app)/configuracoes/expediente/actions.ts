"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export type Resultado = { ok: boolean; mensagem: string } | null;

/** Define o expediente da loja. Sem nenhum dia marcado e sem horários, remove a restrição. A regra está no banco. */
export async function salvarExpediente(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const dias = formData.getAll("dias").map((d) => Number(d));
  const abre = String(formData.get("abre") ?? "");
  const fecha = String(formData.get("fecha") ?? "");
  const semRestricao = dias.length === 0 && abre === "" && fecha === "";

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("set_store_hours", {
    p_opens: semRestricao ? null : abre || null,
    p_closes: semRestricao ? null : fecha || null,
    p_days: semRestricao ? null : dias,
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/configuracoes/expediente");
  return { ok: true, mensagem: semRestricao ? "Expediente removido: a loja funciona sem restrição de horário." : "Expediente salvo." };
}

/** Troca o fuso horário da loja. Só o gestor; o banco só aceita nomes de fuso válidos. */
export async function salvarFuso(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("set_store_timezone", { p_tz: String(formData.get("fuso") ?? "") });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/configuracoes/expediente");
  return { ok: true, mensagem: "Fuso horário salvo." };
}

"use server";

import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

/** Registra no log uma reimpressão com o motivo (exige a permissão de incluir estoque, conferida no banco). */
export async function registrarReimpressao(groupId: string, motivo: string): Promise<{ ok: boolean; mensagem: string }> {
  const supabase = await createServerClient();
  // O banco só tira espaços; o trim daqui também tira tab e enter.
  const { error } = await supabase.rpc("log_reprint", { p_group: groupId, p_reason: motivo.trim() });
  if (!error) return { ok: true, mensagem: "" };
  const mensagem = error.message === "motivo_obrigatorio" ? "Informe o motivo da reimpressão." : mensagemDeErro(error.message);
  return { ok: false, mensagem };
}

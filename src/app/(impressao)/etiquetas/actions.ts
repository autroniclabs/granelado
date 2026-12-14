"use server";

import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

/** Registra no log uma reimpressão (exige a permissão de incluir estoque, conferida no banco). */
export async function registrarReimpressao(groupId: string): Promise<{ ok: boolean; mensagem: string }> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("log_reprint", { p_group: groupId });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  return { ok: true, mensagem: "" };
}

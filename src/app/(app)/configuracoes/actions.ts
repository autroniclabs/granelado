"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export type Resultado = { ok: boolean; mensagem: string } | null;

/** Troca o fuso horário da loja. Só o gestor; o banco só aceita nomes de fuso válidos. */
export async function salvarFuso(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("set_store_timezone", { p_tz: String(formData.get("fuso") ?? "") });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/configuracoes");
  revalidatePath("/configuracoes/expediente");
  return { ok: true, mensagem: "Fuso horário salvo." };
}

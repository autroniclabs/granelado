"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export type Resultado = { ok: boolean; mensagem: string } | null;

/** Aprova ou recusa um aparelho que está esperando. Quem pode e as regras estão no banco. */
export async function decidirAparelho(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const aprovar = formData.get("decisao") === "aprovar";
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("decide_device", { p_device: String(formData.get("aparelho") ?? ""), p_approve: aprovar });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/aparelhos");
  return { ok: true, mensagem: aprovar ? "Aparelho aprovado." : "Aparelho recusado." };
}

/** Revoga um aparelho aprovado: ele deixa de entrar e a vaga é liberada. */
export async function revogarAparelho(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("revoke_device", { p_device: String(formData.get("aparelho") ?? "") });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/aparelhos");
  return { ok: true, mensagem: "Aparelho revogado." };
}

/** Marca os avisos como lidos (some do painel). */
export async function marcarAvisosVistos(): Promise<void> {
  const supabase = await createServerClient();
  await supabase.rpc("mark_alerts_seen");
  revalidatePath("/aparelhos");
}

"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export type ResultadoPedido = { ok: boolean; mensagem: string } | null;

// As regras e as permissões ficam no banco; aqui só chamamos a função e traduzimos o erro.
async function chamar(fn: "release_order" | "cancel_order" | "refund_order", args: Record<string, unknown>): Promise<ResultadoPedido> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  revalidatePath("/caixa");
  return { ok: true, mensagem: "Feito." };
}

export async function liberarPedido(_anterior: ResultadoPedido, formData: FormData): Promise<ResultadoPedido> {
  return chamar("release_order", { p_order: String(formData.get("pedido")) });
}

export async function cancelarPedido(_anterior: ResultadoPedido, formData: FormData): Promise<ResultadoPedido> {
  return chamar("cancel_order", { p_order: String(formData.get("pedido")), p_reason: String(formData.get("motivo") ?? "") });
}

export async function estornarPedido(_anterior: ResultadoPedido, formData: FormData): Promise<ResultadoPedido> {
  return chamar("refund_order", { p_order: String(formData.get("pedido")), p_reason: String(formData.get("motivo") ?? "") });
}

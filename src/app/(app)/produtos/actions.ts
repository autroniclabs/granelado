"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { ehInteiroPositivo, MENSAGEM_INTEIRO } from "@/lib/inteiro";

export type ResultadoProduto = { ok: boolean; mensagem: string } | null;

const numero = (v: FormDataEntryValue | null) => String(v ?? "").trim().replace(",", ".");

/** Cria ou edita um produto. As regras e a permissão são conferidas no banco (save_product). */
export async function salvarProduto(_anterior: ResultadoProduto, formData: FormData): Promise<ResultadoProduto> {
  const supabase = await createServerClient();
  const id = String(formData.get("id") ?? "") || null;
  const sku = String(formData.get("sku") ?? "");
  // Menor fração e máximo também são números inteiros: o pedido do vendedor anda de fração em fração.
  if (!ehInteiroPositivo(numero(formData.get("fracao_minima"))) || !ehInteiroPositivo(numero(formData.get("quantidade_maxima")))) {
    return { ok: false, mensagem: MENSAGEM_INTEIRO };
  }

  const { error } = await supabase.rpc("save_product", {
    p_id: id,
    p_sku: sku,
    p_name: String(formData.get("nome") ?? ""),
    p_sale_unit: String(formData.get("unidade_venda") ?? ""),
    // O sistema não converte unidades: tudo é na unidade de venda (unidade de compra e conversão não são mais pedidas).
    p_purchase_unit: null,
    p_conversion: 1,
    p_min_fraction: numero(formData.get("fracao_minima")),
    p_max_qty: numero(formData.get("quantidade_maxima")),
    p_reversible: formData.get("estorno") === "on",
  });

  if (error) {
    if (error.message === "sku_duplicado") {
      // O banco informa o produto que já usa este código: mostramos qual é.
      const { data: original } = await supabase
        .from("products")
        .select("name, sku")
        .eq("id", error.details ?? "")
        .maybeSingle();
      const quem = original ? `: "${original.name}" (código ${original.sku})` : "";
      return { ok: false, mensagem: `Este código já está em uso por outro produto${quem}.` };
    }
    return { ok: false, mensagem: mensagemDeErro(error.message) };
  }
  revalidatePath("/produtos");
  return { ok: true, mensagem: "Produto salvo." };
}

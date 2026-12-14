"use server";

import { ehInteiroPositivo, MENSAGEM_INTEIRO } from "@/lib/inteiro";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { fromThousandths, toThousandths } from "@/lib/quantity";

export type GrupoDaTela = { id: string; code: number; balance: string; initial_qty: string };
export type DadosProduto = {
  productId: string;
  nome: string;
  unidade: string;
  fracaoMinima: string;
  saldoTotal: string;
  grupos: GrupoDaTela[];
  grupoAbertoId: string | null;
};
export type RespostaLeitura =
  | { ok: true; dados: DadosProduto; lidoId: string | null }
  | { ok: false; mensagem: string };
export type ProdutoBusca = { id: string; name: string; sku: string };

// Reúne o que a tela precisa de um produto. Quem filtra a loja é o banco (RLS e funções).
async function dadosDoProduto(supabase: SupabaseClient, productId: string): Promise<DadosProduto | null> {
  const { data: produto } = await supabase
    .from("products")
    .select("id, name, sale_unit, min_fraction, active")
    .eq("id", productId)
    .maybeSingle();
  if (!produto || !produto.active) return null;

  const { data: grupos } = await supabase
    .from("groups")
    .select("id, code, balance, initial_qty")
    .eq("product_id", productId)
    .eq("status", "active")
    .order("entered_at")
    .order("code");
  const lista: GrupoDaTela[] = (grupos ?? []).map((g) => ({
    id: g.id,
    code: g.code,
    balance: fromThousandths(toThousandths(String(g.balance))),
    initial_qty: fromThousandths(toThousandths(String(g.initial_qty))),
  }));
  const total = lista.reduce((s, g) => s + toThousandths(g.balance), 0n);
  const { data: aberto } = await supabase.rpc("open_group", { p_product: productId });

  return {
    productId,
    nome: produto.name,
    unidade: produto.sale_unit,
    fracaoMinima: fromThousandths(toThousandths(String(produto.min_fraction))),
    saldoTotal: fromThousandths(total),
    grupos: lista,
    grupoAbertoId: Array.isArray(aberto) && aberto.length > 0 ? aberto[0].id : null,
  };
}

/** Lê o código da etiqueta (QR ou digitado). Código inválido: o banco já registra a tentativa no log. */
export async function lerEtiqueta(code: number): Promise<RespostaLeitura> {
  if (!Number.isInteger(code) || code <= 0) return { ok: false, mensagem: mensagemDeErro("etiqueta_invalida") };
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("resolve_group", { p_code: code });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  if (!Array.isArray(data) || data.length === 0) return { ok: false, mensagem: mensagemDeErro("etiqueta_invalida") };
  const dados = await dadosDoProduto(supabase, data[0].product_id);
  if (!dados) return { ok: false, mensagem: mensagemDeErro("produto_inativo") };
  return { ok: true, dados, lidoId: data[0].id };
}

/** Busca por nome ou código da loja (SKU), quando a etiqueta está ilegível ou ausente (R11). */
export async function buscarProdutos(texto: string): Promise<ProdutoBusca[]> {
  const t = texto.trim().replace(/[%,()]/g, " ");
  if (t.length < 2) return [];
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, sku")
    .eq("active", true)
    .or(`name.ilike.%${t}%,sku.ilike.%${t}%`)
    .order("name")
    .limit(8);
  return data ?? [];
}

export async function carregarProduto(productId: string): Promise<RespostaLeitura> {
  const supabase = await createServerClient();
  const dados = await dadosDoProduto(supabase, productId);
  if (!dados) return { ok: false, mensagem: mensagemDeErro("produto_nao_encontrado") };
  return { ok: true, dados, lidoId: null };
}

export type EntradaPedido = {
  productId: string;
  note: string;
  lines: { group_id: string; qty: string }[];
  ignoredOpenWarning: boolean;
};

/** Confirma o pedido: uma única chamada ao banco, que confere tudo de novo e baixa o saldo. */
export async function confirmarPedido(
  entrada: EntradaPedido,
): Promise<{ ok: true; numero: number } | { ok: false; mensagem: string }> {
  if (entrada.lines.some((l) => !ehInteiroPositivo(l.qty))) return { ok: false, mensagem: MENSAGEM_INTEIRO };
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_product: entrada.productId,
    p_note: entrada.note,
    p_lines: entrada.lines,
    p_ignored_open_warning: entrada.ignoredOpenWarning,
  });
  if (error) return { ok: false, mensagem: mensagemDeErro(error.message) };
  return { ok: true, numero: data[0].number };
}

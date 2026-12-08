import type { SupabaseClient } from "@supabase/supabase-js";

// Filtros do relatório de movimentações (R20). O período é sempre obrigatório.
export type Filtros = {
  de: string; // AAAA-MM-DD
  ate: string;
  usuario: number | null;
  produto: string | null;
  grupo: number | null;
  tipo: string | null;
};

export const TIPOS: Record<string, string> = {
  sale: "Venda",
  inclusion: "Inclusão",
  write_off: "Baixa de saldo",
  refund: "Estorno",
  group_exclusion: "Exclusão de grupo",
  label_replacement: "Substituição de etiqueta",
};

export type LinhaRelatorio = {
  order_number: number | null;
  group_code: number;
  sku: string;
  product_name: string;
  moved_at: string;
  reason: string | null;
  user_label: string | null;
  qty: number;
};

type Params = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

/** Lê os filtros da URL. Sem período válido devolve null (a página mostra só o formulário). */
export function lerFiltros(p: Params): Filtros | null {
  const de = um(p.de);
  const ate = um(p.ate);
  if (!DATA.test(de) || !DATA.test(ate)) return null;
  const usuario = parseInt(um(p.usuario), 10);
  const grupo = parseInt(um(p.grupo), 10);
  const produto = um(p.produto);
  const tipo = um(p.tipo);
  return {
    de,
    ate,
    usuario: Number.isInteger(usuario) ? usuario : null,
    produto: UUID.test(produto) ? produto : null,
    grupo: Number.isInteger(grupo) ? grupo : null,
    tipo: tipo in TIPOS ? tipo : null,
  };
}

/** Uma fatia do relatório (a ordem é fixa, então as fatias não se repetem nem pulam linhas). */
export async function buscarFatia(supabase: SupabaseClient, f: Filtros, de: number, ate: number) {
  return supabase
    .rpc("movement_report", {
      p_from: f.de,
      p_to: f.ate,
      p_user: f.usuario,
      p_product: f.produto,
      p_group: f.grupo,
      p_type: f.tipo,
    })
    .range(de, ate);
}

export function formatarDataHora(iso: string, fuso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { timeZone: fuso });
}

import type { NomeDoIcone } from "@/components/ui/Icone";

type Entrada = {
  /** null = a pessoa não tem permissão para ver (o banco recusou). */
  hoje: { status: string }[] | null;
  antigos: { status: string }[] | null;
  aparelhos: number | null;
  auditorias: { closed_at: string | null; product_name: string | null }[] | null;
  baixas: number | null;
};

export type Pendencia = { href: string; icone: NomeDoIcone; titulo: string; detalhe: string };
export type Numero = { icone: NomeDoIcone; titulo: string; valor: number };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O que o início da gestão mostra: o que espera por alguém e os números do dia. */
export function montarResumo({ hoje, antigos, aparelhos, auditorias, baixas }: Entrada) {
  const precisa: Pendencia[] = [];
  const naLoja: Numero[] = [];
  const aguardando = [...(hoje ?? []), ...(antigos ?? [])].filter((p) => p.status === "awaiting_payment").length;
  if (aguardando > 0) precisa.push({ href: "/caixa", icone: "caixa", titulo: plural(aguardando, "pedido aguardando", "pedidos aguardando"), detalhe: "no caixa" });
  if (aparelhos) precisa.push({ href: "/aparelhos", icone: "aparelhos", titulo: plural(aparelhos, "aparelho para aprovar", "aparelhos para aprovar"), detalhe: "acesso de uma pessoa" });
  const aberta = auditorias?.find((a) => a.closed_at === null);
  if (aberta) precisa.push({ href: "/auditoria", icone: "auditoria", titulo: "Auditoria em andamento", detalhe: aberta.product_name ?? "Todos os produtos" });
  if (hoje) {
    naLoja.push({ icone: "pedido", titulo: "Pedidos lançados", valor: hoje.length });
    naLoja.push({ icone: "caixa", titulo: "Liberados no caixa", valor: hoje.filter((p) => p.status === "released").length });
  }
  if (baixas !== null) naLoja.push({ icone: "estoque", titulo: "Baixas", valor: baixas });
  return { precisa, naLoja };
}

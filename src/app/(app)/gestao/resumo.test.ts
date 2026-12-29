import { describe, expect, it } from "vitest";
import { montarResumo } from "./resumo";

const vazio = { hoje: null, antigos: null, aparelhos: null, auditorias: null, baixas: null };

describe("montarResumo (início da gestão)", () => {
  it("sem permissão para nada, não mostra nada", () => {
    expect(montarResumo(vazio)).toEqual({ precisa: [], naLoja: [] });
  });
  it("junta os pedidos de hoje com os pendentes de outros dias", () => {
    const r = montarResumo({ ...vazio, hoje: [{ status: "awaiting_payment" }, { status: "released" }, { status: "cancelled" }], antigos: [{ status: "awaiting_payment" }] });
    expect(r.precisa.map((i) => i.titulo)).toEqual(["2 pedidos aguardando"]);
    expect(r.naLoja.map((i) => [i.titulo, i.valor])).toEqual([["Pedidos lançados", 3], ["Liberados no caixa", 1]]);
  });
  it("mostra aparelhos e auditorias abertas no singular, e não mostra zeros em Precisa de você", () => {
    const r = montarResumo({ ...vazio, hoje: [], antigos: [], aparelhos: 1, auditorias: [{ closed_at: null, product_name: "Cimento" }, { closed_at: "2026-12-01", product_name: null }] });
    expect(r.precisa.map((i) => i.titulo)).toEqual(["1 aparelho para aprovar", "Auditoria em andamento"]);
    expect(r.precisa[1].detalhe).toBe("Cimento");
  });
  it("conta as baixas do dia", () => {
    expect(montarResumo({ ...vazio, baixas: 2 }).naLoja).toEqual([expect.objectContaining({ titulo: "Baixas", valor: 2 })]);
  });
});

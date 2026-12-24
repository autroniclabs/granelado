import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import type { LinhaRegistro } from "@/lib/registro";
import { COLUNAS_DO_CSV, contextoDoRegistro, linhasDoCsv } from "./consulta";

const linha = (campos: Partial<LinhaRegistro>): LinhaRegistro => ({
  id: 1,
  created_at: "2026-12-24T02:30:00Z",
  user_label: "0001 - Maria",
  action: "reimpressao",
  category: "estoque",
  weight: "attention",
  entity: "groups",
  entity_id: "g1",
  before: null,
  after: { code: 12 },
  reason: "rasgou",
  ...campos,
});

const contexto = contextoDoRegistro("America/Sao_Paulo", [{ user_id: "u2", user_code: 7, name: "João" }]);

describe("linhasDoCsv", () => {
  it("usa as colunas da tela e a data no fuso da loja", () => {
    expect(COLUNAS_DO_CSV).toEqual(["Data e hora", "Usuário", "O que foi feito", "Detalhe", "Motivo"]);
    expect(linhasDoCsv([linha({})], contexto)).toEqual([
      {
        // 02:30 UTC ainda é o dia 23 na loja.
        "Data e hora": "23/12/2026, 23:30:00",
        Usuário: "0001 - Maria",
        "O que foi feito": "Reimpressão de etiqueta",
        Detalhe: "Código 12",
        Motivo: "rasgou",
      },
    ]);
  });

  it("diz quem foi afetado e traduz o motivo do bloqueio, como na tela", () => {
    const [r] = linhasDoCsv(
      [linha({ action: "acesso_negado", entity: "profiles", entity_id: "u2", reason: "pausado", user_label: null })],
      contexto,
    );
    expect(r).toMatchObject({ Usuário: "—", Detalhe: "0007 - João", Motivo: "Acesso pausado" });
  });

  it("deixa a ação desconhecida com o nome técnico", () => {
    const [r] = linhasDoCsv([linha({ action: "acao_nova", after: null, reason: null })], contexto);
    expect(r).toMatchObject({ "O que foi feito": "acao_nova", Motivo: "—" });
  });

  it.each(["=1+1", "+cmd", "-cmd", "@SOMA(A1)"])("motivo %s não vira fórmula na planilha", (motivo) => {
    const csv = toCsv(linhasDoCsv([linha({ reason: motivo })], contexto), COLUNAS_DO_CSV);
    expect(csv).toContain(`;'${motivo}\r\n`);
  });
});

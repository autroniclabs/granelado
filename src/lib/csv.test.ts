import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("começa com BOM (o Excel abre em UTF-8) e usa ; como separador", () => {
    const csv = toCsv([{ a: "x", b: 2 }], ["a", "b"]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toBe("\uFEFFa;b\r\nx;2\r\n");
  });

  it("protege ponto e vírgula, aspas e quebra de linha", () => {
    const csv = toCsv([{ motivo: 'caiu; "quebrou"\nde novo', nome: "Maria; Souza" }], ["motivo", "nome"]);
    expect(csv).toContain('"caiu; ""quebrou""\nde novo"');
    expect(csv).toContain('"Maria; Souza"');
  });

  it("deixa em branco os valores nulos", () => {
    expect(toCsv([{ a: null, b: "x" }], ["a", "b"])).toBe("\uFEFFa;b\r\n;x\r\n");
  });

  it("neutraliza fórmulas de planilha (=, +, -, @) em textos", () => {
    const csv = toCsv([{ motivo: "=HYPERLINK(\"http://x\")" }], ["motivo"]);
    expect(csv).toContain("'=HYPERLINK");
  });

  it("não mexe em números negativos de verdade", () => {
    expect(toCsv([{ qty: -5 }], ["qty"])).toBe("\uFEFFqty\r\n-5\r\n");
  });
});

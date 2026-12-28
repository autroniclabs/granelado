import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

// Lê os bytes um a um (latin1). Os acentos do português têm o mesmo número em latin1 e em Windows-1252.
const ler = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

describe("toCsv", () => {
  it("usa ; como separador e não põe a marca de UTF-8", () => {
    expect(ler(toCsv([{ a: "x", b: 2 }], ["a", "b"]))).toBe("a;b\r\nx;2\r\n");
  });

  it("grava os acentos em um byte cada (Windows-1252), como o Excel antigo lê", () => {
    expect([...toCsv([], ["ãçé"])]).toEqual([0xe3, 0xe7, 0xe9, 0x0d, 0x0a]);
  });

  it("junta acento digitado separado da letra", () => {
    expect([...toCsv([], ["a\u0303"])]).toEqual([0xe3, 0x0d, 0x0a]);
  });

  it("usa os códigos do Windows para travessão, aspas curvas e euro", () => {
    expect([...toCsv([], ["—“”€"])]).toEqual([0x97, 0x93, 0x94, 0x80, 0x0d, 0x0a]);
  });

  it("troca o que o formato não tem: seta, sinal de menos, espaço fino e emoji", () => {
    expect(ler(toCsv([], ["10 → 8 \u2212 1\u202fh 😀"]))).toBe("10 -> 8 - 1 h ?\r\n");
  });

  it("protege ponto e vírgula, aspas e quebra de linha", () => {
    const csv = ler(toCsv([{ motivo: 'caiu; "quebrou"\nde novo', nome: "Maria; Souza" }], ["motivo", "nome"]));
    expect(csv).toContain('"caiu; ""quebrou""\nde novo"');
    expect(csv).toContain('"Maria; Souza"');
  });

  it("deixa em branco os valores nulos", () => {
    expect(ler(toCsv([{ a: null, b: "x" }], ["a", "b"]))).toBe("a;b\r\n;x\r\n");
  });

  it("neutraliza fórmulas de planilha (=, +, -, @) em textos, inclusive depois das trocas", () => {
    expect(ler(toCsv([{ motivo: '=HYPERLINK("http://x")' }], ["motivo"]))).toContain("'=HYPERLINK");
    expect(ler(toCsv([{ motivo: "\u2212cmd" }], ["motivo"]))).toContain("'-cmd");
  });

  it("não mexe em números negativos de verdade", () => {
    expect(ler(toCsv([{ qty: -5 }], ["qty"]))).toBe("qty\r\n-5\r\n");
  });
});

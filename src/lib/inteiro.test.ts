import { describe, expect, it } from "vitest";
import { ehInteiroPositivo, MENSAGEM_INTEIRO } from "./inteiro";

describe("inteiro", () => {
  it("aceita números inteiros positivos", () => {
    expect(ehInteiroPositivo("18")).toBe(true);
    expect(ehInteiroPositivo(" 100 ")).toBe(true);
    expect(ehInteiroPositivo("3.000")).toBe(true); // formato interno do pedido, sem fração
  });
  it("recusa fração, zero, negativo e texto", () => {
    for (const v of ["2,5", "2.5", "0", "0.000", "-3", "", "abc", "1e3"]) expect(ehInteiroPositivo(v)).toBe(false);
  });
  it("explica a regra em português", () => {
    expect(MENSAGEM_INTEIRO).toMatch(/inteiro/);
  });
});

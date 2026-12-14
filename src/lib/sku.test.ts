import { describe, expect, it } from "vitest";
import { generateSku, normalizeSku } from "./sku";

describe("sku", () => {
  it("normaliza: tira espaços das pontas e põe em minúsculas", () => {
    expect(normalizeSku(" ABC-1 ")).toBe("abc-1");
  });

  it("gera um código de 9 caracteres, só letras maiúsculas e números fáceis de ler", () => {
    for (let i = 0; i < 200; i++) expect(generateSku()).toMatch(/^[A-HJ-NP-Z2-9]{9}$/);
  });

  it("gera códigos diferentes", () => {
    const codigos = new Set(Array.from({ length: 500 }, () => generateSku()));
    expect(codigos.size).toBe(500);
  });
});

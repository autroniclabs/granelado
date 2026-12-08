import { describe, expect, it } from "vitest";
import { normalizeCnpj, validateCnpj } from "./cnpj";

describe("normalizeCnpj", () => {
  it("tira pontuação e espaços", () => {
    expect(normalizeCnpj("11.222.333/0001-81")).toBe("11222333000181");
    expect(normalizeCnpj(" 11222333000181 ")).toBe("11222333000181");
  });

  it("põe as letras em maiúsculas", () => {
    expect(normalizeCnpj("12.abc.345/01de-35")).toBe("12ABC34501DE35");
  });
});

describe("validateCnpj", () => {
  it("aceita CNPJ numérico válido, com ou sem pontuação", () => {
    expect(validateCnpj("11.222.333/0001-81")).toBe(true);
    expect(validateCnpj("11222333000181")).toBe(true);
    expect(validateCnpj("45997418000153")).toBe(true);
  });

  it("aceita CNPJ alfanumérico válido (exemplo oficial da Receita)", () => {
    expect(validateCnpj("12.ABC.345/01DE-35")).toBe(true);
    expect(validateCnpj("12abc34501de35")).toBe(true);
  });

  it("rejeita dígito verificador errado", () => {
    expect(validateCnpj("11222333000182")).toBe(false);
    expect(validateCnpj("12ABC34501DE36")).toBe(false);
  });

  it("rejeita sequências com todos os caracteres iguais", () => {
    expect(validateCnpj("11111111111111")).toBe(false);
    expect(validateCnpj("00000000000000")).toBe(false);
  });

  it("rejeita tamanho errado, letras nos dois últimos e vazio", () => {
    expect(validateCnpj("1122233300018")).toBe(false);
    expect(validateCnpj("112223330001811")).toBe(false);
    expect(validateCnpj("12ABC34501DEAB")).toBe(false);
    expect(validateCnpj("")).toBe(false);
  });
});

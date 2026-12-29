import { describe, expect, it } from "vitest";
import { erroDaPrimeiraSenha, validarNovaSenha } from "./senha";

describe("validarNovaSenha", () => {
  it("pede a senha atual", () => {
    expect(validarNovaSenha("", "novasenha1", "novasenha1")).toBe("Informe a senha atual.");
  });
  it("exige 8 caracteres ou mais", () => {
    expect(validarNovaSenha("atual123", "curta", "curta")).toBe("A nova senha precisa ter pelo menos 8 caracteres.");
  });
  it("a confirmação precisa ser igual", () => {
    expect(validarNovaSenha("atual123", "novasenha1", "novasenha2")).toBe("A confirmação não é igual à nova senha.");
  });
  it("a nova senha não pode ser igual à atual", () => {
    expect(validarNovaSenha("atual1234", "atual1234", "atual1234")).toBe("A nova senha precisa ser diferente da atual.");
  });
  it("aceita uma troca válida", () => {
    expect(validarNovaSenha("atual123", "novasenha1", "novasenha1")).toBeNull();
  });
});

describe("erroDaPrimeiraSenha", () => {
  it("exige 8 caracteres ou mais", () => {
    expect(erroDaPrimeiraSenha("1234567", "1234567")).toBe("A senha precisa ter pelo menos 8 caracteres.");
  });
  it("exige as duas iguais", () => {
    expect(erroDaPrimeiraSenha("12345678", "12345679")).toBe("As duas senhas não são iguais. Digite de novo.");
  });
  it("aceita a senha repetida corretamente", () => {
    expect(erroDaPrimeiraSenha("12345678", "12345678")).toBeNull();
  });
});

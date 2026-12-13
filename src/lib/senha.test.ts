import { describe, expect, it } from "vitest";
import { validarNovaSenha } from "./senha";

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

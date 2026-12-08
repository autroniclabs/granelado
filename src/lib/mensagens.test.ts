import { describe, expect, it } from "vitest";
import { mensagemDeErro } from "./mensagens";

describe("mensagemDeErro", () => {
  it("traduz códigos conhecidos", () => {
    expect(mensagemDeErro("cnpj_ja_cadastrado")).toBe("Este CNPJ já está cadastrado.");
  });

  it("usa texto genérico para código desconhecido ou vazio", () => {
    expect(mensagemDeErro("xpto")).toMatch(/Algo deu errado/);
    expect(mensagemDeErro(undefined)).toMatch(/Algo deu errado/);
  });
});

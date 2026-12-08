import { describe, expect, it } from "vitest";

// Teste de fumaça: só confirma que o Vitest está funcionando.
describe("ambiente de testes", () => {
  it("roda um teste simples", () => {
    expect(1 + 1).toBe(2);
  });
});

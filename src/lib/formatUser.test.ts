import { describe, expect, it } from "vitest";
import { formatUser } from "./formatUser";

describe("formatUser", () => {
  it("junta o código com 4 dígitos e o nome", () => {
    expect(formatUser(7, "Maria Souza")).toBe("0007 - Maria Souza");
  });

  it("não corta códigos maiores que 4 dígitos", () => {
    expect(formatUser(12345, "Joao")).toBe("12345 - Joao");
  });
});

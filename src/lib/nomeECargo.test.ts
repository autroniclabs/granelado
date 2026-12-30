import { describe, expect, it } from "vitest";
import { nomeECargo } from "./nomeECargo";

describe("nomeECargo (identificação no menu)", () => {
  it.each([
    ["manager", "Ana Lima - Gestor"],
    ["supervisor", "Ana Lima - Supervisor"],
    ["seller", "Ana Lima - Vendedor"],
    ["cashier", "Ana Lima - Caixa"],
  ] as const)("%s", (nivel, esperado) => {
    expect(nomeECargo("Ana Lima", nivel)).toBe(esperado);
  });
  it("sem nome mostra só o cargo", () => {
    expect(nomeECargo(" ", "seller")).toBe("Vendedor");
    expect(nomeECargo(null, "seller")).toBe("Vendedor");
  });
});

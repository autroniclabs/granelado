import { describe, expect, it } from "vitest";
import { GATES, gateMessage, parseGate } from "./gate";

describe("motivos de bloqueio humano", () => {
  it("cada motivo tem título e texto em português", () => {
    for (const g of GATES) {
      const m = gateMessage(g);
      expect(m.titulo.length).toBeGreaterThan(3);
      expect(m.texto.length).toBeGreaterThan(10);
    }
  });

  it("parseGate aceita só motivos conhecidos", () => {
    expect(parseGate("pausado")).toBe("pausado");
    expect(parseGate("qualquer coisa")).toBeNull();
    expect(parseGate(undefined)).toBeNull();
    expect(parseGate(null)).toBeNull();
  });
});

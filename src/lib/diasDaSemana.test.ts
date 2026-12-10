import { describe, expect, it } from "vitest";
import { descreverHorario } from "./diasDaSemana";

describe("descreverHorario", () => {
  it("dias seguidos viram um intervalo", () => {
    expect(descreverHorario([1, 2, 3, 4, 5], "07:00:00", "18:00:00")).toBe("Seg a Sex, 07:00–18:00");
  });
  it("dias soltos são listados", () => {
    expect(descreverHorario([6, 1], "08:00:00", "12:30:00")).toBe("Seg, Sáb, 08:00–12:30");
  });
  it("sem dados significa sem restrição", () => {
    expect(descreverHorario(null, null, null)).toBe("Sem restrição");
    expect(descreverHorario([], "07:00:00", "18:00:00")).toBe("Sem restrição");
  });
});

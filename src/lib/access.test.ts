import { describe, expect, it } from "vitest";
import { accessState } from "./access";

const fim = new Date("2026-01-10T12:00:00Z");
const depois = (ms: number) => new Date(fim.getTime() + ms);
const DIA = 86_400_000;

describe("accessState", () => {
  it("exatamente no fim do acesso ainda está ativo", () => {
    expect(accessState(fim, fim).state).toBe("active");
  });
  it("1 segundo depois entra na tolerância, com 3 dias restantes", () => {
    expect(accessState(fim, depois(1000))).toEqual({ state: "grace", daysLeft: 3 });
  });
  it("2 dias e meio depois restam 1 dia", () => {
    expect(accessState(fim, depois(2.5 * DIA)).daysLeft).toBe(1);
  });
  it("exatamente 3 dias depois ainda é tolerância", () => {
    expect(accessState(fim, depois(3 * DIA)).state).toBe("grace");
  });
  it("3 dias e 1 segundo depois está bloqueado", () => {
    expect(accessState(fim, depois(3 * DIA + 1000))).toEqual({ state: "blocked", daysLeft: 0 });
  });
  it("sem prazo (nulo) fica sempre ativo", () => {
    expect(accessState(null, new Date("2099-01-01")).state).toBe("active");
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Fixa os valores da identidade aprovada no design (docs/superpowers/specs/2026-12-10-visual-design.md).
const css = readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf-8").toLowerCase();

describe("tema do Granelado (globals.css)", () => {
  it("define todas as cores da paleta", () => {
    const cores = [
      "#2d3134", "#1f2225", "#3e4347", // chumbo, escuro, claro
      "#f4f5f7", // concreto
      "#f37021", "#d95e14", "#fff3eb", "#b3470b", // laranja, hover, suave, texto
      "#ffb800", "#e5a600", "#fff8e1", // amarelo, hover, suave
    ];
    const faltando = cores.filter((c) => !css.includes(c));
    expect(faltando).toEqual([]);
  });

  it("define as fontes de títulos e de textos", () => {
    expect(css).toContain("--font-display");
    expect(css).toContain("--font-sans");
  });

  it("define os dois utilitários próprios da marca", () => {
    expect(css).toContain(".fundo-grade");
    expect(css).toContain(".faixa-aviso");
  });

  it("é só tema claro: sem prefers-color-scheme", () => {
    expect(css).not.toContain("prefers-color-scheme");
  });
});

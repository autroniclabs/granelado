import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Fixa os valores da identidade aprovada no design (docs/superpowers/specs/2026-12-29-visual-verde-design.md).
const css = readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf-8").toLowerCase();

describe("tema do Granelado (globals.css)", () => {
  it("define todas as cores da paleta", () => {
    const cores = ["#0f6b55", "#0a5543", "#e3f5ee", "#0c3b31", "#17332c", "#f7f9f9", "#8fe3c4"];
    const faltando = cores.filter((c) => !css.includes(c));
    expect(faltando).toEqual([]);
  });

  it("define as fontes de títulos e de textos", () => {
    expect(css).toContain("--font-display");
    expect(css).toContain("--font-sans");
  });

  it("não sobra nada da paleta antiga", () => {
    for (const antiga of ["#f37021", "#ffb800", "#2d3134", "laranja", "faixa-aviso"]) expect(css).not.toContain(antiga);
  });

  it("é só tema claro: sem prefers-color-scheme", () => {
    expect(css).not.toContain("prefers-color-scheme");
  });
});

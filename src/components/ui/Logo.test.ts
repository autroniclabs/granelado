import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Logo } from "./Logo";

const html = (props?: Parameters<typeof Logo>[0]) => renderToStaticMarkup(createElement(Logo, props));

describe("Logo do Granelado", () => {
  it("mostra o nome e o cubo nos três verdes", () => {
    const h = html();
    expect(h).toContain("Granelado");
    for (const cor of ["#1E9C7A", "#0F6B55", "#138266"]) expect(h).toContain(cor);
  });

  it("não traz nada da loja de referência nem frase embaixo", () => {
    const h = html();
    expect(h).not.toContain("BASE");
    expect(h).not.toContain("GRANEL ");
    expect(h).not.toContain("Estoque fracionado");
  });

  it("no tom escuro o nome fica branco", () => {
    expect(html({ tom: "escuro" })).toContain("text-white");
  });

  it("no tamanho grande a caixa fica com 56 px (w-14)", () => {
    expect(html({ tamanho: "lg" })).toContain("w-14");
  });
});

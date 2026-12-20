import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => {} }) }));

import { BuscaProduto, moverAtivo } from "./BuscaProduto";

const produtos = [
  { id: "a1", name: "Cabo flexível 2,5 mm", sale_unit: "m" },
  { id: "b2", name: "Parafuso sextavado", sale_unit: "un" },
];

describe("BuscaProduto sem produto escolhido", () => {
  const html = renderToStaticMarkup(createElement(BuscaProduto, { produtos, escolhido: null }));
  it("mostra a orientação e o campo combobox ligado a ela", () => {
    expect(html).toContain("Digite no campo o nome do produto que você quer pesquisar e escolha-o na lista.");
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
  });
  it("não mostra o botão Trocar produto", () => {
    expect(html).not.toContain("Trocar produto");
  });
});

describe("BuscaProduto com produto escolhido", () => {
  const html = renderToStaticMarkup(createElement(BuscaProduto, { produtos, escolhido: "a1" }));
  it("mostra o nome no campo, o botão e a orientação de troca", () => {
    expect(html).toContain('value="Cabo flexível 2,5 mm"');
    expect(html).toContain("Trocar produto");
    expect(html).toContain("Para trocar de produto, use o botão Trocar produto.");
    expect(html).not.toContain("Digite no campo o nome");
  });
});

describe("BuscaProduto com um produto só", () => {
  const html = renderToStaticMarkup(createElement(BuscaProduto, { produtos: [produtos[0]], escolhido: "a1" }));
  it("esconde o botão e a orientação de troca", () => {
    expect(html).toContain('value="Cabo flexível 2,5 mm"');
    expect(html).not.toContain("Trocar produto");
    expect(html).not.toContain("Para trocar de produto");
  });
});

describe("moverAtivo (teclado)", () => {
  it("seta para baixo avança e dá a volta", () => {
    expect(moverAtivo("ArrowDown", -1, 3)).toBe(0);
    expect(moverAtivo("ArrowDown", 2, 3)).toBe(0);
  });
  it("seta para cima recua e dá a volta", () => {
    expect(moverAtivo("ArrowUp", 1, 3)).toBe(0);
    expect(moverAtivo("ArrowUp", 0, 3)).toBe(2);
    expect(moverAtivo("ArrowUp", -1, 3)).toBe(2);
  });
  it("sem itens fica em -1", () => {
    expect(moverAtivo("ArrowDown", -1, 0)).toBe(-1);
  });
});

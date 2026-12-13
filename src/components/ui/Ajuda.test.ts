import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Ajuda } from "./Ajuda";

describe("Ajuda (o '?' com explicação)", () => {
  const html = renderToStaticMarkup(createElement(Ajuda, { texto: "Digite 18 se chegaram 3 barras de 6 m." }));

  it("mostra o símbolo ? e o texto da explicação", () => {
    expect(html).toContain(">?<");
    expect(html).toContain("Digite 18 se chegaram 3 barras de 6 m.");
  });
  it("o texto fica escondido até passar o mouse ou focar (tooltip)", () => {
    expect(html).toContain('role="tooltip"');
    expect(html).toContain("hidden");
    expect(html).toContain("group-hover:block");
    expect(html).toContain("group-focus-within:block");
  });
  it("o símbolo é alcançável por teclado e ligado ao texto", () => {
    expect(html).toContain('tabindex="0"');
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
  });
});

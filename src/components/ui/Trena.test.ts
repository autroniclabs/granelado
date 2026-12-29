import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Trena } from "./Trena";

const html = (saldo: number, inicial: number) => renderToStaticMarkup(createElement(Trena, { saldo, inicial, unidade: "m" }));

describe("Trena (saldo de cada peça)", () => {
  it("enche na proporção do que sobra e diz o mesmo em texto", () => {
    expect(html(3, 6)).toContain("width:50%");
    expect(html(3, 6)).toContain("3 de 6 m");
  });
  it("fica entre vazia e cheia, mesmo com números estranhos", () => {
    expect(html(0, 6)).toContain("width:0%");
    expect(html(9, 6)).toContain("width:100%");
    expect(html(1, 0)).toContain("width:0%");
  });
  it("não desenha centenas de riscos numa peça grande", () => {
    expect(html(9, 100)).toContain("--riscos:10");
    expect(html(3, 6)).toContain("--riscos:6");
  });
});

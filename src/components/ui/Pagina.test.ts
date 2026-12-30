import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { menuFor } from "@/lib/menu";
import { defaultPermissions } from "@/lib/permissions";
import { CORES } from "./cores";
import { TituloDaPagina } from "./Pagina";

describe("cor por assunto", () => {
  it("todo item do menu tem a sua cor", () => {
    for (const i of menuFor(defaultPermissions("manager"))) expect(CORES[i.icone]).toBeDefined();
  });
  it("o título da página leva o ícone na cor do assunto", () => {
    const h = renderToStaticMarkup(createElement(TituloDaPagina, { icone: "produtos", titulo: "Produtos" }));
    expect(h).toContain("<h1");
    expect(h).toContain(CORES.produtos.selo);
  });
});

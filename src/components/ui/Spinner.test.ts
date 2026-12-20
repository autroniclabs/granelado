import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Spinner } from "./Spinner";

describe("Spinner (indicador de carregamento)", () => {
  it("gira e avisa o leitor de tela com o texto informado", () => {
    const html = renderToStaticMarkup(createElement(Spinner, { texto: "Carregando produto…" }));
    expect(html).toContain("animate-spin");
    expect(html).toContain('role="status"');
    expect(html).toContain("Carregando produto…");
  });
  it("usa o texto padrão quando nenhum é informado", () => {
    expect(renderToStaticMarkup(createElement(Spinner))).toContain("Carregando…");
  });
});

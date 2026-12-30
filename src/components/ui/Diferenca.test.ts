import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Diferenca } from "./Diferenca";

const html = (valor: number) => renderToStaticMarkup(createElement(Diferenca, { valor }));

describe("Diferenca", () => {
  it("zero continua verde e sem sinal", () => {
    expect(html(0)).toContain("bg-green-50");
    expect(html(0)).toContain(">0<");
  });
  it("sobra fica azul, com o sinal de mais", () => {
    expect(html(3)).toContain("bg-[#E8F0FE]");
    expect(html(3)).toContain(">+3<");
  });
  it("falta fica vermelha", () => {
    expect(html(-2)).toContain("bg-red-50");
    expect(html(-2)).toContain(">-2<");
  });
});

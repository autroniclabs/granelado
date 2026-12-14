import { describe, expect, it } from "vitest";
import { labelPayload, renderLabelSvg } from "./label";

describe("etiqueta", () => {
  it("o QR leva só o código numérico", () => {
    expect(labelPayload(412)).toBe("412");
  });

  it("a SVG traz o QR e o número impresso", async () => {
    const svg = await renderLabelSvg(412);
    expect(svg).toContain("<svg");
    expect(svg).toContain("<path"); // o desenho do QR
    expect(svg).toMatch(/<text[^>]*>412<\/text>/);
  });

  it("com o código do produto, imprime 'código-grupo' (ex.: AB3K7M2QP-412)", async () => {
    const svg = await renderLabelSvg(412, "AB3K7M2QP");
    expect(svg).toMatch(/<text[^>]*>AB3K7M2QP-412<\/text>/);
    expect(labelPayload(412)).toBe("412"); // o QR continua só com o número do grupo
  });

  it("o código do produto é escapado e cortado em 12 caracteres", async () => {
    const svg = await renderLabelSvg(5, "<b>&\"muito-longo-demais");
    expect(svg).not.toContain("<b>");
    expect(svg).toMatch(/<text[^>]*>&lt;b&gt;&amp;&quot;muito-l-5<\/text>/);
  });

  it("a SVG não traz CNPJ, nome de produto nem endereço de site", async () => {
    const svg = await renderLabelSvg(7);
    expect(svg).not.toMatch(/\d{14}/);
    // (www.w3.org é só o "idioma" do SVG, não um endereço de loja)
    expect(svg.replaceAll("http://www.w3.org/2000/svg", "")).not.toMatch(/https?:|www\./i);
  });
});

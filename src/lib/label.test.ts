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

  it("a SVG não traz CNPJ, nome de produto nem endereço de site", async () => {
    const svg = await renderLabelSvg(7);
    expect(svg).not.toMatch(/\d{14}/);
    // (www.w3.org é só o "idioma" do SVG, não um endereço de loja)
    expect(svg.replaceAll("http://www.w3.org/2000/svg", "")).not.toMatch(/https?:|www\./i);
  });
});

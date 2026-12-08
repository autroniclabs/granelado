import { describe, expect, it } from "vitest";
import { generateSku, normalizeSku } from "./sku";

describe("sku", () => {
  it("normaliza: tira espaços das pontas e põe em minúsculas", () => {
    expect(normalizeSku(" ABC-1 ")).toBe("abc-1");
  });

  it("gera um código único no formato UUID", () => {
    const a = generateSku();
    expect(a).toMatch(/^[0-9a-f-]{36}$/);
    expect(generateSku()).not.toBe(a);
  });
});

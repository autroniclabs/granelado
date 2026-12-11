import { describe, expect, it } from "vitest";
import { alertClasses, buttonClasses } from "./classes";

describe("buttonClasses", () => {
  it("padrão é laranja com texto chumbo-escuro, nunca branco", () => {
    const c = buttonClasses();
    expect(c).toContain("bg-laranja");
    expect(c).toContain("text-chumbo-escuro");
    expect(c).not.toContain("text-white");
  });
  it("variantes", () => {
    expect(buttonClasses({ variante: "escuro" })).toContain("bg-chumbo");
    expect(buttonClasses({ variante: "perigo" })).toContain("bg-red-700");
  });
  it("tamanhos", () => {
    const lg = buttonClasses({ tamanho: "lg" });
    expect(lg).toContain("min-h-12");
    expect(lg).toContain("text-lg");
    expect(buttonClasses({ tamanho: "md" })).toContain("min-h-10");
  });
  it("cheio ocupa a largura toda", () => {
    expect(buttonClasses({ cheio: true })).toContain("w-full");
  });
  it("todas as variantes têm cantos e fonte de título", () => {
    for (const variante of ["primario", "escuro", "contorno", "perigo"] as const) {
      const c = buttonClasses({ variante });
      expect(c).toContain("rounded-lg");
      expect(c).toContain("font-display");
    }
  });
});

describe("alertClasses", () => {
  it("tons", () => {
    expect(alertClasses("aviso")).toContain("bg-amarelo-suave");
    expect(alertClasses("erro")).toContain("text-red-800");
    expect(alertClasses("ok")).toContain("bg-green-50");
  });
});

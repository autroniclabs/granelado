import { describe, expect, it } from "vitest";
import { addFraction, subFraction, toThousandths, fromThousandths } from "./quantity";

describe("quantity", () => {
  it("soma uma fração", () => {
    expect(addFraction("0.000", "1.000", "3.000")).toBe("1.000");
  });

  it("não passa do saldo total", () => {
    expect(addFraction("3.000", "1.000", "3.000")).toBe("3.000");
    expect(addFraction("2.500", "1.000", "3.000")).toBe("3.000");
  });

  it("não fica abaixo de zero", () => {
    expect(subFraction("0.000", "1.000")).toBe("0.000");
    expect(subFraction("0.500", "1.000")).toBe("0.000");
  });

  it("subtrai uma fração", () => {
    expect(subFraction("3.000", "0.500")).toBe("2.500");
  });

  it("é exata, sem erro de ponto flutuante", () => {
    expect(addFraction("0.100", "0.200", "1.000")).toBe("0.300");
    expect(subFraction("0.300", "0.100")).toBe("0.200");
  });

  it("aceita números sem zeros e com vírgula", () => {
    expect(addFraction("0", "0,5", "10")).toBe("0.500");
  });

  it("converte de e para milésimos", () => {
    expect(toThousandths("2.5")).toBe(2500n);
    expect(fromThousandths(2500n)).toBe("2.500");
    expect(fromThousandths(0n)).toBe("0.000");
  });

  it("recusa mais de três casas decimais", () => {
    expect(() => toThousandths("0.0001")).toThrow();
  });
});

import { describe, expect, it } from "vitest";
import { allocate } from "./allocation";

const g = (id: string, balance: string) => ({ id, balance });

describe("allocate (distribui a quantidade pelos grupos escolhidos, na ordem)", () => {
  it("tudo cabe no grupo lido", () => {
    expect(allocate("2.000", [g("A", "6.000")])).toEqual({
      lines: [{ group_id: "A", qty: "2.000" }],
      remaining: "0.000",
    });
  });

  it("o que passa do grupo lido vira complemento do próximo", () => {
    expect(allocate("8.000", [g("A", "6.000"), g("B", "10.000")])).toEqual({
      lines: [
        { group_id: "A", qty: "6.000" },
        { group_id: "B", qty: "2.000" },
      ],
      remaining: "0.000",
    });
  });

  it("informa o que ainda falta quando os grupos escolhidos não bastam", () => {
    expect(allocate("8.000", [g("A", "6.000")])).toEqual({
      lines: [{ group_id: "A", qty: "6.000" }],
      remaining: "2.000",
    });
  });

  it("quantidade zero não gera linhas", () => {
    expect(allocate("0.000", [g("A", "6.000")])).toEqual({ lines: [], remaining: "0.000" });
  });

  it("não cria linha com quantidade zero para grupo que não foi necessário", () => {
    const r = allocate("2.000", [g("A", "6.000"), g("B", "10.000")]);
    expect(r.lines).toEqual([{ group_id: "A", qty: "2.000" }]);
  });
});

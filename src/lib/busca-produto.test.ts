import { describe, expect, it } from "vitest";
import { filtrarProdutos, LIMITE_BUSCA, type ProdutoBusca } from "./busca-produto";

const p = (name: string, id = name): ProdutoBusca => ({ id, name, sale_unit: "m" });

describe("filtrarProdutos", () => {
  it("ignora acento e maiúscula", () => {
    const r = filtrarProdutos([p("Cabo flexível"), p("Corrente")], "FLEXIVEL");
    expect(r.itens.map((i) => i.name)).toEqual(["Cabo flexível"]);
    expect(r.total).toBe(1);
  });

  it("acha no meio do nome", () => {
    const r = filtrarProdutos([p("Cabo"), p("Tubo")], "abo");
    expect(r.itens.map((i) => i.name)).toEqual(["Cabo"]);
  });

  it("põe quem começa com o texto antes de quem só contém", () => {
    const r = filtrarProdutos([p("Fio de cabo"), p("Cabo")], "cabo");
    expect(r.itens.map((i) => i.name)).toEqual(["Cabo", "Fio de cabo"]);
  });

  it("texto vazio ou só espaços não lista nada", () => {
    expect(filtrarProdutos([p("Cabo")], "")).toEqual({ itens: [], total: 0 });
    expect(filtrarProdutos([p("Cabo")], "   ")).toEqual({ itens: [], total: 0 });
  });

  it("corta em 8 e informa o total", () => {
    const lista = Array.from({ length: 12 }, (_, i) => p(`Cabo ${String(i).padStart(2, "0")}`));
    const r = filtrarProdutos(lista, "cabo");
    expect(LIMITE_BUSCA).toBe(8);
    expect(r.itens).toHaveLength(8);
    expect(r.total).toBe(12);
  });
});

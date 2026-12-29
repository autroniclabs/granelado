import { describe, expect, it } from "vitest";
import { destinoInicial, menuFor } from "./menu";
import { PERMISSION_KEYS, defaultPermissions, effectivePermissions } from "./permissions";

const rotulos = (p: Parameters<typeof menuFor>[0]) => menuFor(p).map((i) => i.rotulo);

describe("menu por perfil", () => {
  it("vendedor vê só Pedido", () => {
    expect(rotulos(defaultPermissions("seller"))).toEqual(["Pedido"]);
  });
  it("caixa vê só Caixa", () => {
    expect(rotulos(defaultPermissions("cashier"))).toEqual(["Caixa"]);
  });
  it("supervisor", () => {
    expect(rotulos(defaultPermissions("supervisor"))).toEqual([
      "Pedido", "Caixa", "Estoque", "Relatórios", "Auditoria", "Usuários", "Aparelhos",
    ]);
  });
  it("gestor vê os 9 na ordem", () => {
    expect(rotulos(defaultPermissions("manager"))).toEqual([
      "Pedido", "Caixa", "Estoque", "Produtos", "Relatórios", "Auditoria", "Usuários", "Aparelhos", "Configurações",
    ]);
  });
  it("caixa com place_order vê Pedido e Caixa", () => {
    expect(rotulos(effectivePermissions("cashier", { place_order: true }))).toEqual(["Pedido", "Caixa"]);
  });
  it("supervisor sem reports não vê Relatórios", () => {
    expect(rotulos(effectivePermissions("supervisor", { reports: false }))).not.toContain("Relatórios");
  });
  it("sem nenhuma permissão o menu é vazio", () => {
    const nada = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, false])) as ReturnType<typeof defaultPermissions>;
    expect(menuFor(nada)).toEqual([]);
  });
  it("links apontam para as rotas certas", () => {
    expect(menuFor(defaultPermissions("manager")).map((i) => i.href)).toContain("/relatorios/movimentacoes");
  });
});

describe("menu lateral", () => {
  it("cada item diz o grupo e o ícone", () => {
    const itens = menuFor(defaultPermissions("manager"));
    expect([...new Set(itens.map((i) => i.grupo))]).toEqual(["Vender", "Mercadoria", "Conferir", "Loja"]);
    for (const i of itens) expect(i.icone).toBeTruthy();
  });
});

describe("destino inicial por nível", () => {
  it("gestor e supervisor caem na página geral de gestão", () => {
    expect(destinoInicial("manager")).toBe("/gestao");
    expect(destinoInicial("supervisor")).toBe("/gestao");
  });
  it("vendedor cai no pedido e caixa no caixa", () => {
    expect(destinoInicial("seller")).toBe("/pedido");
    expect(destinoInicial("cashier")).toBe("/caixa");
  });
});

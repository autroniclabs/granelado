import { describe, expect, it } from "vitest";
import { PERMISSION_KEYS, defaultPermissions, effectivePermissions } from "./permissions";

describe("permissões padrão por nível", () => {
  it("o gestor tem todas", () => {
    const p = defaultPermissions("manager");
    expect(PERMISSION_KEYS.every((k) => p[k])).toBe(true);
  });

  it("o vendedor só lança pedido", () => {
    const p = defaultPermissions("seller");
    expect(p.place_order).toBe(true);
    expect(PERMISSION_KEYS.filter((k) => p[k])).toEqual(["place_order"]);
  });

  it("o caixa só libera pedido", () => {
    const p = defaultPermissions("cashier");
    expect(p.release_order).toBe(true);
    expect(p.place_order).toBe(false);
    expect(PERMISSION_KEYS.filter((k) => p[k])).toEqual(["release_order"]);
  });

  it("o supervisor opera o estoque, mas produtos, usuários e configurações são liberáveis", () => {
    const p = defaultPermissions("supervisor");
    expect(p.include_stock).toBe(true);
    expect(p.adjust_stock).toBe(true);
    expect(p.cancel_refund_order).toBe(true);
    expect(p.reports).toBe(true);
    expect(p.audit).toBe(true);
    expect(p.manage_access).toBe(true);
    expect(p.manage_products).toBe(false);
    expect(p.manage_users).toBe(false);
    expect(p.store_settings).toBe(false);
  });
});

describe("permissões efetivas", () => {
  it("o gestor sempre tem tudo", () => {
    const p = effectivePermissions("manager", {});
    expect(PERMISSION_KEYS.every((k) => p[k])).toBe(true);
  });
  it("o caixa sem ajustes só libera pedido", () => {
    const p = effectivePermissions("cashier", {});
    expect(PERMISSION_KEYS.filter((k) => p[k])).toEqual(["release_order"]);
  });
  it("ajuste liga permissão extra", () => {
    const p = effectivePermissions("cashier", { place_order: true });
    expect(PERMISSION_KEYS.filter((k) => p[k])).toEqual(["place_order", "release_order"]);
  });
  it("ajuste desliga permissão padrão e mantém as outras", () => {
    const p = effectivePermissions("supervisor", { reports: false });
    expect(p.reports).toBe(false);
    expect(p.audit).toBe(true);
  });
  it("valores inválidos e chaves desconhecidas são ignorados", () => {
    const p = effectivePermissions("seller", { place_order: "sim", chave_inventada: true, reports: 1 });
    expect(p).toEqual(defaultPermissions("seller"));
  });
  it("ajustes que não são objeto são ignorados", () => {
    expect(effectivePermissions("seller", null)).toEqual(defaultPermissions("seller"));
    expect(effectivePermissions("seller", "texto")).toEqual(defaultPermissions("seller"));
  });
});

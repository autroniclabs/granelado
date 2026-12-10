import { describe, expect, it } from "vitest";
import { PERMISSION_KEYS, defaultPermissions } from "./permissions";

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

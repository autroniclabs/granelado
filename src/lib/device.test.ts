import { afterEach, describe, expect, it, vi } from "vitest";
import { deviceHeaders, getDeviceCode, rotuloDoAparelho } from "./device";

function falsoDocumento() {
  const jar: string[] = [];
  const doc = {
    get cookie() {
      return jar.join("; ");
    },
    set cookie(v: string) {
      const par = v.split(";")[0];
      const nome = par.split("=")[0];
      const i = jar.findIndex((c) => c.startsWith(nome + "="));
      if (i >= 0) jar[i] = par;
      else jar.push(par);
    },
  };
  vi.stubGlobal("document", doc);
  return doc;
}

afterEach(() => vi.unstubAllGlobals());

describe("deviceHeaders", () => {
  it("sem código não manda cabeçalho", () => expect(deviceHeaders(undefined)).toEqual({}));
  it("com código manda x-dispositivo", () => expect(deviceHeaders("abc")).toEqual({ "x-dispositivo": "abc" }));
});

describe("getDeviceCode", () => {
  it("fora do navegador devolve undefined", () => expect(getDeviceCode()).toBeUndefined());
  it("cria o cookie uma vez e reaproveita", () => {
    const doc = falsoDocumento();
    const a = getDeviceCode();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(doc.cookie).toContain(`granelado_dispositivo=${a}`);
    expect(getDeviceCode()).toBe(a);
  });
});

describe("rotuloDoAparelho", () => {
  it("reconhece navegador e sistema", () => {
    expect(rotuloDoAparelho("Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537")).toBe("Chrome em Windows");
    expect(rotuloDoAparelho("Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537")).toBe("Chrome em Android");
  });
});

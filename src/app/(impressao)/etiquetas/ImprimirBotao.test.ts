import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createServerClient: async () => ({ rpc }) }));

import ImprimirBotao, { imprimirEtiquetas, imprimirUmaVez } from "./ImprimirBotao";
import { registrarReimpressao } from "./actions";

const html = (reimpressao: boolean) =>
  renderToStaticMarkup(createElement(ImprimirBotao, { groupId: "g1", reimpressao }));

beforeEach(() => {
  rpc.mockReset();
  rpc.mockResolvedValue({ error: null });
});

describe("ImprimirBotao", () => {
  it("na reimpressão mostra o campo obrigatório de motivo, antes do botão", () => {
    const h = html(true);
    expect(h).toContain("Motivo da reimpressão");
    expect(h).toContain('required=""');
    expect(h).toContain('maxLength="200"');
    expect(h.indexOf("<input")).toBeLessThan(h.indexOf("<button"));
  });
  it("na primeira impressão não pede motivo", () => {
    const h = html(false);
    expect(h).not.toContain("<input");
    expect(h).not.toContain("Motivo");
    expect(h).toContain("Imprimir");
  });
});

describe("imprimirEtiquetas", () => {
  const passos = () => {
    const ordem: string[] = [];
    return {
      ordem,
      registrar: async (motivo: string) => (ordem.push(`registrar:${motivo}`), { ok: true, mensagem: "" }),
      imprimir: () => void ordem.push("imprimir"),
    };
  };

  it("sem motivo (vazio, espaços, tab, enter) mostra o erro e não registra nem imprime", async () => {
    for (const motivo of ["", "   ", "\t\n "]) {
      const p = passos();
      const erro = await imprimirEtiquetas({ reimpressao: true, motivo, ...p });
      expect(erro).toBe("Informe o motivo da reimpressão.");
      expect(p.ordem).toEqual([]);
    }
  });
  it("com motivo registra primeiro e só então imprime", async () => {
    const p = passos();
    expect(await imprimirEtiquetas({ reimpressao: true, motivo: " rasgou\n", ...p })).toBe("");
    expect(p.ordem).toEqual(["registrar:rasgou", "imprimir"]);
  });
  it("se o registro falha, não imprime e devolve a mensagem", async () => {
    const p = passos();
    const erro = await imprimirEtiquetas({
      reimpressao: true,
      motivo: "rasgou",
      registrar: async () => ({ ok: false, mensagem: "Sem permissão." }),
      imprimir: p.imprimir,
    });
    expect(erro).toBe("Sem permissão.");
    expect(p.ordem).toEqual([]);
  });
  it("na primeira impressão só imprime", async () => {
    const p = passos();
    expect(await imprimirEtiquetas({ reimpressao: false, motivo: "", ...p })).toBe("");
    expect(p.ordem).toEqual(["imprimir"]);
  });
});

describe("imprimirUmaVez", () => {
  const cenario = (registrar: () => Promise<{ ok: boolean; mensagem: string }>) => {
    const imprimir = vi.fn();
    const estados: boolean[] = [];
    return {
      imprimir,
      estados,
      trava: { current: false },
      passos: { reimpressao: true, motivo: "rasgou", registrar: vi.fn(registrar), imprimir },
      enviando: (v: boolean) => void estados.push(v),
    };
  };

  it("dois cliques seguidos registram e imprimem uma vez só", async () => {
    const c = cenario(async () => ({ ok: true, mensagem: "" }));
    const [a, b] = await Promise.all([
      imprimirUmaVez(c.trava, c.enviando, c.passos),
      imprimirUmaVez(c.trava, c.enviando, c.passos),
    ]);
    expect([a, b]).toEqual(["", null]);
    expect(c.passos.registrar).toHaveBeenCalledTimes(1);
    expect(c.imprimir).toHaveBeenCalledTimes(1);
    expect(c.estados).toEqual([true, false]);
    expect(c.trava.current).toBe(false);
  });
  it("se o envio é rejeitado, avisa, não imprime e libera o botão", async () => {
    const c = cenario(async () => Promise.reject(new Error("rede")));
    expect(await imprimirUmaVez(c.trava, c.enviando, c.passos)).toBe("Não foi possível registrar. Tente de novo.");
    expect(c.imprimir).not.toHaveBeenCalled();
    expect(c.estados).toEqual([true, false]);
    expect(c.trava.current).toBe(false);
  });
  it("a primeira impressão abre já no clique", () => {
    const c = cenario(async () => ({ ok: true, mensagem: "" }));
    void imprimirUmaVez(c.trava, c.enviando, { ...c.passos, reimpressao: false });
    expect(c.imprimir).toHaveBeenCalledTimes(1);
  });
});

describe("registrarReimpressao", () => {
  it("manda o motivo aparado para o banco", async () => {
    expect(await registrarReimpressao("g1", "\t rasgou \n")).toEqual({ ok: true, mensagem: "" });
    expect(rpc).toHaveBeenCalledWith("log_reprint", { p_group: "g1", p_reason: "rasgou" });
  });
  it("traduz a recusa por falta de motivo", async () => {
    rpc.mockResolvedValue({ error: { message: "motivo_obrigatorio" } });
    expect(await registrarReimpressao("g1", "\n")).toEqual({ ok: false, mensagem: "Informe o motivo da reimpressão." });
  });
});

import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import type { LinhaRegistro } from "@/lib/registro";
import {
  categoriasDoNivel,
  COLUNAS_DO_CSV,
  contextoDoRegistro,
  lerLojaAtual,
  linhasDoCsv,
  mensagemSemLinhas,
} from "./consulta";

const linha = (campos: Partial<LinhaRegistro>): LinhaRegistro => ({
  id: 1,
  created_at: "2026-12-24T02:30:00Z",
  user_label: "0001 - Maria",
  action: "reimpressao",
  category: "estoque",
  weight: "attention",
  entity: "groups",
  entity_id: "g1",
  before: null,
  after: { code: 12 },
  reason: "rasgou",
  ...campos,
});

const contexto = contextoDoRegistro("America/Sao_Paulo", [{ user_id: "u2", user_code: 7, name: "João" }]);

describe("linhasDoCsv", () => {
  it("usa as colunas da tela e a data no fuso da loja", () => {
    expect(COLUNAS_DO_CSV).toEqual(["Data e hora", "Usuário", "O que foi feito", "Detalhe", "Motivo"]);
    expect(linhasDoCsv([linha({})], contexto)).toEqual([
      {
        // 02:30 UTC ainda é o dia 23 na loja.
        "Data e hora": "23/12/2026, 23:30:00",
        Usuário: "0001 - Maria",
        "O que foi feito": "Reimpressão de etiqueta",
        Detalhe: "Código 12",
        Motivo: "rasgou",
      },
    ]);
  });

  it("diz quem foi afetado e traduz o motivo do bloqueio, como na tela", () => {
    const [r] = linhasDoCsv(
      [linha({ action: "acesso_negado", entity: "profiles", entity_id: "u2", reason: "pausado", user_label: null })],
      contexto,
    );
    expect(r).toMatchObject({ Usuário: "—", Detalhe: "0007 - João", Motivo: "Acesso pausado" });
  });

  it("deixa a ação desconhecida com o nome técnico", () => {
    const [r] = linhasDoCsv([linha({ action: "acao_nova", after: null, reason: null })], contexto);
    expect(r).toMatchObject({ "O que foi feito": "acao_nova", Motivo: "—" });
  });

  it.each(["=1+1", "+cmd", "-cmd", "@SOMA(A1)"])("motivo %s não vira fórmula na planilha", (motivo) => {
    const csv = Buffer.from(toCsv(linhasDoCsv([linha({ reason: motivo })], contexto), COLUNAS_DO_CSV)).toString("latin1");
    expect(csv).toContain(`;'${motivo}\r\n`);
  });
});

describe("lerLojaAtual", () => {
  // Dono da plataforma que também é gestor: o RLS deixa ver todas as lojas, então o filtro é obrigatório.
  const banco = (loja: string | null) => {
    const filtros: string[] = [];
    const lojas = [{ id: "a", timezone: "America/Manaus" }, { id: "b", timezone: "America/Belem" }];
    const perfis = [
      { user_id: "u1", user_code: 1, name: "Ana", role: "manager", store_id: "b" },
      { user_id: "u9", user_code: 1, name: "Outra loja", role: "manager", store_id: "a" },
    ];
    const tabela = (nome: "stores" | "profiles") => {
      let linhas: Record<string, unknown>[] = nome === "stores" ? lojas : perfis;
      const q = {
        select: () => q,
        eq: (coluna: string, valor: unknown) => {
          filtros.push(`${nome}.${coluna}=${String(valor)}`);
          linhas = linhas.filter((l) => l[coluna] === valor);
          return q;
        },
        order: () => q,
        maybeSingle: async () => ({ data: linhas.length === 1 ? linhas[0] : null }),
        then: (ok: (r: { data: unknown }) => unknown) => Promise.resolve({ data: linhas }).then(ok),
      };
      return q;
    };
    const supabase = { rpc: async () => ({ data: loja }), from: tabela } as unknown as Parameters<typeof lerLojaAtual>[0];
    return { supabase, filtros };
  };

  it("traz o fuso e as pessoas só da loja atual", async () => {
    const { supabase, filtros } = banco("b");
    const r = await lerLojaAtual(supabase);
    expect(r.fuso).toBe("America/Belem");
    expect(r.pessoas.map((p) => p.user_id)).toEqual(["u1"]);
    expect(filtros.sort()).toEqual(["profiles.store_id=b", "stores.id=b"]);
  });
});

describe("categoriasDoNivel", () => {
  const nomes = (nivel: string | undefined) => categoriasDoNivel(nivel).map(([chave]) => chave);

  it("o gestor vê todas", () => {
    expect(nomes("manager")).toEqual(["estoque", "pedidos", "acessos", "pessoas", "configuracao", "auditoria", "outras"]);
  });
  it.each(["supervisor", "seller", "cashier", undefined])("%s não recebe as que nunca vê", (nivel) => {
    expect(nomes(nivel)).toEqual(["estoque", "pedidos", "acessos", "auditoria"]);
  });
});

describe("mensagemSemLinhas", () => {
  it("sem a rotina, não afirma que nada mudou", () => {
    expect(mensagemSemLinhas(false)).toBe("Nada de atenção neste período. Marque “Incluir rotina” para ver o dia a dia.");
  });
  it("com a rotina incluída, diz que não houve alteração", () => {
    expect(mensagemSemLinhas(true)).toBe("Nenhuma alteração neste período.");
  });
});

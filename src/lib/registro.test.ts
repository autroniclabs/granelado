import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { consultaDoRegistro, hojeNoFuso, lerFiltrosRegistro } from "@/app/(app)/auditoria/registro/consulta";
import { categoriaDaAcao, detalheDaAcao, motivoDaAcao, ROTULO_CATEGORIA, rotuloDaAcao, type LinhaRegistro } from "./registro";

function linha(action: string, extra: Partial<LinhaRegistro> = {}): LinhaRegistro {
  return {
    id: 1,
    created_at: "2026-12-24T12:00:00Z",
    user_label: "0001 - Ana",
    action,
    category: "outras",
    weight: "attention",
    entity: null,
    entity_id: null,
    before: null,
    after: null,
    reason: null,
    ...extra,
  };
}

/** Todas as ações que as migrações gravam no audit_log. */
const ACOES = [
  "acesso_liberado", "acesso_negado", "acesso_pausado", "aparelho_aprovado", "aparelho_novo", "aparelho_recusado",
  "aparelho_registrado", "aparelho_revogado", "auditoria_aberta", "auditoria_encerrada", "aviso_grupo_aberto_ignorado",
  "baixa", "consistencia_verificada", "convite_aceito", "dono_acesso_alterado", "dono_adicionado", "dono_cnpj_alterado",
  "dono_gestor_alterado", "dono_gestor_excluido", "dono_loja_bloqueada", "dono_pagamento_registrado", "dono_removido",
  "dono_suporte_acesso", "escala_alterada", "etiqueta_invalida", "etiqueta_substituida", "expediente_alterado",
  "fuso_alterado", "gestor_excluido", "gestor_nomeado", "gestor_saiu", "grupo_excluido", "grupo_incluido",
  "liberacao_cancelada", "liberacao_temporaria", "loja_criada", "nivel_alterado", "pedido_cancelado", "pedido_estornado",
  "pedido_lancado", "pedido_liberado", "permissao_alterada", "produto_alterado", "produto_criado", "reimpressao",
  "sessao_derrubada", "sku_alterado", "usuario_ativado", "usuario_criado", "usuario_inativado",
];

describe("rotuloDaAcao", () => {
  it("traduz uma ação conhecida", () => {
    expect(rotuloDaAcao("baixa")).toBe("Baixa de saldo");
    expect(rotuloDaAcao("reimpressao")).toBe("Reimpressão de etiqueta");
  });

  it("devolve o nome técnico quando não conhece", () => {
    expect(rotuloDaAcao("acao_nova")).toBe("acao_nova");
    expect(rotuloDaAcao("toString")).toBe("toString");
  });

  it("tem rótulo para todas as ações que o banco grava", () => {
    for (const a of ACOES) expect(rotuloDaAcao(a), a).not.toBe(a);
  });

  it("tem rótulo para toda ação citada na classificação do banco", () => {
    const pasta = "supabase/migrations";
    const sql = readFileSync(`${pasta}/${readdirSync(pasta).find((f) => f.startsWith("0032"))}`, "utf8");
    const funcao = sql.slice(sql.indexOf("function public.log_action_info("));
    const acoes = [...funcao.matchAll(/'([a-z]+_[a-z_]+|baixa|reimpressao)'/g)].map((m) => m[1]);
    expect(acoes.length).toBeGreaterThan(30);
    for (const a of acoes) expect(rotuloDaAcao(a), a).not.toBe(a);
  });

  it("nomeia as categorias", () => {
    expect(ROTULO_CATEGORIA).toEqual({
      estoque: "Estoque",
      pedidos: "Pedidos",
      acessos: "Acessos e aparelhos",
      pessoas: "Pessoas e permissões",
      configuracao: "Produtos e configuração",
      auditoria: "Auditoria",
      outras: "Outras",
    });
  });
});

describe("detalheDaAcao", () => {
  it("reimpressão mostra o código", () => {
    expect(detalheDaAcao(linha("reimpressao", { after: { code: "K7MQ3XB9T-12" } }))).toBe("Código K7MQ3XB9T-12");
    expect(detalheDaAcao(linha("reimpressao", { after: { code: 12 } }))).toBe("Código 12");
  });

  it("baixa mostra o saldo antes e depois", () => {
    expect(detalheDaAcao(linha("baixa", { before: { balance: 18 }, after: { balance: 15 } }))).toBe("Saldo 18 → 15");
    expect(detalheDaAcao(linha("baixa", { before: { balance: 2 }, after: { balance: 0 } }))).toBe("Saldo 2 → 0");
  });

  it("estorno e cancelamento mostram o número do pedido", () => {
    expect(detalheDaAcao(linha("pedido_estornado", { after: { number: 42, qty: 3 } }))).toBe("Pedido 42");
    expect(detalheDaAcao(linha("pedido_cancelado", { after: { number: 42 } }))).toBe("Pedido 42");
  });

  it("troca de etiqueta mostra o código antigo e o novo", () => {
    const l = linha("etiqueta_substituida", { before: { old_code: 7 }, after: { new_code: 9, balance: 4 } });
    expect(detalheDaAcao(l)).toBe("Código 7 → 9");
  });

  it("entrada mostra o código e a quantidade", () => {
    expect(detalheDaAcao(linha("grupo_incluido", { after: { code: 12, qty: 100 } }))).toBe("Código 12, quantidade 100");
  });

  it("mostra quem foi afetado quando a tela sabe o nome", () => {
    const pessoas = { u1: "0003 - Bia" };
    expect(detalheDaAcao(linha("acesso_pausado", { entity: "profiles", entity_id: "u1" }), { pessoas })).toBe("0003 - Bia");
    expect(detalheDaAcao(linha("aparelho_revogado", { entity: "user_devices", after: { user: "u1" } }), { pessoas })).toBe(
      "Aparelho de 0003 - Bia",
    );
    const nivel = linha("nivel_alterado", { entity: "profiles", entity_id: "u1", before: { role: "seller" }, after: { role: "cashier" } });
    expect(detalheDaAcao(nivel, { pessoas })).toBe("0003 - Bia: Vendedor → Caixa");
    const permissao = linha("permissao_alterada", { entity: "profiles", entity_id: "u1", after: { reports: false } });
    expect(detalheDaAcao(permissao, { pessoas })).toBe("0003 - Bia: Relatórios desligada");
  });

  it("horários e datas usam o fuso da loja", () => {
    const l = linha("liberacao_temporaria", { after: { until: "2026-12-25T01:30:00+00:00" } });
    expect(detalheDaAcao(l, { fuso: "America/Sao_Paulo" })).toBe("até 24/12/2026, 22:30");
    const escala = linha("escala_alterada", { after: { days: [1, 2, 3, 4, 5], starts_at: "08:00:00", ends_at: "12:00:00" } });
    expect(detalheDaAcao(escala)).toBe("Seg a Sex, 08:00–12:00");
    expect(detalheDaAcao(linha("escala_alterada"))).toBe("Sem restrição");
  });

  it("fica vazio quando não há nada útil", () => {
    expect(detalheDaAcao(linha("auditoria_encerrada"))).toBe("");
    expect(detalheDaAcao(linha("baixa"))).toBe("");
    expect(detalheDaAcao(linha("acao_nova", { after: { code: 1 } }))).toBe("");
    for (const a of ACOES.filter((x) => x !== "escala_alterada")) expect(detalheDaAcao(linha(a)), a).toBe("");
  });

  it("nunca mostra preço nem dado que não foi pedido", () => {
    const sujo = { amount: 99.9, price: "R$ 99,90", valor: 99.9, email: "x@y.com" };
    for (const a of ACOES) {
      const texto = detalheDaAcao(linha(a, { before: sujo, after: { ...sujo, access_until: "2027-01-10T12:00:00Z" } }));
      expect(texto, a).not.toMatch(/R\$|99|@/);
    }
  });
});

describe("motivoDaAcao", () => {
  it("traduz o código de acesso negado e mostra — sem motivo", () => {
    expect(motivoDaAcao(linha("acesso_negado", { reason: "fora_do_horario" }))).toBe("Fora do horário de trabalho");
    expect(motivoDaAcao(linha("baixa", { reason: "sobra cortada" }))).toBe("sobra cortada");
    expect(motivoDaAcao(linha("baixa"))).toBe("—");
  });
});

describe("lerFiltrosRegistro", () => {
  const hoje = "2026-12-24";

  it("usa os últimos 7 dias, sem rotina, na primeira página", () => {
    expect(lerFiltrosRegistro({}, hoje)).toEqual({
      de: "2026-12-18", ate: "2026-12-24", usuario: null, categoria: null, rotina: false, pagina: 1,
    });
  });

  it("lê os filtros válidos", () => {
    const f = lerFiltrosRegistro(
      { de: "2026-12-01", ate: "2026-12-05", usuario: "7", categoria: "pedidos", rotina: "1", pagina: "3" },
      hoje,
    );
    expect(f).toEqual({ de: "2026-12-01", ate: "2026-12-05", usuario: 7, categoria: "pedidos", rotina: true, pagina: 3 });
  });

  it("troca o período invertido", () => {
    const f = lerFiltrosRegistro({ de: "2026-12-20", ate: "2026-12-01" }, hoje);
    expect([f.de, f.ate]).toEqual(["2026-12-01", "2026-12-20"]);
  });

  it("descarta datas que o banco recusaria", () => {
    for (const ruim of ["", "abc", "2026-02-31", "2026-13-01", "0000-01-01", "2026-1-1", "2026-12-01'; drop"]) {
      const f = lerFiltrosRegistro({ de: ruim, ate: ruim }, hoje);
      expect([f.de, f.ate], ruim).toEqual(["2026-12-18", "2026-12-24"]);
    }
  });

  it("completa o período quando só uma data vem", () => {
    expect(lerFiltrosRegistro({ ate: "2026-03-02" }, hoje).de).toBe("2026-02-24");
    expect(lerFiltrosRegistro({ de: "2026-12-01" }, hoje).ate).toBe(hoje);
  });

  it("página inválida vira 1", () => {
    for (const pagina of ["0", "-2", "abc", "1.5", "99999999999999999999"]) {
      expect(lerFiltrosRegistro({ pagina }, hoje).pagina, pagina).toBe(1);
    }
  });

  it("ignora categoria fora da lista e usuário inválido", () => {
    expect(lerFiltrosRegistro({ categoria: "precos" }, hoje).categoria).toBeNull();
    expect(lerFiltrosRegistro({ categoria: "toString" }, hoje).categoria).toBeNull();
    for (const usuario of ["abc", "7x", "99999999999", "-1"]) {
      expect(lerFiltrosRegistro({ usuario }, hoje).usuario, usuario).toBeNull();
    }
  });

  it("monta o endereço com os mesmos filtros", () => {
    const f = lerFiltrosRegistro({ usuario: "7", categoria: "estoque", rotina: "1", pagina: "2" }, hoje);
    expect(lerFiltrosRegistro(Object.fromEntries(new URLSearchParams(consultaDoRegistro(f, 2))), hoje)).toEqual(f);
    expect(consultaDoRegistro(f)).not.toContain("pagina");
  });
});

describe("hojeNoFuso", () => {
  it("usa o dia do fuso da loja, não o do servidor", () => {
    expect(hojeNoFuso("America/Sao_Paulo", new Date("2026-12-24T02:00:00Z"))).toBe("2026-12-23");
    expect(hojeNoFuso("America/Sao_Paulo", new Date("2026-12-24T04:00:00Z"))).toBe("2026-12-24");
  });
});

describe("nome_alterado", () => {
  it("mostra o nome de antes e o de depois", () => {
    const linha = {
      id: 1, created_at: "2026-12-30T12:00:00Z", user_label: null, action: "nome_alterado", category: "pessoas", weight: "attention",
      entity: "profiles", entity_id: "u1", before: { name: "11 90000-0000" }, after: { name: "Ana Lima" }, reason: null,
    };
    expect(detalheDaAcao(linha)).toBe("11 90000-0000 → Ana Lima");
  });
});

describe("categoriaDaAcao", () => {
  it("é a mesma divisão que o banco faz (migração 0032)", () => {
    const sql = readFileSync("supabase/migrations/0032_corrigir_nome.sql", "utf-8");
    const blocos = [...sql.matchAll(/when p_action in \(([^)]*)\) then '(estoque|pedidos|acessos|pessoas|configuracao|auditoria)'/g)];
    expect(blocos).toHaveLength(6);
    for (const [, lista, categoria] of blocos) {
      for (const [, acao] of lista.matchAll(/'([a-z_]+)'/g)) expect([acao, categoriaDaAcao(acao)]).toEqual([acao, categoria]);
    }
    expect(categoriaDaAcao("acao_nova")).toBe("outras");
  });
});

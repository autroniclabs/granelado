// Registro de alterações: traduz o que o banco grava no audit_log para o lojista.
// Nunca mostra preço (R2): o Detalhe só usa os campos escolhidos aqui, nunca o "antes e depois" inteiro.
import { descreverHorario } from "./diasDaSemana";
import type { PermissionKey } from "./permissions";

export type LinhaRegistro = {
  id: number;
  created_at: string;
  user_label: string | null;
  action: string;
  category: string;
  weight: string;
  entity: string | null;
  entity_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  reason: string | null;
};

export const ROTULO_CATEGORIA: Record<string, string> = {
  estoque: "Estoque",
  pedidos: "Pedidos",
  acessos: "Acessos e aparelhos",
  pessoas: "Pessoas e permissões",
  configuracao: "Produtos e configuração",
  auditoria: "Auditoria",
  outras: "Outras",
};

const ROTULOS: Record<string, string> = {
  baixa: "Baixa de saldo",
  grupo_excluido: "Grupo excluído",
  etiqueta_substituida: "Etiqueta substituída",
  reimpressao: "Reimpressão de etiqueta",
  etiqueta_invalida: "Leitura de etiqueta inválida",
  aviso_grupo_aberto_ignorado: "Aviso de grupo aberto ignorado",
  grupo_incluido: "Entrada no estoque",
  pedido_cancelado: "Pedido cancelado",
  pedido_estornado: "Pedido estornado",
  pedido_lancado: "Pedido lançado",
  pedido_liberado: "Pedido liberado",
  aparelho_novo: "Aparelho novo aguardando aprovação",
  aparelho_aprovado: "Aparelho aprovado",
  aparelho_recusado: "Aparelho recusado",
  aparelho_revogado: "Aparelho revogado",
  aparelho_registrado: "Aparelho registrado",
  sessao_derrubada: "Sessão encerrada em outro aparelho",
  acesso_negado: "Acesso negado",
  acesso_pausado: "Acesso pausado",
  acesso_liberado: "Pausa de acesso retirada",
  liberacao_temporaria: "Liberação temporária de acesso",
  liberacao_cancelada: "Liberação temporária cancelada",
  usuario_criado: "Usuário criado",
  permissao_alterada: "Permissão alterada",
  nivel_alterado: "Nível alterado",
  convite_aceito: "Convite aceito",
  usuario_ativado: "Usuário reativado",
  usuario_inativado: "Usuário inativado",
  nome_alterado: "Nome corrigido",
  gestor_nomeado: "Gestor nomeado",
  gestor_excluido: "Gestor excluído",
  gestor_saiu: "Gestor saiu da loja",
  produto_criado: "Produto cadastrado",
  produto_alterado: "Produto alterado",
  sku_alterado: "Código do produto alterado",
  expediente_alterado: "Expediente da loja alterado",
  escala_alterada: "Escala de pessoa alterada",
  fuso_alterado: "Fuso horário alterado",
  auditoria_aberta: "Auditoria aberta",
  auditoria_encerrada: "Auditoria encerrada",
  consistencia_verificada: "Consistência verificada",
  loja_criada: "Loja criada",
  dono_acesso_alterado: "Prazo de acesso alterado pelo sistema",
  dono_pagamento_registrado: "Pagamento confirmado pelo sistema",
  dono_loja_bloqueada: "Loja bloqueada pelo sistema",
  dono_cnpj_alterado: "CNPJ alterado pelo sistema",
  dono_gestor_alterado: "Gestor trocado pelo sistema",
  dono_gestor_excluido: "Gestor excluído pelo sistema",
  dono_suporte_acesso: "Consulta de suporte do sistema",
  dono_adicionado: "Dono da plataforma adicionado",
  dono_removido: "Dono da plataforma removido",
};

const NIVEIS: Record<string, string> = {
  manager: "Gestor",
  supervisor: "Supervisor",
  seller: "Vendedor",
  cashier: "Caixa",
};

const PERMISSOES: Record<PermissionKey, string> = {
  place_order: "Lançar pedido",
  release_order: "Liberar pedido",
  include_stock: "Incluir estoque",
  adjust_stock: "Ajustar estoque",
  cancel_refund_order: "Cancelar e estornar pedido",
  reports: "Relatórios",
  audit: "Auditoria",
  manage_products: "Cadastrar produtos",
  manage_users: "Gerenciar usuários",
  store_settings: "Configurações da loja",
  manage_access: "Acessos e aparelhos",
};

const MOTIVOS_DE_BLOQUEIO: Record<string, string> = {
  fora_do_horario: "Fora do horário de trabalho",
  pausado: "Acesso pausado",
  aparelho_pendente: "Aparelho aguardando aprovação",
  aparelho_nao_autorizado: "Aparelho não autorizado",
  sessao_encerrada: "Conta aberta em outro aparelho",
};

const doMapa = (mapa: Record<string, string>, chave: string) => (Object.hasOwn(mapa, chave) ? mapa[chave] : null);

export function rotuloDaAcao(action: string): string {
  return doMapa(ROTULOS, action) ?? action;
}

export function motivoDaAcao(l: LinhaRegistro): string {
  if (!l.reason) return "—";
  return (l.action === "acesso_negado" && doMapa(MOTIVOS_DE_BLOQUEIO, l.reason)) || l.reason;
}

export type ContextoDoDetalhe = {
  /** Fuso da loja, para datas e horas. */
  fuso?: string;
  /** user_id -> "0001 - Nome", para dizer quem foi afetado. */
  pessoas?: Record<string, string>;
};

const texto = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const numero = (v: unknown) => (typeof v === "number" ? v.toLocaleString("pt-BR") : "");
const juntar = (...partes: string[]) => partes.filter(Boolean).join(", ");
const comRotulo = (rotulo: string, valor: string) => (valor ? `${rotulo} ${valor}` : "");
const mudanca = (de: string, para: string) => (de && para ? `${de} → ${para}` : "");
const horario = (dias: unknown, inicio: unknown, fim: unknown) =>
  descreverHorario(Array.isArray(dias) ? (dias as number[]) : null, texto(inicio) || null, texto(fim) || null);

function data(v: unknown, fuso: string, comHora: boolean): string {
  const d = new Date(texto(v));
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: comHora ? "short" : undefined,
    timeZone: fuso,
  }).format(d);
}

/** Texto curto sobre o que foi mexido. Vazio quando não há nada útil para mostrar. */
export function detalheDaAcao(l: LinhaRegistro, { fuso = "America/Sao_Paulo", pessoas = {} }: ContextoDoDetalhe = {}): string {
  const antes = l.before ?? {};
  const depois = l.after ?? {};
  const pessoa = (id: unknown) => doMapa(pessoas, texto(id)) ?? "";
  const afetado = l.entity === "profiles" ? pessoa(l.entity_id) : "";
  const sobre = (detalhe: string) => (afetado && detalhe ? `${afetado}: ${detalhe}` : afetado || detalhe);

  switch (l.action) {
    case "reimpressao":
    case "etiqueta_invalida":
      return comRotulo("Código", texto(depois.code));
    case "baixa":
      return comRotulo("Saldo", mudanca(numero(antes.balance), numero(depois.balance)));
    case "grupo_excluido":
      return juntar(comRotulo("Código", texto(antes.code)), comRotulo("saldo", numero(antes.balance)));
    case "etiqueta_substituida":
      return comRotulo("Código", mudanca(texto(antes.old_code), texto(depois.new_code)));
    case "grupo_incluido":
      return juntar(comRotulo("Código", texto(depois.code)), comRotulo("quantidade", numero(depois.qty)));
    case "aviso_grupo_aberto_ignorado":
      return juntar(comRotulo("Pedido", texto(depois.number)), comRotulo("grupo aberto", texto(depois.open_group_code)));
    case "pedido_lancado":
    case "pedido_liberado":
    case "pedido_cancelado":
    case "pedido_estornado":
      return comRotulo("Pedido", texto(depois.number));
    case "aparelho_novo":
    case "aparelho_registrado":
      return texto(depois.label);
    case "aparelho_aprovado":
    case "aparelho_recusado":
    case "aparelho_revogado":
      return juntar(
        comRotulo("Aparelho de", pessoa(depois.user)),
        depois.por === "codigo_de_email" ? "confirmado por código no e-mail" : "",
      );
    case "acesso_negado":
    case "acesso_pausado":
    case "acesso_liberado":
    case "liberacao_cancelada":
    case "usuario_ativado":
    case "usuario_inativado":
      return afetado;
    case "liberacao_temporaria":
      return sobre(comRotulo("até", data(depois.until, fuso, true)));
    case "usuario_criado": {
      const codigo = texto(depois.user_code);
      const nome = texto(depois.name);
      const nivel = doMapa(NIVEIS, texto(depois.role));
      const quem = codigo && nome ? `${codigo.padStart(4, "0")} - ${nome}` : nome;
      return quem && nivel ? `${quem} (${nivel})` : quem;
    }
    case "permissao_alterada": {
      const mudancas = Object.entries(depois).flatMap(([chave, ligada]) => {
        const nome = doMapa(PERMISSOES, chave);
        return nome && typeof ligada === "boolean" ? [`${nome} ${ligada ? "ligada" : "desligada"}`] : [];
      });
      return sobre(juntar(...mudancas));
    }
    case "nome_alterado":
      return mudanca(texto(antes.name), texto(depois.name));
    case "nivel_alterado":
    case "gestor_nomeado":
      return sobre(mudanca(doMapa(NIVEIS, texto(antes.role)) ?? "", doMapa(NIVEIS, texto(depois.role)) ?? ""));
    case "gestor_excluido":
    case "gestor_saiu":
    case "dono_gestor_excluido":
      return juntar(afetado, comRotulo("assume", pessoa(depois.successor)));
    case "produto_criado":
      return juntar(texto(depois.name), comRotulo("código", texto(depois.sku)));
    case "produto_alterado":
    case "loja_criada":
      return texto(depois.name);
    case "sku_alterado":
      return comRotulo("Código", mudanca(texto(antes.sku), texto(depois.sku)));
    case "expediente_alterado":
      return l.after ? horario(depois.open_days, depois.opens_at, depois.closes_at) : "";
    case "escala_alterada":
      // "depois" nulo = a escala foi retirada.
      return sobre(horario(depois.days, depois.starts_at, depois.ends_at));
    case "fuso_alterado":
      return mudanca(texto(antes.timezone), texto(depois.timezone));
    case "auditoria_aberta":
      if (!l.after) return "";
      return depois.product_id ? "Um produto" : "Todos os produtos";
    case "consistencia_verificada":
      return typeof depois.differences === "number" ? `Diferenças encontradas: ${numero(depois.differences)}` : "";
    case "convite_aceito":
      return texto(depois.partner_label);
    case "dono_acesso_alterado":
    case "dono_pagamento_registrado":
    case "dono_loja_bloqueada":
      return comRotulo("Acesso até", data(depois.access_until, fuso, false));
    case "dono_cnpj_alterado":
      return comRotulo("CNPJ", mudanca(texto(antes.cnpj), texto(depois.cnpj)));
    case "dono_gestor_alterado":
      return comRotulo("Novo gestor:", pessoa(depois.manager));
    default:
      return "";
  }
}

const ACOES_DA_CATEGORIA: Record<string, string> = {
  estoque: "baixa grupo_excluido etiqueta_substituida reimpressao etiqueta_invalida aviso_grupo_aberto_ignorado grupo_incluido",
  pedidos: "pedido_cancelado pedido_estornado pedido_lancado pedido_liberado",
  acessos: "aparelho_novo aparelho_aprovado aparelho_recusado aparelho_revogado sessao_derrubada acesso_negado acesso_pausado acesso_liberado liberacao_temporaria liberacao_cancelada aparelho_registrado",
  pessoas: "usuario_criado permissao_alterada nivel_alterado convite_aceito usuario_ativado usuario_inativado gestor_nomeado gestor_excluido gestor_saiu nome_alterado",
  configuracao: "produto_criado produto_alterado sku_alterado expediente_alterado escala_alterada fuso_alterado",
  auditoria: "auditoria_aberta auditoria_encerrada consistencia_verificada",
};

/** A categoria de uma ação, igual à do banco. O resumo de hoje só traz a ação. */
export function categoriaDaAcao(action: string): string {
  return Object.keys(ACOES_DA_CATEGORIA).find((c) => ACOES_DA_CATEGORIA[c].split(" ").includes(action)) ?? "outras";
}

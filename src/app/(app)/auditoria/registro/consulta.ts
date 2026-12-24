import type { SupabaseClient } from "@supabase/supabase-js";
import { formatUser } from "@/lib/formatUser";
import { detalheDaAcao, motivoDaAcao, ROTULO_CATEGORIA, rotuloDaAcao, type ContextoDoDetalhe, type LinhaRegistro } from "@/lib/registro";
import { formatarDataHora } from "../../relatorios/movimentacoes/consulta";

// Filtros do Registro de alterações, usados pela tela e pela planilha. O período é sempre obrigatório.
export type FiltrosRegistro = {
  de: string; // AAAA-MM-DD
  ate: string;
  usuario: number | null;
  categoria: string | null;
  rotina: boolean;
  pagina: number;
};

export const POR_PAGINA = 50;

type Params = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Só aceita datas que existem (e que o banco entende). */
function dataValida(texto: string): boolean {
  if (!/^[12]\d{3}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** O dia de hoje (AAAA-MM-DD) no fuso da loja. */
export function hojeNoFuso(fuso: string, agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

/** Lê os filtros da URL. O que vier inválido vira o padrão: os últimos 7 dias, contando hoje. */
export function lerFiltrosRegistro(p: Params, hoje: string): FiltrosRegistro {
  let ate = dataValida(um(p.ate)) ? um(p.ate) : hoje;
  let de = dataValida(um(p.de)) ? um(p.de) : somarDias(ate, -6);
  if (ate < de) [de, ate] = [ate, de];
  const usuario = um(p.usuario);
  const categoria = um(p.categoria);
  const pagina = um(p.pagina);
  return {
    de,
    ate,
    usuario: /^\d{1,9}$/.test(usuario) ? Number(usuario) : null,
    categoria: Object.hasOwn(ROTULO_CATEGORIA, categoria) ? categoria : null,
    rotina: um(p.rotina) === "1",
    pagina: /^\d{1,6}$/.test(pagina) ? Math.max(Number(pagina), 1) : 1,
  };
}

/** Os mesmos filtros de volta para o endereço (sem página = desde o começo, como a planilha). */
export function consultaDoRegistro(f: FiltrosRegistro, pagina?: number): string {
  const p = new URLSearchParams({ de: f.de, ate: f.ate });
  if (f.usuario !== null) p.set("usuario", String(f.usuario));
  if (f.categoria) p.set("categoria", f.categoria);
  if (f.rotina) p.set("rotina", "1");
  if (pagina && pagina > 1) p.set("pagina", String(pagina));
  return p.toString();
}

/** Uma fatia do registro (ordem fixa: mais recente primeiro). Quem não pode ver é barrado no banco. */
export async function buscarRegistro(supabase: SupabaseClient, f: FiltrosRegistro, de: number, ate: number) {
  return supabase
    .rpc("change_log", {
      p_from: f.de,
      p_to: f.ate,
      p_user: f.usuario,
      p_category: f.categoria,
      p_routine: f.rotina,
    })
    .range(de, ate);
}

type Pessoa = { user_id: string; user_code: number; name: string };

/**
 * Fuso e pessoas da loja de quem está logado. O filtro por loja é necessário: o dono da plataforma
 * enxerga todas as lojas pelo RLS.
 */
export async function lerLojaAtual(supabase: SupabaseClient) {
  const { data: id } = await supabase.rpc("current_store");
  const [{ data: loja }, { data: pessoas }] = await Promise.all([
    supabase.from("stores").select("timezone").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("user_id, user_code, name, role").eq("store_id", id).order("user_code"),
  ]);
  return {
    fuso: (loja?.timezone as string | undefined) ?? "America/Sao_Paulo",
    pessoas: (pessoas ?? []) as (Pessoa & { role: string })[],
  };
}

// Só o gestor enxerga estas (quem barra é o banco; aqui é só a lista do filtro).
const SO_DO_GESTOR = ["pessoas", "configuracao", "outras"];

export function categoriasDoNivel(nivel: string | undefined) {
  return Object.entries(ROTULO_CATEGORIA).filter(([chave]) => nivel === "manager" || !SO_DO_GESTOR.includes(chave));
}

/** Sem a rotina, a lista vazia não quer dizer que nada mudou. */
export function mensagemSemLinhas(rotina: boolean): string {
  return rotina
    ? "Nenhuma alteração neste período."
    : "Nada de atenção neste período. Marque “Incluir rotina” para ver o dia a dia.";
}

/** O que a tela e a planilha precisam para escrever o Detalhe do mesmo jeito. */
export function contextoDoRegistro(fuso: string, pessoas: Pessoa[]) {
  return { fuso, pessoas: Object.fromEntries(pessoas.map((p) => [p.user_id, formatUser(p.user_code, p.name)])) };
}

/** As colunas de uma linha do registro, com o mesmo texto na tela e na planilha. */
export function colunasDaLinha(l: LinhaRegistro, contexto: Required<ContextoDoDetalhe>) {
  return {
    "Data e hora": formatarDataHora(l.created_at, contexto.fuso),
    Usuário: l.user_label ?? "—",
    "O que foi feito": rotuloDaAcao(l.action),
    Detalhe: detalheDaAcao(l, contexto),
    Motivo: motivoDaAcao(l),
  };
}

export const COLUNAS_DO_CSV = ["Data e hora", "Usuário", "O que foi feito", "Detalhe", "Motivo"];

export function linhasDoCsv(linhas: LinhaRegistro[], contexto: Required<ContextoDoDetalhe>) {
  return linhas.map((l) => colunasDaLinha(l, contexto));
}

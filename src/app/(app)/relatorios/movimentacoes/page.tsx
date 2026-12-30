import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { Abas } from "@/components/ui/Abas";
import { ABAS_DOS_RELATORIOS } from "../abas";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { buscarFatia, formatarDataHora, lerFiltros, TIPOS, type LinhaRelatorio } from "./consulta";

export const metadata = { title: "Relatório de movimentações — Granelado" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const LIMITE_NA_TELA = 500;

export default function MovimentacoesPage(props: Props) {
  return (
    <Suspense fallback={<main data-assunto="relatorios" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Relatorio {...props} />
    </Suspense>
  );
}

async function Relatorio({ searchParams }: Props) {
  const params = await searchParams;
  const filtros = lerFiltros(params);
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "reports" });

  if (!pode) {
    return (
      <main data-assunto="relatorios" className="mx-auto max-w-6xl">
        <h1>Relatório de movimentações</h1>
        <p>{mensagemDeErro("sem_permissao")}</p>
      </main>
    );
  }

  const { data: pessoas } = await supabase.from("profiles").select("user_code, name").order("user_code");
  const { data: produtos } = await supabase.from("products").select("id, name, sku").order("name");
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";

  let linhas: LinhaRelatorio[] = [];
  let erro = "";
  let temMais = false;
  if (filtros) {
    const { data, error } = await buscarFatia(supabase, filtros, 0, LIMITE_NA_TELA); // uma a mais, para saber se há mais
    if (error) erro = mensagemDeErro(error.message);
    else {
      linhas = (data ?? []) as LinhaRelatorio[];
      temMais = linhas.length > LIMITE_NA_TELA;
      linhas = linhas.slice(0, LIMITE_NA_TELA);
    }
  }

  const consulta = new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) => (typeof v === "string" && v !== "" ? [[k, v]] : [])),
  ).toString();

  return (
    <main data-assunto="relatorios" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="relatorios" titulo="Relatório de movimentações" />
      <Abas rotulo="Relatórios" itens={ABAS_DOS_RELATORIOS} atual="/relatorios/movimentacoes" />
      <form method="get" className="painel campos">
        <label>
          De
          <input type="date" name="de" required defaultValue={filtros?.de} />
        </label>
        <label>
          Até
          <input type="date" name="ate" required defaultValue={filtros?.ate} />
        </label>
        <label>
          Usuário
          <select name="usuario" defaultValue={filtros?.usuario?.toString() ?? ""}>
            <option value="">Todos</option>
            {pessoas?.map((p) => (
              <option key={p.user_code} value={p.user_code}>
                {String(p.user_code).padStart(4, "0")} - {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Produto
          <select name="produto" defaultValue={filtros?.produto ?? ""}>
            <option value="">Todos</option>
            {produtos?.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
            ))}
          </select>
        </label>
        <label>
          Grupo (código da etiqueta)
          <input type="number" name="grupo" min={1} defaultValue={filtros?.grupo ?? ""} />
        </label>
        <label>
          Tipo de movimentação
          <select name="tipo" defaultValue={filtros?.tipo ?? ""}>
            <option value="">Todos</option>
            {Object.entries(TIPOS).map(([valor, nome]) => (
              <option key={valor} value={valor}>{nome}</option>
            ))}
          </select>
        </label>
        <button type="submit">Gerar relatório</button>
      </form>

      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
      {!filtros && <p>Escolha o período para gerar o relatório.</p>}
      {filtros && !erro && (
        <div className="painel">
          <p>
            {linhas.length === 0 ? "Nenhuma movimentação neste período." : `${temMais ? "Mostrando as primeiras " : ""}${linhas.length} linha(s).`}{" "}
            {linhas.length > 0 && <a href={`/relatorios/movimentacoes/csv?${consulta}`}>Baixar planilha</a>}
          </p>
          {temMais && <p role="status">Há mais linhas do que cabem na tela. A planilha traz todas.</p>}
          {linhas.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Pedido</th><th>Grupo</th><th>Código da loja</th><th>Produto</th>
                  <th>Data e hora</th><th>Motivo</th><th>Usuário</th><th>Quantidade</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l, i) => (
                  <tr key={i}>
                    <td>{l.order_number ?? ""}</td>
                    <td>{l.group_code}</td>
                    <td>{l.sku}</td>
                    <td>{l.product_name}</td>
                    <td>{formatarDataHora(l.moved_at, fuso)}</td>
                    <td>{l.reason ?? ""}</td>
                    <td>{l.user_label ?? ""}</td>
                    <td className={`text-right font-bold ${l.qty > 0 ? "text-marca" : "text-red-700"}`}>{l.qty > 0 ? `+${l.qty}` : l.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </main>
  );
}

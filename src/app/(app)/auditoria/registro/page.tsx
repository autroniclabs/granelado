import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { Icone } from "@/components/ui/Icone";
import { formatUser } from "@/lib/formatUser";
import { mensagemDeErro } from "@/lib/mensagens";
import { categoriaDaAcao, rotuloDaAcao, type LinhaRegistro } from "@/lib/registro";
import { createServerClient } from "@/lib/supabase/server";
import { Abas } from "@/components/ui/Abas";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { ABAS_DA_AUDITORIA } from "../abas";
import {
  buscarRegistro,
  categoriasDoNivel,
  colunasDaLinha,
  consultaDoRegistro,
  contextoDoRegistro,
  hojeNoFuso,
  lerFiltrosRegistro,
  lerLojaAtual,
  mensagemSemLinhas,
  POR_PAGINA,
} from "./consulta";
import { corDaCategoria } from "./coresDaCategoria";

export const metadata = { title: "Registro de alterações — Granelado" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function RegistroPage(props: Props) {
  return (
    <Suspense fallback={<main data-assunto="auditoria" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Registro {...props} />
    </Suspense>
  );
}

async function Registro({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "audit" });
  if (!pode) {
    return (
      <main data-assunto="auditoria" className="mx-auto max-w-6xl">
        <h1>Auditoria</h1>
        <p>{mensagemDeErro("sem_permissao")}</p>
      </main>
    );
  }

  const [{ fuso, pessoas }, { data: auth }] = await Promise.all([lerLojaAtual(supabase), supabase.auth.getUser()]);
  const nivel = pessoas.find((p) => p.user_id === auth.user?.id)?.role;
  const filtros = lerFiltrosRegistro(params, hojeNoFuso(fuso));
  const inicio = (filtros.pagina - 1) * POR_PAGINA;

  const [resumo, fatia] = await Promise.all([
    supabase.rpc("change_log_summary", { p_date: null }),
    buscarRegistro(supabase, filtros, inicio, inicio + POR_PAGINA), // uma a mais, para saber se há próxima
  ]);

  const hoje = (resumo.data ?? []) as { action: string; total: number }[];
  const todas = (fatia.data ?? []) as LinhaRegistro[];
  const linhas = todas.slice(0, POR_PAGINA);
  const temProxima = todas.length > POR_PAGINA;
  const contexto = contextoDoRegistro(fuso, pessoas);
  const endereco = (pagina: number) => `/auditoria/registro?${consultaDoRegistro(filtros, pagina)}`;

  return (
    <main data-assunto="auditoria" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="auditoria" titulo="Auditoria" />
      <Abas rotulo="Seções da auditoria" itens={ABAS_DA_AUDITORIA} atual="/auditoria/registro" />

      <section>
        <h2>Hoje</h2>
        {resumo.error ? (
          <Alert tom="erro">{mensagemDeErro(resumo.error.message)}</Alert>
        ) : hoje.length === 0 ? (
          <p>Nada de atenção hoje.</p>
        ) : (
          <ul className="!mb-4 grid !list-none grid-cols-2 gap-3 !pl-0 sm:grid-cols-3 lg:grid-cols-4">
            {hoje.map((r) => {
              const cor = corDaCategoria(categoriaDaAcao(r.action));
              return (
                <li key={r.action} className={`flex items-center gap-3 rounded-2xl border-l-4 p-4 ${cor.fundo}`}>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${cor.etiqueta}`}>
                    <Icone nome={cor.icone} className="size-6" />
                  </span>
                  <span>
                    <strong className="block text-3xl leading-none tabular-nums">{r.total}</strong>
                    <span className="text-sm">{rotuloDaAcao(r.action)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="painel">
        <h2>Histórico</h2>
        {/* A chave recria o formulário quando os filtros mudam, para os campos mostrarem o que está valendo. */}
        <form method="get" action="/auditoria/registro" key={consultaDoRegistro(filtros)} className="flex flex-wrap items-end gap-3">
          <label>
            De
            <input type="date" name="de" required defaultValue={filtros.de} className="block" />
          </label>
          <label>
            Até
            <input type="date" name="ate" required defaultValue={filtros.ate} className="block" />
          </label>
          <label>
            Usuário
            <select name="usuario" defaultValue={filtros.usuario?.toString() ?? ""} className="block">
              <option value="">Todos</option>
              {pessoas.map((p) => (
                <option key={p.user_code} value={p.user_code}>{formatUser(p.user_code, p.name)}</option>
              ))}
            </select>
          </label>
          <label>
            Categoria
            <select name="categoria" defaultValue={filtros.categoria ?? ""} className="block">
              <option value="">Todas</option>
              {categoriasDoNivel(nivel).map(([valor, nome]) => (
                <option key={valor} value={valor}>{nome}</option>
              ))}
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="rotina" value="1" defaultChecked={filtros.rotina} />
            Incluir rotina
          </label>
          <button type="submit">Filtrar</button>
        </form>

        {fatia.error ? (
          <Alert tom="erro">{mensagemDeErro(fatia.error.message)}</Alert>
        ) : linhas.length === 0 ? (
          <p>
            {mensagemSemLinhas(filtros.rotina)}{" "}
            {filtros.pagina > 1 && <a href={endereco(1)}>Voltar para a primeira página</a>}
          </p>
        ) : (
          <>
            <p><a href={`/auditoria/registro/csv?${consultaDoRegistro(filtros)}`}>Baixar planilha</a></p>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Data e hora</th><th>Usuário</th><th>O que foi feito</th><th>Detalhe</th><th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => {
                    const colunas = colunasDaLinha(l, contexto);
                    return (
                      <tr key={l.id}>
                        <td>{colunas["Data e hora"]}</td>
                        <td>{colunas["Usuário"]}</td>
                        <td>
                          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold ${corDaCategoria(l.category).etiqueta}`}>
                            <Icone nome={corDaCategoria(l.category).icone} className="size-4" />
                            {colunas["O que foi feito"]}
                          </span>
                        </td>
                        <td>{colunas["Detalhe"]}</td>
                        <td>{colunas["Motivo"]}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {(filtros.pagina > 1 || temProxima) && (
              <nav aria-label="Páginas do registro" className="flex items-center gap-4">
                {filtros.pagina > 1 && <a href={endereco(filtros.pagina - 1)}>Anterior</a>}
                <span>Página {filtros.pagina}</span>
                {temProxima && <a href={endereco(filtros.pagina + 1)}>Próxima</a>}
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  );
}

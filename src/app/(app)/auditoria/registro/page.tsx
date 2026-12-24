import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { formatUser } from "@/lib/formatUser";
import { mensagemDeErro } from "@/lib/mensagens";
import { detalheDaAcao, motivoDaAcao, ROTULO_CATEGORIA, rotuloDaAcao, type LinhaRegistro } from "@/lib/registro";
import { createServerClient } from "@/lib/supabase/server";
import { formatarDataHora } from "../../relatorios/movimentacoes/consulta";
import { AbasDaAuditoria } from "../Abas";
import { buscarRegistro, consultaDoRegistro, hojeNoFuso, lerFiltrosRegistro, POR_PAGINA } from "./consulta";

export const metadata = { title: "Registro de alterações — Granelado" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function RegistroPage(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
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
      <main className="mx-auto max-w-6xl">
        <h1>Auditoria</h1>
        <p>{mensagemDeErro("sem_permissao")}</p>
      </main>
    );
  }

  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";
  const filtros = lerFiltrosRegistro(params, hojeNoFuso(fuso));
  const inicio = (filtros.pagina - 1) * POR_PAGINA;

  const [{ data: pessoas }, resumo, fatia] = await Promise.all([
    supabase.from("profiles").select("user_id, user_code, name").order("user_code"),
    supabase.rpc("change_log_summary", { p_date: null }),
    buscarRegistro(supabase, filtros, inicio, inicio + POR_PAGINA), // uma a mais, para saber se há próxima
  ]);

  const hoje = (resumo.data ?? []) as { action: string; total: number }[];
  const todas = (fatia.data ?? []) as LinhaRegistro[];
  const linhas = todas.slice(0, POR_PAGINA);
  const temProxima = todas.length > POR_PAGINA;
  const contexto = {
    fuso,
    pessoas: Object.fromEntries((pessoas ?? []).map((p) => [p.user_id, formatUser(p.user_code, p.name)])),
  };
  const endereco = (pagina: number) => `/auditoria/registro?${consultaDoRegistro(filtros, pagina)}`;

  return (
    <main className="mx-auto max-w-6xl">
      <h1>Auditoria</h1>
      <AbasDaAuditoria atual="/auditoria/registro" />

      <section>
        <h2>Hoje</h2>
        {resumo.error ? (
          <Alert tom="erro">{mensagemDeErro(resumo.error.message)}</Alert>
        ) : hoje.length === 0 ? (
          <p>Nada de atenção hoje.</p>
        ) : (
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {hoje.map((r) => (
              <Card key={r.action}>
                <span className="block font-display text-3xl font-black text-chumbo-escuro">{r.total}</span>
                <span className="text-sm">{rotuloDaAcao(r.action)}</span>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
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
              {pessoas?.map((p) => (
                <option key={p.user_code} value={p.user_code}>{formatUser(p.user_code, p.name)}</option>
              ))}
            </select>
          </label>
          <label>
            Categoria
            <select name="categoria" defaultValue={filtros.categoria ?? ""} className="block">
              <option value="">Todas</option>
              {Object.entries(ROTULO_CATEGORIA).map(([valor, nome]) => (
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
            Nenhuma alteração neste período.{" "}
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
                  {linhas.map((l) => (
                    <tr key={l.id}>
                      <td>{formatarDataHora(l.created_at, fuso)}</td>
                      <td>{l.user_label ?? "—"}</td>
                      <td>{rotuloDaAcao(l.action)}</td>
                      <td>{detalheDaAcao(l, contexto)}</td>
                      <td>{motivoDaAcao(l)}</td>
                    </tr>
                  ))}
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

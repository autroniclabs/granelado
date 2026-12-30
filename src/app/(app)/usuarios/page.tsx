import NomearGestorBotao from "./NomearGestorBotao";
import { ExcluirGestorBotao } from "./AcoesDeGestor";
import { CorrigirNome } from "./CorrigirNome";
import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { Badge } from "@/components/ui/Badge";
import { createServerClient } from "@/lib/supabase/server";
import { formatUser } from "@/lib/formatUser";
import { alternarAtivo } from "./actions";
import NovoUsuarioForm from "./NovoUsuarioForm";
import { EscalaDaPessoa, LiberarForaDaEscala } from "./EscalaDoUsuario";
import { PausarAcesso } from "./PausarAcesso";
import { descreverHorario } from "@/lib/diasDaSemana";

export const metadata = { title: "Usuários — Granelado" };

const NIVEIS: Record<string, string> = {
  manager: "Gestor",
  supervisor: "Supervisor",
  seller: "Vendedor",
  cashier: "Caixa",
};

export default function UsuariosPage() {
  return (
    <Suspense fallback={<main data-assunto="usuarios" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <ListaDeUsuarios />
    </Suspense>
  );
}

async function ListaDeUsuarios() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_users" });
  const { data: podeAcesso } = await supabase.rpc("has_permission", { p_key: "manage_access" });
  const { data: podeEscala } = await supabase.rpc("has_permission", { p_key: "store_settings" });
  // Escala e liberação vigente de cada pessoa (só quem gerencia acesso ou escala enxerga).
  const { data: escalas } = podeAcesso || podeEscala ? await supabase.rpc("list_schedules") : { data: null };
  const escalaDe = new Map<string, { dias: number[] | null; starts_at: string | null; ends_at: string | null; override_until: string | null; pausado: string | null; motivo: string | null }>(
    (escalas ?? []).map((e: { user_id: string; days: number[] | null; starts_at: string | null; ends_at: string | null; override_until: string | null; paused_at: string | null; pause_reason: string | null }) => [
      e.user_id,
      { dias: e.days, starts_at: e.starts_at, ends_at: e.ends_at, override_until: e.override_until, pausado: e.paused_at, motivo: e.pause_reason },
    ]),
  );
  // A segurança por loja é do banco (RLS): esta lista só traz as pessoas da loja de quem está logado.
  const { data: pessoas } = await supabase
    .from("profiles")
    .select("user_id, user_code, name, role, active, nominated_by")
    .order("user_code");

  const { data: auth } = await supabase.auth.getUser();
  const eu = pessoas?.find((p) => p.user_id === auth.user?.id);
  const souGestor = eu?.role === "manager" && eu.active;
  const souPrincipal = souGestor && eu?.nominated_by === null;

  if (!pessoas || pessoas.length === 0) {
    return (
      <main data-assunto="usuarios" className="mx-auto max-w-6xl">
        <h1>Usuários</h1>
        <p>Esta conta ainda não está ligada a nenhuma loja.</p>
      </main>
    );
  }

  return (
    <main data-assunto="usuarios" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="usuarios" titulo="Usuários" sub="Quem entra na sua loja e o que pode fazer." />
      <div className="painel">
      <table>
        <thead>
          <tr>
            <th>Usuário</th>
            <th>Nível</th>
            <th>Situação</th>
            {(podeAcesso || podeEscala) && <th>Escala</th>}
            {pode && <th></th>}
          </tr>
        </thead>
        <tbody>
          {pessoas.map((p) => (
            <tr key={p.user_id}>
              <td>{formatUser(p.user_code, p.name)}</td>
              <td><Badge tom={p.role === "manager" ? "destaque" : p.role === "supervisor" ? "info" : "espera"}>{p.role === "manager" && p.nominated_by === null ? "Gestor principal" : NIVEIS[p.role] ?? p.role}</Badge></td>
              <td><Badge tom={p.active ? "ok" : "cancelado"}>{p.active ? "Ativo" : "Inativo"}</Badge></td>
              {(podeAcesso || podeEscala) && (
                <td>
                  {p.role === "manager" ? (
                    "Sem escala"
                  ) : !p.active ? (
                    "—"
                  ) : (
                    <>
                      {descreverHorario(escalaDe.get(p.user_id)?.dias ?? null, escalaDe.get(p.user_id)?.starts_at ?? null, escalaDe.get(p.user_id)?.ends_at ?? null)}
                      {escalaDe.get(p.user_id)?.override_until && (
                        <div>Liberado até {new Date(escalaDe.get(p.user_id)!.override_until!).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}</div>
                      )}
                      {podeEscala && (
                        <EscalaDaPessoa
                          usuario={p.user_id}
                          nome={p.name}
                          atual={
                            escalaDe.get(p.user_id)?.dias
                              ? {
                                  dias: escalaDe.get(p.user_id)!.dias!,
                                  inicio: escalaDe.get(p.user_id)!.starts_at!.slice(0, 5),
                                  fim: escalaDe.get(p.user_id)!.ends_at!.slice(0, 5),
                                }
                              : null
                          }
                        />
                      )}
                      {escalaDe.get(p.user_id)?.pausado && (
                        <div><Badge tom="erro">Pausado</Badge> {escalaDe.get(p.user_id)?.motivo}</div>
                      )}
                      {podeAcesso && p.user_id !== eu?.user_id && (eu?.role === "manager" || p.role === "seller" || p.role === "cashier") && (
                        <>
                          <LiberarForaDaEscala usuario={p.user_id} nome={p.name} />
                          <PausarAcesso usuario={p.user_id} nome={p.name} pausado={!!escalaDe.get(p.user_id)?.pausado} />
                        </>
                      )}
                    </>
                  )}
                </td>
              )}
              {pode && (
                <td>
                  {souGestor && <CorrigirNome usuario={p.user_id} nome={p.name} />}
                  {p.role !== "manager" && souGestor && p.active && <NomearGestorBotao usuario={p.user_id} nome={p.name} />}
                  {p.role === "manager" && p.active && p.user_id !== eu?.user_id && p.nominated_by !== null &&
                    (souPrincipal || p.nominated_by === eu?.user_id) && <ExcluirGestorBotao usuario={p.user_id} nome={p.name} />}
                  {p.role !== "manager" && (
                    <form action={alternarAtivo}>
                      <input type="hidden" name="usuario" value={p.user_id} />
                      <input type="hidden" name="ativar" value={p.active ? "0" : "1"} />
                      <button type="submit">{p.active ? "Inativar" : "Reativar"}</button>
                    </form>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {pode && <NovoUsuarioForm />}
    </main>
  );
}

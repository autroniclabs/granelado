import NomearGestorBotao from "./NomearGestorBotao";
import { ExcluirGestorBotao, PedirMinhaExclusao } from "./AcoesDeGestor";
import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { formatUser } from "@/lib/formatUser";
import { alternarAtivo } from "./actions";
import NovoUsuarioForm from "./NovoUsuarioForm";

export const metadata = { title: "Usuários — Granelado" };

const NIVEIS: Record<string, string> = {
  manager: "Gestor",
  supervisor: "Supervisor",
  seller: "Vendedor",
  cashier: "Caixa",
};

export default function UsuariosPage() {
  return (
    <Suspense fallback={<main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <ListaDeUsuarios />
    </Suspense>
  );
}

async function ListaDeUsuarios() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_users" });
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
      <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <h1>Usuários</h1>
        <p>Esta conta ainda não está ligada a nenhuma loja.</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Usuários</h1>
      <table>
        <thead>
          <tr>
            <th>Usuário</th>
            <th>Nível</th>
            <th>Situação</th>
            {pode && <th></th>}
          </tr>
        </thead>
        <tbody>
          {pessoas.map((p) => (
            <tr key={p.user_id}>
              <td>{formatUser(p.user_code, p.name)}</td>
              <td>{p.role === "manager" && p.nominated_by === null ? "Gestor principal" : NIVEIS[p.role] ?? p.role}</td>
              <td>{p.active ? "Ativo" : "Inativo"}</td>
              {pode && (
                <td>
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
      {pode && <NovoUsuarioForm />}
      {souGestor && (
        <PedirMinhaExclusao
          principal={souPrincipal}
          candidatos={pessoas.filter((p) => p.active && p.user_id !== eu?.user_id).map((p) => ({ user_id: p.user_id, label: formatUser(p.user_code, p.name) }))}
        />
      )}
    </main>
  );
}

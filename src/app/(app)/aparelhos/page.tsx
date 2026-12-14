import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { formatUser } from "@/lib/formatUser";
import { DecidirAparelho, RevogarAparelho } from "./FilaDeAparelhos";
import { marcarAvisosVistos } from "./actions";

export const metadata = { title: "Aparelhos — Granelado" };

const NIVEIS: Record<string, string> = { manager: "Gestor", supervisor: "Supervisor", seller: "Vendedor", cashier: "Caixa" };
const SITUACAO: Record<string, string> = { approved: "Aprovado", pending: "Aguardando", refused: "Recusado", revoked: "Revogado" };
const AVISOS: Record<string, string> = {
  aparelho_novo: "entrou de um aparelho novo e aguarda aprovação",
  sessao_derrubada: "abriu a conta em outro aparelho e derrubou a sessão anterior",
};

export default function AparelhosPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Aparelhos />
    </Suspense>
  );
}

async function Aparelhos() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_access" });
  if (!pode) {
    return (
      <main className="mx-auto max-w-6xl">
        <h1>Aparelhos</h1>
        <p>Só o gestor e o supervisor cuidam dos aparelhos da loja.</p>
      </main>
    );
  }

  const { data: auth } = await supabase.auth.getUser();
  const [{ data: fila }, { data: avisos }, { data: pessoas }, { data: loja }] = await Promise.all([
    supabase.rpc("list_pending_devices"),
    supabase.rpc("list_access_alerts"),
    supabase.from("profiles").select("user_id, user_code, name, role, active").order("user_code"),
    supabase.from("stores").select("timezone").single(),
  ]);
  const fuso = loja?.timezone ?? "America/Sao_Paulo";
  const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: fuso });

  // O supervisor só enxerga vendedor e caixa; o gestor enxerga todos (a regra é do banco, aqui só evitamos pedir o que seria recusado).
  const euRole = pessoas?.find((p) => p.user_id === auth.user?.id)?.role;
  const visiveis = (pessoas ?? []).filter((p) => p.active && (euRole === "manager" || p.role === "seller" || p.role === "cashier"));
  const aparelhos = await Promise.all(
    visiveis.map(async (p) => {
      const { data: lista } = await supabase.rpc("list_user_devices", { p_user: p.user_id });
      return { pessoa: p, lista: (lista ?? []) as { device_id: string; label: string | null; status: string; created_at: string }[] };
    }),
  );
  const novos = (avisos ?? []).filter((a: { seen_at: string | null }) => !a.seen_at).length;

  return (
    <main className="mx-auto max-w-6xl">
      <h1>Aparelhos</h1>
      <p>Cada pessoa usa até 2 aparelhos aprovados, um de cada vez. O primeiro aparelho é aprovado sozinho; os seguintes esperam a sua decisão.</p>

      <h2>Esperando aprovação</h2>
      {!fila || fila.length === 0 ? (
        <p>Nenhum aparelho esperando.</p>
      ) : (
        <table>
          <thead><tr><th>Pessoa</th><th>Aparelho</th><th>Pedido em</th><th></th></tr></thead>
          <tbody>
            {fila.map((d: { device_id: string; user_code: number; user_name: string; role: string; label: string | null; requested_at: string }) => (
              <tr key={d.device_id}>
                <td>{formatUser(d.user_code, d.user_name)} ({NIVEIS[d.role] ?? d.role})</td>
                <td>{d.label || "Aparelho sem nome"}</td>
                <td>{data.format(new Date(d.requested_at))}</td>
                <td><DecidirAparelho aparelho={d.device_id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Avisos {novos > 0 && <small>({novos} {novos === 1 ? "novo" : "novos"})</small>}</h2>
      {!avisos || avisos.length === 0 ? (
        <p>Nenhum aviso nos últimos 30 dias.</p>
      ) : (
        <>
          <ul>
            {avisos.map((a: { alert_id: string; kind: string; user_name: string | null; user_code: number | null; created_at: string; seen_at: string | null }) => (
              <li key={a.alert_id} style={{ fontWeight: a.seen_at ? "normal" : "bold" }}>
                {data.format(new Date(a.created_at))} — {a.user_name ? formatUser(a.user_code ?? 0, a.user_name) : "Alguém"} {AVISOS[a.kind] ?? a.kind}.
              </li>
            ))}
          </ul>
          {novos > 0 && (
            <form action={marcarAvisosVistos}>
              <button type="submit">Marcar como vistos</button>
            </form>
          )}
        </>
      )}

      <h2>Aparelhos por pessoa</h2>
      {aparelhos.every((a) => a.lista.length === 0) ? (
        <p>Ninguém registrou aparelho ainda.</p>
      ) : (
        aparelhos.filter((a) => a.lista.length > 0).map(({ pessoa, lista }) => (
          <section key={pessoa.user_id}>
            <h3>{formatUser(pessoa.user_code, pessoa.name)}</h3>
            <ul>
              {lista.map((d) => (
                <li key={d.device_id}>
                  {d.label || "Aparelho sem nome"} — {SITUACAO[d.status] ?? d.status} ({data.format(new Date(d.created_at))})
                  {d.status === "pending" && pessoa.user_id === auth.user?.id && (
                    <> — <a href="/aparelho/confirmar">Confirmar com o código do e-mail</a> (abra este link no próprio aparelho que está aguardando)</>
                  )}
                  {d.status === "pending" && pessoa.role === "manager" && pessoa.user_id !== auth.user?.id && (
                    <> — o gestor confirma no próprio aparelho, com o código do e-mail</>
                  )}
                  {d.status === "approved" && pessoa.user_id !== auth.user?.id && pessoa.role !== "manager" && <RevogarAparelho aparelho={d.device_id} />}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}

import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { ExcluirGestor, TrocarCnpj } from "../../DonoForms";

export const metadata = { title: "Loja — Painel do dono" };

type Props = { params: Promise<{ id: string }> };
type Pessoa = { user_id: string; user_code: number; name: string; role: string; active: boolean; online: boolean; principal: boolean };
const NIVEIS: Record<string, string> = { manager: "Gestor", supervisor: "Supervisor", seller: "Vendedor", cashier: "Caixa" };

export default function LojaPage(props: Props) {
  return (
    <Suspense fallback={<main style={{ margin: "2rem auto", maxWidth: 900, padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Loja {...props} />
    </Suspense>
  );
}

async function Loja({ params }: Props) {
  const { id } = await params;
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("owner_store_detail", { p_store: id });
  if (error) {
    return (
      <main style={{ margin: "2rem auto", maxWidth: 720, padding: "0 1rem" }}>
        <p>{mensagemDeErro(error.message)}</p>
        <p><a href="/dono">Voltar</a></p>
      </main>
    );
  }
  const pessoas = (data.users ?? []) as Pessoa[];
  const registros = (data.recent_log ?? []) as { created_at: string; action: string }[];
  return (
    <main style={{ margin: "2rem auto", maxWidth: 900, padding: "0 1rem" }}>
      <p><a href="/dono">Voltar ao painel</a></p>
      <h1>Loja</h1>
      <p>Verde: usou o sistema nos últimos 5 minutos. Cinza: não está online.</p>

      <h2>Pessoas</h2>
      <table>
        <thead><tr><th></th><th>Código</th><th>Nome</th><th>Nível</th><th>Situação</th></tr></thead>
        <tbody>
          {pessoas.map((p) => (
            <tr key={p.user_id}>
              <td>
                <span role="img" aria-label={p.online ? "online" : "offline"} title={p.online ? "online" : "offline"}
                  style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: p.online ? "#2e9e4f" : "#b5b5b5" }} />
              </td>
              <td>{String(p.user_code).padStart(4, "0")}</td><td>{p.name}</td><td>{p.principal ? "Gestor principal" : NIVEIS[p.role] ?? p.role}</td><td>{p.active ? "Ativa" : "Inativa"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Alterar CNPJ</h2>
      <TrocarCnpj loja={id} />
      <h2>Excluir um gestor</h2>
      <p>O gestor principal só é excluído se você indicar quem assume. Quem é excluído fica inativo; o histórico permanece.</p>
      <ExcluirGestor
        loja={id}
        gestores={pessoas.filter((p) => p.active && p.role === "manager")}
        candidatos={pessoas.filter((p) => p.active)}
      />

      <h2>Últimos registros</h2>
      <ul>
        {registros.map((r, n) => <li key={n}>{new Date(r.created_at).toLocaleString("pt-BR")} — {r.action}</li>)}
      </ul>
    </main>
  );
}

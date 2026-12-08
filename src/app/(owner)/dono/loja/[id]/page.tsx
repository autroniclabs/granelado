import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { TrocarCnpj, TrocarGestor } from "../../DonoForms";

export const metadata = { title: "Loja — Painel do dono" };

type Props = { params: Promise<{ id: string }> };
type Pessoa = { user_id: string; user_code: number; name: string; role: string; active: boolean };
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
  // Abrir o detalhe é um acesso de suporte: o banco registra no log da loja.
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
      <p>Este acesso de suporte ficou registrado no log da loja.</p>

      <h2>Pessoas</h2>
      <table>
        <thead><tr><th>Código</th><th>Nome</th><th>Nível</th><th>Situação</th></tr></thead>
        <tbody>
          {pessoas.map((p) => (
            <tr key={p.user_id}>
              <td>{String(p.user_code).padStart(4, "0")}</td><td>{p.name}</td><td>{NIVEIS[p.role] ?? p.role}</td><td>{p.active ? "Ativa" : "Inativa"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Alterar CNPJ</h2>
      <TrocarCnpj loja={id} />
      <h2>Trocar o gestor</h2>
      <TrocarGestor loja={id} pessoas={pessoas.filter((p) => p.active && p.role !== "manager")} />

      <h2>Últimos registros</h2>
      <ul>
        {registros.map((r, n) => <li key={n}>{new Date(r.created_at).toLocaleString("pt-BR")} — {r.action}</li>)}
      </ul>
    </main>
  );
}

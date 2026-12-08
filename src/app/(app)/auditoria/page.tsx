import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { AbrirAuditoria, VerificarConsistencia } from "./FormsAuditoria";

export const metadata = { title: "Auditoria — Granelado" };

export default function AuditoriaPage() {
  return (
    <Suspense fallback={<main style={{ margin: "2rem auto", maxWidth: 900, padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Auditorias />
    </Suspense>
  );
}

async function Auditorias() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "audit" });
  if (!pode) {
    return (
      <main style={{ margin: "2rem auto", maxWidth: 720, padding: "0 1rem" }}>
        <h1>Auditoria</h1>
        <p>{mensagemDeErro("sem_permissao")}</p>
      </main>
    );
  }
  const { data: produtos } = await supabase.from("products").select("id, name").eq("active", true).order("name");
  const { data: auditorias } = await supabase.rpc("list_audits");
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";
  const formato = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: fuso });

  return (
    <main style={{ margin: "2rem auto", maxWidth: 900, padding: "0 1rem" }}>
      <h1>Auditoria</h1>
      <p>A auditoria só confere e mostra as diferenças. Ela nunca muda o saldo: as correções ficam por sua conta, no Estoque.</p>

      <section>
        <h2>Nova auditoria</h2>
        <AbrirAuditoria produtos={produtos ?? []} />
      </section>

      <section>
        <h2>Verificação de consistência</h2>
        <p>Confere se o saldo de cada grupo é igual à soma dos seus movimentos. Só lê; não corrige nada.</p>
        <VerificarConsistencia />
      </section>

      <section>
        <h2>Auditorias anteriores</h2>
        {!auditorias || auditorias.length === 0 ? (
          <p>Nenhuma auditoria ainda.</p>
        ) : (
          <table>
            <thead><tr><th>Aberta em</th><th>Escopo</th><th>Aberta por</th><th>Grupos lidos</th><th>Situação</th><th></th></tr></thead>
            <tbody>
              {auditorias.map((a: { id: string; product_name: string | null; opened_at: string; closed_at: string | null; opened_by_label: string | null; read_count: number }) => (
                <tr key={a.id}>
                  <td>{formato.format(new Date(a.opened_at))}</td>
                  <td>{a.product_name ?? "Todos os produtos"}</td>
                  <td>{a.opened_by_label ?? ""}</td>
                  <td>{a.read_count}</td>
                  <td>{a.closed_at ? `Encerrada em ${formato.format(new Date(a.closed_at))}` : "Em andamento"}</td>
                  <td><a href={`/auditoria/${a.id}`}>{a.closed_at ? "Ver relatório" : "Continuar"}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

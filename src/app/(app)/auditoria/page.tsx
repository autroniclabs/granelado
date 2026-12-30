import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { Abas } from "@/components/ui/Abas";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { Badge } from "@/components/ui/Badge";
import { ABAS_DA_AUDITORIA } from "./abas";
import { AbrirAuditoria, VerificarConsistencia } from "./FormsAuditoria";

export const metadata = { title: "Auditoria — Granelado" };

export default function AuditoriaPage() {
  return (
    <Suspense fallback={<main data-assunto="auditoria" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Auditorias />
    </Suspense>
  );
}

async function Auditorias() {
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
  const { data: produtos } = await supabase.from("products").select("id, name").eq("active", true).order("name");
  const { data: auditorias } = await supabase.rpc("list_audits");
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";
  const formato = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: fuso });

  return (
    <main data-assunto="auditoria" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="auditoria" titulo="Auditoria" sub="Só confere e mostra as diferenças. Nunca muda o saldo: as correções ficam por sua conta, no Estoque." />
      <Abas rotulo="Seções da auditoria" itens={ABAS_DA_AUDITORIA} atual="/auditoria" />
      <div className="grid gap-x-4 md:grid-cols-2">

      <section className="painel">
        <h2>Nova auditoria</h2>
        <AbrirAuditoria produtos={produtos ?? []} />
      </section>

      <section className="painel">
        <h2>Verificação de consistência</h2>
        <p>Confere se o saldo de cada grupo é igual à soma dos seus movimentos. Só lê; não corrige nada.</p>
        <VerificarConsistencia />
      </section>

      </div>

      <section className="painel">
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
                  <td><Badge tom={a.closed_at ? "ok" : "espera"}>{a.closed_at ? `Encerrada em ${formato.format(new Date(a.closed_at))}` : "Em andamento"}</Badge></td>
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

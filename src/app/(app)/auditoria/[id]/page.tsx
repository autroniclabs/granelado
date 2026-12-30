import Link from "next/link";
import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { Badge } from "@/components/ui/Badge";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import Contagem from "./Contagem";

export const metadata = { title: "Auditoria — Granelado" };

type Props = { params: Promise<{ id: string }> };
type Linha = {
  group_code: number; sku: string; product_name: string; system_balance: number;
  counted: number | null; difference: number | null; status: string; moved_since_read: boolean;
};

export default function AuditoriaDetalhe(props: Props) {
  return (
    <Suspense fallback={<main data-assunto="auditoria" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Detalhe {...props} />
    </Suspense>
  );
}

const sinal = (n: number) => (n > 0 ? `+${n}` : String(n));

async function Detalhe({ params }: Props) {
  const { id } = await params;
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
  const { data: todas } = await supabase.rpc("list_audits");
  const auditoria = (todas ?? []).find((a: { id: string }) => a.id === id) as
    | { id: string; product_name: string | null; opened_at: string; closed_at: string | null; opened_by_label: string | null }
    | undefined;
  const { data: linhasBrutas, error } = await supabase.rpc("audit_report", { p_audit: id });
  if (!auditoria || error) {
    return (
      <main data-assunto="auditoria" className="mx-auto max-w-6xl">
        <h1>Auditoria</h1>
        <p>{mensagemDeErro("auditoria_nao_encontrada")}</p>
        <p><Link href="/auditoria">Voltar</Link></p>
      </main>
    );
  }
  const linhas: Linha[] = (linhasBrutas ?? []).map((l: Linha) => ({
    ...l,
    system_balance: Number(l.system_balance),
    counted: l.counted === null ? null : Number(l.counted),
    difference: l.difference === null ? null : Number(l.difference),
  }));
  const conferidos = linhas.filter((l) => l.status === "conferido");
  const naoConferidos = linhas.filter((l) => l.status === "nao_conferido");
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const formato = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: loja?.timezone ?? "America/Sao_Paulo" });
  const encerrada = auditoria.closed_at !== null;

  return (
    <main data-assunto="auditoria" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="auditoria" titulo={<>Auditoria de {auditoria.product_name ?? "todos os produtos"}</>} />
      <p>
        Aberta em {formato.format(new Date(auditoria.opened_at))} por {auditoria.opened_by_label ?? "—"}.{" "}
        <Badge tom={encerrada ? "ok" : "espera"}>{encerrada ? `Encerrada em ${formato.format(new Date(auditoria.closed_at!))}` : "Em andamento"}</Badge>{" "}
        <Link href="/auditoria">Voltar</Link>
      </p>
      <p>Esta auditoria nunca muda o saldo. As diferenças são tratadas por você, no Estoque.</p>

      {!encerrada && <Contagem auditoria={id} />}

      <section className="painel">
      <h2>Conferidos ({conferidos.length})</h2>
      {conferidos.length === 0 ? <p>Nenhum grupo conferido ainda.</p> : (
        <table>
          <thead><tr><th>Etiqueta</th><th>Código da loja</th><th>Produto</th><th>Saldo do sistema</th><th>Encontrado</th><th>Diferença</th><th></th></tr></thead>
          <tbody>
            {conferidos.map((l) => (
              <tr key={l.group_code}>
                <td>{l.group_code}</td><td>{l.sku}</td><td>{l.product_name}</td>
                <td>{l.system_balance}</td><td>{l.counted}</td><td><Badge tom={l.difference ? "erro" : "ok"}>{sinal(l.difference ?? 0)}</Badge></td>
                <td>{l.moved_since_read ? "Houve movimentação depois da leitura" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      </section>
      <section className="painel">
      <h2>Não conferidos ({naoConferidos.length})</h2>
      {naoConferidos.length === 0 ? <p>Todos os grupos ativos foram conferidos.</p> : (
        <table>
          <thead><tr><th>Etiqueta</th><th>Código da loja</th><th>Produto</th><th>Saldo do sistema</th></tr></thead>
          <tbody>
            {naoConferidos.map((l) => (
              <tr key={l.group_code}><td>{l.group_code}</td><td>{l.sku}</td><td>{l.product_name}</td><td>{l.system_balance}</td></tr>
            ))}
          </tbody>
        </table>
      )}

      </section>
      <p><a href={`/auditoria/${id}/csv`}>Baixar planilha</a></p>
    </main>
  );
}

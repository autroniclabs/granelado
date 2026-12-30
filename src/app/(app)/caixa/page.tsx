import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { createServerClient } from "@/lib/supabase/server";
import { formatUser } from "@/lib/formatUser";
import AcoesDoPedido from "./AcoesDoPedido";
import { Badge, type TomBadge } from "@/components/ui/Badge";

const TOM_SITUACAO: Record<string, TomBadge> = { awaiting_payment: "espera", released: "ok", cancelled: "cancelado" };

export const metadata = { title: "Caixa — Granelado" };

const SITUACAO: Record<string, string> = {
  awaiting_payment: "Aguardando pagamento",
  released: "Liberado",
  cancelled: "Cancelado",
};

type Linha = {
  id: string;
  number: number;
  order_date: string;
  product_name: string;
  sale_unit: string;
  seller_code: number | null;
  seller_name: string | null;
  qty: string | number;
  note: string | null;
  status: string;
  cancel_reason: string | null;
};

export default function CaixaPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Pedidos />
    </Suspense>
  );
}

// O que ainda precisa de ação vira um cartão: número grande, quantidade e o botão Finalizar.
function Aguardando({ linhas, podeResolver, mostrarData }: { linhas: Linha[]; podeResolver: boolean; mostrarData: boolean }) {
  return (
    <ul className="grid !list-none items-start gap-3 !pl-0 sm:grid-cols-2 lg:grid-cols-3">
      {linhas.map((p) => (
        <li key={p.id} className="painel !mb-0">
          <div className="flex items-start justify-between gap-2">
            <strong className="font-display text-5xl font-black leading-none">{p.number}</strong>
            <Badge tom="espera">{mostrarData ? p.order_date.split("-").reverse().join("/") : SITUACAO[p.status]}</Badge>
          </div>
          <p className="!mb-0 mt-2 font-bold">{p.product_name}</p>
          <p className="!mb-0 font-display text-2xl font-black text-marca">{p.qty} {p.sale_unit}</p>
          <p className="text-sm text-tinta/70">{p.seller_name ? formatUser(p.seller_code ?? 0, p.seller_name) : "—"}</p>
          {p.note && <p className="rounded-lg bg-fundo px-3 py-2 text-sm">{p.note}</p>}
          <AcoesDoPedido pedido={p.id} situacao={p.status} podeResolver={podeResolver} />
        </li>
      ))}
    </ul>
  );
}

function Resolvidos({ linhas, podeResolver }: { linhas: Linha[]; podeResolver: boolean }) {
  return (
    <table>
      <thead>
        <tr><th>Nº</th><th>Produto</th><th>Quantidade</th><th>Vendedor</th><th>Observação</th><th>Situação</th><th></th></tr>
      </thead>
      <tbody>
        {linhas.map((p) => (
          <tr key={p.id}>
            <td><strong className="font-display text-2xl font-black">{p.number}</strong></td>
            <td>{p.product_name}</td>
            <td>{p.qty} {p.sale_unit}</td>
            <td>{p.seller_name ? formatUser(p.seller_code ?? 0, p.seller_name) : "—"}</td>
            <td>{p.note ?? ""}</td>
            <td><Badge tom={TOM_SITUACAO[p.status] ?? "cancelado"}>{SITUACAO[p.status] ?? p.status}</Badge>{p.cancel_reason ? ` (${p.cancel_reason})` : ""}</td>
            <td><AcoesDoPedido pedido={p.id} situacao={p.status} podeResolver={podeResolver} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

async function Pedidos() {
  const supabase = await createServerClient();
  const { data: podeResolver } = await supabase.rpc("has_permission", { p_key: "cancel_refund_order" });
  const { data: hoje } = await supabase.rpc("orders_overview", { p_date: null });
  const { data: pendentes } = podeResolver
    ? await supabase.rpc("orders_overview", { p_date: null, p_pending: true })
    : { data: [] };
  const dia = (hoje ?? []) as Linha[];
  const antigos = (pendentes ?? []) as Linha[];
  const aguardando = dia.filter((p) => p.status === "awaiting_payment");
  const resolvidos = dia.filter((p) => p.status !== "awaiting_payment");

  return (
    <main data-assunto="caixa" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="caixa" titulo="Caixa" />
      {antigos.length > 0 && (
        <section className="mb-6">
          <h2>Pendentes de dias anteriores</h2>
          <Aguardando linhas={antigos} podeResolver={!!podeResolver} mostrarData />
        </section>
      )}
      <section className="mb-6">
        <h2>Aguardando pagamento ({aguardando.length})</h2>
        {aguardando.length === 0 ? <p>Nenhum pedido aguardando.</p> : <Aguardando linhas={aguardando} podeResolver={!!podeResolver} mostrarData={false} />}
      </section>
      <section className="painel">
        <h2>Já resolvidos hoje</h2>
        {resolvidos.length === 0 ? <p>Nenhum ainda.</p> : <Resolvidos linhas={resolvidos} podeResolver={!!podeResolver} />}
      </section>
    </main>
  );
}

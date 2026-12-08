import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { formatUser } from "@/lib/formatUser";
import AcoesDoPedido from "./AcoesDoPedido";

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
    <Suspense fallback={<main style={{ margin: "2rem auto", maxWidth: 960, padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Pedidos />
    </Suspense>
  );
}

function Tabela({ linhas, podeResolver, mostrarData }: { linhas: Linha[]; podeResolver: boolean; mostrarData: boolean }) {
  return (
    <table>
      <thead>
        <tr>
          {mostrarData && <th>Data</th>}
          <th>Nº</th>
          <th>Produto</th>
          <th>Quantidade</th>
          <th>Vendedor</th>
          <th>Observação</th>
          <th>Situação</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((p) => (
          <tr key={p.id}>
            {mostrarData && <td>{p.order_date}</td>}
            <td><strong>{p.number}</strong></td>
            <td>{p.product_name}</td>
            <td>{p.qty} {p.sale_unit}</td>
            <td>{p.seller_name ? formatUser(p.seller_code ?? 0, p.seller_name) : "—"}</td>
            <td>{p.note ?? ""}</td>
            <td>{SITUACAO[p.status] ?? p.status}{p.cancel_reason ? ` (${p.cancel_reason})` : ""}</td>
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

  return (
    <main style={{ margin: "2rem auto", maxWidth: 960, padding: "0 1rem" }}>
      <h1>Caixa</h1>
      {antigos.length > 0 && (
        <section>
          <h2>Pendentes de dias anteriores</h2>
          <Tabela linhas={antigos} podeResolver={!!podeResolver} mostrarData />
        </section>
      )}
      <section>
        <h2>Pedidos de hoje</h2>
        {dia.length === 0 ? <p>Nenhum pedido hoje.</p> : <Tabela linhas={dia} podeResolver={!!podeResolver} mostrarData={false} />}
      </section>
    </main>
  );
}

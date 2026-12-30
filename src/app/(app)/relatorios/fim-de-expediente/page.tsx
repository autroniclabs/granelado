import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { Abas } from "@/components/ui/Abas";
import { ABAS_DOS_RELATORIOS } from "../abas";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";

export const metadata = { title: "Fim de expediente — Granelado" };

type Props = { searchParams: Promise<{ data?: string }> };

type Pendente = {
  number: number; order_date: string; product_name: string; sale_unit: string;
  qty: number | null; seller_label: string | null; note: string | null;
};
type Entrada = {
  group_code: number; sku: string; product_name: string; sale_unit: string;
  moved_at: string; qty: number; reason: string | null; user_label: string | null;
};
type Excecao = {
  kind: "aviso_grupo_aberto_ignorado" | "etiqueta_invalida"; moved_at: string;
  user_label: string | null; detail: string | null; order_number: string | null;
};
type Relatorio = { pending_orders: Pendente[]; inclusions: Entrada[]; exceptions: Excecao[] };

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const hora = (iso: string, fuso: string) => new Date(iso).toLocaleTimeString("pt-BR", { timeZone: fuso });

export default function FimDeExpedientePage(props: Props) {
  return (
    <Suspense fallback={<main data-assunto="relatorios" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Conteudo {...props} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Props) {
  const { data: dia } = await searchParams;
  const data = dia && DATA.test(dia) ? dia : null; // sem data: hoje, no fuso da loja
  const supabase = await createServerClient();
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";
  const { data: rel, error } = await supabase.rpc("end_of_day_report", { p_date: data });

  if (error) {
    return (
      <main data-assunto="relatorios" className="mx-auto max-w-6xl">
        <h1>Fim de expediente</h1>
        <p role="alert">{mensagemDeErro(error.message)}</p>
      </main>
    );
  }
  const r = rel as Relatorio;

  return (
    <main data-assunto="relatorios" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="relatorios" titulo="Fim de expediente" />
      <Abas rotulo="Relatórios" itens={ABAS_DOS_RELATORIOS} atual="/relatorios/fim-de-expediente" />
      <form method="get" className="painel campos">
        <label>
          Dia
          <input type="date" name="data" defaultValue={data ?? ""} />
        </label>
        <button type="submit">Ver</button>
      </form>
      <p>
        Pode ser gerado a qualquer momento. Recomendamos conferir e resolver as pendências no mesmo dia
        (o sistema não obriga o fechamento).
      </p>

      <section className="painel">
        <h2>Pedidos não liberados ({r.pending_orders.length})</h2>
        {r.pending_orders.length === 0 ? <p>Nenhum.</p> : (
          <table>
            <thead><tr><th>Nº</th><th>Produto</th><th>Quantidade</th><th>Vendedor</th><th>Observação</th></tr></thead>
            <tbody>
              {r.pending_orders.map((p) => (
                <tr key={p.number}>
                  <td><strong>{p.number}</strong></td>
                  <td>{p.product_name}</td>
                  <td>{p.qty} {p.sale_unit}</td>
                  <td>{p.seller_label ?? "—"}</td>
                  <td>{p.note ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p><a href="/caixa">Resolver na tela do caixa</a></p>
      </section>

      <section className="painel">
        <h2>Entradas de estoque ({r.inclusions.length})</h2>
        {r.inclusions.length === 0 ? <p>Nenhuma.</p> : (
          <table>
            <thead><tr><th>Hora</th><th>Etiqueta</th><th>Produto</th><th>Quantidade</th><th>Motivo</th><th>Usuário</th></tr></thead>
            <tbody>
              {r.inclusions.map((e, i) => (
                <tr key={i}>
                  <td>{hora(e.moved_at, fuso)}</td>
                  <td>{e.group_code}</td>
                  <td>{e.product_name} ({e.sku})</td>
                  <td>+{e.qty} {e.sale_unit}</td>
                  <td>{e.reason ?? ""}</td>
                  <td>{e.user_label ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="painel">
        <h2>Exceções ({r.exceptions.length})</h2>
        {r.exceptions.length === 0 ? <p>Nenhuma.</p> : (
          <table>
            <thead><tr><th>Hora</th><th>O que aconteceu</th><th>Usuário</th></tr></thead>
            <tbody>
              {r.exceptions.map((x, i) => (
                <tr key={i}>
                  <td>{hora(x.moved_at, fuso)}</td>
                  <td>
                    {x.kind === "etiqueta_invalida"
                      ? `Tentativa de ler etiqueta inválida (código ${x.detail ?? "?"})`
                      : `Pedido ${x.order_number ?? "?"} sem usar o grupo aberto (etiqueta ${x.detail ?? "?"}); aviso ignorado`}
                  </td>
                  <td>{x.user_label ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

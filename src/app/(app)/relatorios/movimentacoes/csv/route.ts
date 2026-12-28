import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { toCsv } from "@/lib/csv";
import { buscarFatia, formatarDataHora, lerFiltros, type LinhaRelatorio } from "../consulta";

const LOTE = 1000;
const LIMITE = 200_000; // trava de segurança; relatórios maiores devem ser pedidos por períodos menores

// Baixa o relatório (R17) em planilha: busca tudo em lotes, para nunca entregar um arquivo cortado.
export async function GET(request: Request) {
  const filtros = lerFiltros(Object.fromEntries(new URL(request.url).searchParams));
  if (!filtros) return new Response("Informe o período.", { status: 400 });

  const supabase = await createServerClient();
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";

  const linhas: LinhaRelatorio[] = [];
  for (let de = 0; de < LIMITE; de += LOTE) {
    const { data, error } = await buscarFatia(supabase, filtros, de, de + LOTE - 1);
    if (error) return new Response(mensagemDeErro(error.message), { status: error.message === "sem_permissao" ? 403 : 400 });
    linhas.push(...((data ?? []) as LinhaRelatorio[]));
    if (!data || data.length < LOTE) break;
  }

  const cabecalho = ["Pedido", "Grupo", "Código da loja", "Produto", "Data e hora", "Motivo", "Usuário", "Quantidade"];
  const csv = toCsv(
    linhas.map((l) => ({
      Pedido: l.order_number,
      Grupo: l.group_code,
      "Código da loja": l.sku,
      Produto: l.product_name,
      "Data e hora": formatarDataHora(l.moved_at, fuso),
      Motivo: l.reason,
      Usuário: l.user_label,
      Quantidade: l.qty,
    })),
    cabecalho,
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=windows-1252",
      "Content-Disposition": `attachment; filename="movimentacoes_${filtros.de}_a_${filtros.ate}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

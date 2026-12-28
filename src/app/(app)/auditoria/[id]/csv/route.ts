import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import { toCsv } from "@/lib/csv";

// Relatório da auditoria (R21) em planilha: conferidos com a diferença e não conferidos.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("audit_report", { p_audit: id });
  if (error) return new Response(mensagemDeErro(error.message), { status: error.message === "sem_permissao" ? 403 : 400 });

  const cabecalho = ["Etiqueta", "Código da loja", "Produto", "Saldo do sistema", "Encontrado", "Diferença", "Situação", "Houve movimentação depois da leitura"];
  const csv = toCsv(
    (data ?? []).map((l: { group_code: number; sku: string; product_name: string; system_balance: number; counted: number | null; difference: number | null; status: string; moved_since_read: boolean }) => ({
      Etiqueta: l.group_code,
      "Código da loja": l.sku,
      Produto: l.product_name,
      "Saldo do sistema": l.system_balance,
      Encontrado: l.counted,
      Diferença: l.difference,
      Situação: l.status === "conferido" ? "Conferido" : "Não conferido",
      "Houve movimentação depois da leitura": l.status === "conferido" ? (l.moved_since_read ? "Sim" : "Não") : "",
    })),
    cabecalho,
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=windows-1252",
      "Content-Disposition": `attachment; filename="auditoria_${id.slice(0, 8)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

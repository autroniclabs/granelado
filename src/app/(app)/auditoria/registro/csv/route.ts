import { toCsv } from "@/lib/csv";
import { mensagemDeErro } from "@/lib/mensagens";
import type { LinhaRegistro } from "@/lib/registro";
import { createServerClient } from "@/lib/supabase/server";
import { buscarRegistro, COLUNAS_DO_CSV, contextoDoRegistro, hojeNoFuso, lerFiltrosRegistro, linhasDoCsv } from "../consulta";

const LOTE = 1000;
const LIMITE = 200_000; // trava de segurança; períodos maiores devem ser baixados em partes

// Baixa o registro de alterações em planilha, com os filtros da tela. Permissão e visibilidade são do banco.
export async function GET(request: Request) {
  const supabase = await createServerClient();
  const { data: loja } = await supabase.from("stores").select("timezone").maybeSingle();
  const fuso = loja?.timezone ?? "America/Sao_Paulo";
  const filtros = lerFiltrosRegistro(Object.fromEntries(new URL(request.url).searchParams), hojeNoFuso(fuso));

  const linhas: LinhaRegistro[] = [];
  for (let de = 0; de < LIMITE; de += LOTE) {
    const { data, error } = await buscarRegistro(supabase, filtros, de, de + LOTE - 1);
    if (error) return new Response(mensagemDeErro(error.message), { status: error.message === "sem_permissao" ? 403 : 400 });
    linhas.push(...((data ?? []) as LinhaRegistro[]));
    if (!data || data.length < LOTE) break;
  }

  const { data: pessoas } = await supabase.from("profiles").select("user_id, user_code, name");
  const csv = toCsv(linhasDoCsv(linhas, contextoDoRegistro(fuso, pessoas ?? [])), COLUNAS_DO_CSV);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registro-de-alteracoes-${filtros.de}-a-${filtros.ate}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

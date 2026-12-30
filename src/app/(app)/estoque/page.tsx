import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { AcoesDoGrupo, FormIncluir } from "./FormEstoque";
import { BuscaProduto } from "./BuscaProduto";
import { Trena } from "@/components/ui/Trena";

export const metadata = { title: "Estoque fracionado — Granelado" };

type Props = { searchParams: Promise<{ produto?: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EstoquePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Estoque searchParams={searchParams} />
    </Suspense>
  );
}

async function Estoque({ searchParams }: Props) {
  const { produto: idEscolhido } = await searchParams;
  const supabase = await createServerClient();
  const { data: podeIncluir } = await supabase.rpc("has_permission", { p_key: "include_stock" });
  const { data: podeAjustar } = await supabase.rpc("has_permission", { p_key: "adjust_stock" });
  // O banco (RLS) só entrega produtos e grupos da loja de quem está logado.
  const { data: produtos } = await supabase
    .from("products")
    .select("id, name, sale_unit")
    .eq("active", true)
    .order("name");

  // Loja com um único produto já abre com ele escolhido.
  if (!idEscolhido && produtos?.length === 1) redirect(`/estoque?produto=${produtos[0].id}`);

  // Só o produto escolhido é lido por inteiro, junto com os grupos dele.
  // Um id que não é UUID nem chega ao banco (evita erro de tipo).
  const p =
    idEscolhido && UUID.test(idEscolhido)
      ? (
          await supabase
            .from("products")
            .select("id, name, sale_unit, max_qty")
            .eq("id", idEscolhido)
            .eq("active", true)
            .maybeSingle()
        ).data
      : null;
  const { data: grupos } = p
    ? await supabase
        .from("groups")
        .select("id, product_id, code, balance, initial_qty, entered_at")
        .eq("status", "active")
        .eq("product_id", p.id)
        .order("code")
    : { data: null };
  const meus = grupos ?? [];
  const total = meus.reduce((s, g) => s + Number(g.balance), 0);

  return (
    <main data-assunto="estoque" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="estoque" titulo="Estoque fracionado" />
      {(!produtos || produtos.length === 0) ? (
        <p>Cadastre um produto primeiro (menu Produtos).</p>
      ) : (
        <BuscaProduto key={p?.id ?? ""} produtos={produtos} escolhido={p?.id ?? null} />
      )}
      {produtos && produtos.length > 0 && idEscolhido && !p && <p role="alert">Produto não encontrado.</p>}
      {p && (
        <section>
          <div className="mt-6 rounded-2xl border border-tinta/10 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tinta/10 p-5">
              <div>
                <h2 className="!m-0">{p.name}</h2>
                <p className="!m-0 text-tinta/70">No máximo {p.max_qty} {p.sale_unit} em estoque</p>
              </div>
              <p className="!m-0 text-3xl font-bold tabular-nums">
                {total} {p.sale_unit} <span className="text-base font-normal text-tinta/70">em {meus.length} {meus.length === 1 ? "peça" : "peças"}</span>
              </p>
            </div>
            {meus.length === 0 ? (
              <p className="!m-0 p-5">Nenhum grupo ativo.</p>
            ) : (
              <ul className="!m-0 !list-none divide-y divide-tinta/10 !pl-0">
                {meus.map((g) => (
                  <li key={g.id} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 p-5 md:grid-cols-[9rem_1fr_7rem]">
                    <div>
                      <strong>Etiqueta {g.code}</strong>
                      <span className="block text-sm text-tinta/70">entrou em {new Date(g.entered_at).toLocaleDateString("pt-BR")}</span>
                    </div>
                    <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                      <Trena saldo={Number(g.balance)} inicial={Number(g.initial_qty)} unidade={p.sale_unit} />
                    </div>
                    <div className="col-start-2 row-start-1 text-right tabular-nums md:col-start-auto md:row-start-auto">
                      <strong className="text-xl">{g.balance} {p.sale_unit}</strong>
                      <span className="block text-sm text-tinta/70">de {g.initial_qty} {p.sale_unit}</span>
                    </div>
                    <div className="col-span-full">
                      <AcoesDoGrupo grupo={g.id} unidade={p.sale_unit} podeAjustar={!!podeAjustar} podeReimprimir={!!podeIncluir} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {podeIncluir && (
            <div className="mt-4 rounded-2xl border border-tinta/10 bg-white p-5">
              <FormIncluir produto={p.id} unidade={p.sale_unit} />
            </div>
          )}
        </section>
      )}
    </main>
  );
}

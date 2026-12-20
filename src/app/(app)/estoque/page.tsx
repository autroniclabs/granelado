import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { AcoesDoGrupo, FormIncluir } from "./FormEstoque";
import { BuscaProduto } from "./BuscaProduto";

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
    <main className="mx-auto max-w-6xl">
      <h1>Estoque fracionado</h1>
      {(!produtos || produtos.length === 0) ? (
        <p>Cadastre um produto primeiro (menu Produtos).</p>
      ) : (
        <BuscaProduto key={p?.id ?? ""} produtos={produtos} escolhido={p?.id ?? null} />
      )}
      {produtos && produtos.length > 0 && idEscolhido && !p && <p role="alert">Produto não encontrado.</p>}
      {p && (
        <section>
          <h2>{p.name}</h2>
          <p>Saldo: {total} de no máximo {p.max_qty} {p.sale_unit}</p>
          {podeIncluir && <FormIncluir produto={p.id} unidade={p.sale_unit} />}
          {meus.length === 0 ? (
            <p>Nenhum grupo ativo.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Etiqueta</th><th>Saldo</th><th>Inicial</th><th>Entrada</th><th></th></tr>
              </thead>
              <tbody>
                {meus.map((g) => (
                  <tr key={g.id}>
                    <td><strong>{g.code}</strong></td>
                    <td>{g.balance} {p.sale_unit}</td>
                    <td>{g.initial_qty}</td>
                    <td>{new Date(g.entered_at).toLocaleDateString("pt-BR")}</td>
                    <td>
                      <AcoesDoGrupo grupo={g.id} unidade={p.sale_unit}
                        podeAjustar={!!podeAjustar} podeReimprimir={!!podeIncluir} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </main>
  );
}

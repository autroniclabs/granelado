import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import ProdutoForm from "./ProdutoForm";

export const metadata = { title: "Produtos — Granelado" };

export default function ProdutosPage({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  return (
    <Suspense fallback={<main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <ListaDeProdutos searchParams={searchParams} />
    </Suspense>
  );
}

async function ListaDeProdutos({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_products" });
  // O banco (RLS) só entrega os produtos da loja de quem está logado.
  const { data: produtos } = await supabase
    .from("products")
    .select("id, sku, name, sale_unit, purchase_unit, conversion, min_fraction, max_qty, reversible, active")
    .order("name");

  const emEdicao = produtos?.find((p) => p.id === editar);

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Produtos</h1>
      {produtos && produtos.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Nome</th>
              <th>Unidade</th>
              <th>Máximo</th>
              <th>Estorno</th>
              {pode && <th></th>}
            </tr>
          </thead>
          <tbody>
            {produtos.map((p) => (
              <tr key={p.id}>
                <td>{p.sku}</td>
                <td>{p.name}</td>
                <td>{p.sale_unit}</td>
                <td>{p.max_qty}</td>
                <td>{p.reversible ? "Sim" : "Não"}</td>
                {pode && <td><a href={`/produtos?editar=${p.id}`}>Editar</a></td>}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Nenhum produto cadastrado ainda.</p>
      )}
      {pode && (
        <ProdutoForm
          key={emEdicao?.id ?? "novo"}
          inicial={emEdicao && {
            id: emEdicao.id,
            sku: emEdicao.sku,
            name: emEdicao.name,
            sale_unit: emEdicao.sale_unit,
            purchase_unit: emEdicao.purchase_unit,
            conversion: String(emEdicao.conversion),
            min_fraction: String(emEdicao.min_fraction),
            max_qty: String(emEdicao.max_qty),
            reversible: emEdicao.reversible,
          }}
        />
      )}
    </main>
  );
}

import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import ProdutoForm from "./ProdutoForm";
import { buttonClasses } from "@/components/ui/classes";

export const metadata = { title: "Produtos — Granelado" };

export default function ProdutosPage({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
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
  // Quem barra a edição é o banco (save_product); aqui a tela só avisa e trava os campos.
  const { data: emEstoque } = emEdicao ? await supabase.rpc("product_in_stock", { p_product: emEdicao.id }) : { data: false };

  return (
    <main className="mx-auto max-w-6xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="!mb-0">Produtos</h1>
        {/* <a> (recarga completa) para o formulário sempre voltar limpo, mesmo já estando em /produtos. */}
        {pode && (
          <a href="/produtos" className={`${buttonClasses()} hover:no-underline`}>Novo</a>
        )}
      </div>
      {pode && (
        <ProdutoForm
          key={emEdicao?.id ?? "novo"}
          emEstoque={emEstoque === true}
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
      {pode && <hr className="my-6 border-t border-[#D5D8DC]" />}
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
    </main>
  );
}

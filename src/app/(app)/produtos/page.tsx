import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { Badge } from "@/components/ui/Badge";
import { createServerClient } from "@/lib/supabase/server";
import ProdutoForm from "./ProdutoForm";
import { buttonClasses } from "@/components/ui/classes";

export const metadata = { title: "Produtos — Granelado" };

export default function ProdutosPage({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  return (
    <Suspense fallback={<main data-assunto="produtos" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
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
    <main data-assunto="produtos" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="produtos" titulo="Produtos" sub="O que a sua loja vende em pedaços.">
        {/* <a> (recarga completa) para o formulário sempre voltar limpo, mesmo já estando em /produtos. */}
        {pode && (
          <a href="/produtos" className={`${buttonClasses()} hover:no-underline`}>Novo</a>
        )}
      </TituloDaPagina>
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
      <div className="painel">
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
                <td className="max-w-40 break-all text-sm text-tinta/70">{p.sku}</td>
                <td><strong>{p.name}</strong></td>
                <td><Badge tom="destaque">{p.sale_unit}</Badge></td>
                <td>{p.max_qty}</td>
                <td><Badge tom={p.reversible ? "ok" : "cancelado"}>{p.reversible ? "Sim" : "Não"}</Badge></td>
                {pode && <td><a href={`/produtos?editar=${p.id}`}>Editar</a></td>}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Nenhum produto cadastrado ainda.</p>
      )}
      </div>
    </main>
  );
}

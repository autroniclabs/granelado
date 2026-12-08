import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { AcoesDoGrupo, FormIncluir } from "./FormEstoque";

export const metadata = { title: "Estoque fracionado — Granelado" };

export default function EstoquePage() {
  return (
    <Suspense fallback={<main style={{ margin: "2rem auto", maxWidth: 960, padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Estoque />
    </Suspense>
  );
}

async function Estoque() {
  const supabase = await createServerClient();
  const { data: podeIncluir } = await supabase.rpc("has_permission", { p_key: "include_stock" });
  const { data: podeAjustar } = await supabase.rpc("has_permission", { p_key: "adjust_stock" });
  // O banco (RLS) só entrega produtos e grupos da loja de quem está logado.
  const { data: produtos } = await supabase
    .from("products")
    .select("id, name, sale_unit, max_qty, active")
    .eq("active", true)
    .order("name");
  const { data: grupos } = await supabase
    .from("groups")
    .select("id, product_id, code, balance, initial_qty, entered_at")
    .eq("status", "active")
    .order("product_id")
    .order("code");

  return (
    <main style={{ margin: "2rem auto", maxWidth: 960, padding: "0 1rem" }}>
      <h1>Estoque fracionado</h1>
      {(!produtos || produtos.length === 0) && <p>Cadastre um produto primeiro (menu Produtos).</p>}
      {produtos?.map((p) => {
        const meus = (grupos ?? []).filter((g) => g.product_id === p.id);
        const total = meus.reduce((s, g) => s + Number(g.balance), 0);
        return (
          <section key={p.id}>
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
        );
      })}
    </main>
  );
}

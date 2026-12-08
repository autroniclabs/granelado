"use client";

import { useActionState, useState } from "react";
import { generateSku } from "@/lib/sku";
import { salvarProduto, type ResultadoProduto } from "./actions";

export type ProdutoInicial = {
  id: string;
  sku: string;
  name: string;
  sale_unit: string;
  purchase_unit: string | null;
  conversion: string;
  min_fraction: string;
  max_qty: string;
  reversible: boolean;
};

export default function ProdutoForm({ inicial }: { inicial?: ProdutoInicial }) {
  const [resultado, enviar, ocupado] = useActionState<ResultadoProduto, FormData>(salvarProduto, null);
  const [sku, setSku] = useState(inicial?.sku ?? "");

  return (
    <form action={enviar}>
      <h2>{inicial ? "Editar produto" : "Cadastrar produto"}</h2>
      {resultado && (
        <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "#1b5e20" : "#b00020" }}>
          {resultado.mensagem}
        </p>
      )}
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <label>
        Código do produto (SKU)
        <input name="sku" value={sku} onChange={(e) => setSku(e.target.value)} />
      </label>
      <button type="button" onClick={() => setSku(generateSku())}>Gerar código</button>
      <label>
        Nome
        <input name="nome" required defaultValue={inicial?.name} />
      </label>
      <label>
        Unidade de venda (ex.: m, kg, un)
        <input name="unidade_venda" required defaultValue={inicial?.sale_unit} />
      </label>
      <label>
        Unidade de compra (opcional, ex.: rolo)
        <input name="unidade_compra" defaultValue={inicial?.purchase_unit ?? ""} />
      </label>
      <label>
        Quantas unidades de venda tem uma de compra
        <input name="conversao" inputMode="decimal" defaultValue={inicial?.conversion ?? "1"} />
      </label>
      <label>
        Menor fração vendida (ex.: 0,5)
        <input name="fracao_minima" inputMode="decimal" required defaultValue={inicial?.min_fraction} />
      </label>
      <label>
        Quantidade máxima em estoque
        <input name="quantidade_maxima" inputMode="decimal" required defaultValue={inicial?.max_qty} />
      </label>
      <label>
        <input type="checkbox" name="estorno" defaultChecked={inicial?.reversible ?? false} /> Aceita estorno
      </label>
      <button type="submit" disabled={ocupado || sku.trim() === ""}>CONFIRMAR</button>
    </form>
  );
}

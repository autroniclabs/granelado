"use client";

import { useActionState, useState } from "react";
import { generateSku } from "@/lib/sku";
import { salvarProduto, type ResultadoProduto } from "./actions";
import { Ajuda } from "@/components/ui/Ajuda";
import { Alert } from "@/components/ui/Alert";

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

export default function ProdutoForm({ inicial, emEstoque = false }: { inicial?: ProdutoInicial; emEstoque?: boolean }) {
  const [sku, setSku] = useState(inicial?.sku ?? "");
  const [resultado, enviar, ocupado] = useActionState<ResultadoProduto, FormData>(async (anterior, dados) => {
    const r = await salvarProduto(anterior, dados);
    // Cadastro novo salvo: limpa o código (os demais campos o React já limpa sozinho).
    if (r?.ok && !inicial) setSku("");
    return r;
  }, null);

  return (
    <form action={enviar} className="painel">
      <h2>{inicial ? "Editar produto" : "Cadastrar produto"}</h2>
      {resultado && (
        <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "#1b5e20" : "#b00020" }}>
          {resultado.mensagem}
        </p>
      )}
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      {emEstoque && (
        <Alert tom="aviso">
          Este produto está em estoque e não pode ser editado. Exclua antes as peças no <a href={`/estoque?produto=${inicial?.id}`} className="font-semibold underline">Estoque</a> e conclua os pedidos no Caixa.
        </Alert>
      )}
      <fieldset disabled={emEstoque} className="campos !m-0 !border-0 !p-0 [&_:disabled]:cursor-not-allowed [&_:disabled]:opacity-60">
      <label>
        Código do produto (SKU)
        <input name="sku" value={sku} onChange={(e) => setSku(e.target.value)} />
      </label>
      <div className="mb-3 flex items-center self-center">
        <button type="button" onClick={() => setSku(generateSku())}>Gerar código</button>
        <Ajuda texto="Cria um código único para este produto, sem você precisar inventar. Se a sua loja já usa um código próprio para ele, digite-o no campo acima e não clique aqui. O botão CONFIRMAR só funciona com o código preenchido." />
      </div>
      <label>
        Nome
        <input name="nome" required defaultValue={inicial?.name} />
      </label>
      <div>
        <div className="flex items-center">
          <label htmlFor="unidade-venda" className="!mb-0">Unidade de venda</label>
          <Ajuda texto="Como o produto é vendido: m (metro), kg (quilo), g (grama), un (unidade)… Vende a quilo? Escolha kg. Vende em gramas? Escolha g. Tudo no sistema (entrada de estoque, pedido, saldo) usa esta unidade, sem conversão." />
        </div>
        <input id="unidade-venda" name="unidade_venda" required list="unidades-de-venda" autoComplete="off" defaultValue={inicial?.sale_unit} />
        <datalist id="unidades-de-venda">
          <option value="m">metro</option>
          <option value="cm">centímetro</option>
          <option value="kg">quilo</option>
          <option value="g">grama</option>
          <option value="un">unidade</option>
          <option value="L">litro</option>
          <option value="ml">mililitro</option>
        </datalist>
      </div>
      <div>
        <div className="flex items-center">
          <label htmlFor="fracao-minima" className="!mb-0">Menor fração vendida</label>
          <Ajuda texto="A menor quantidade que o vendedor pode pedir, na unidade de venda. Use 1 se vende em metros, kg, litros ou unidades, e a quantidade apropriada para gramas e mililitros (por exemplo, 100)." />
        </div>
        <input id="fracao-minima" name="fracao_minima" inputMode="numeric" pattern="[0-9]+" required defaultValue={inicial?.min_fraction} />
      </div>
      <label>
        Quantidade máxima em estoque
        <input name="quantidade_maxima" inputMode="numeric" pattern="[0-9]+" required defaultValue={inicial?.max_qty} />
      </label>
      <div className="mb-3 flex items-center self-center">
        <label className="!mb-0">
          <input type="checkbox" name="estorno" defaultChecked={inicial?.reversible ?? false} /> Aceita estorno
        </label>
        <Ajuda texto={'O item aceita estorno quando o produto pode ser devolvido ao estoque. Ex.: tubo de PVC não aceita estorno, pois, depois de fracionado, não pode ser "colado" de volta. Nesse caso, deve ser gerada uma nova entrada, com nova etiqueta, e a(s) etiqueta(s) antiga(s) devem ser descartadas.'} />
      </div>
      <button type="submit" disabled={ocupado || sku.trim() === ""}>CONFIRMAR</button>
      </fieldset>
    </form>
  );
}

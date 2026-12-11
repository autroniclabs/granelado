"use client";

import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/classes";
import { cancelarPedido, estornarPedido, liberarPedido, type ResultadoPedido } from "./actions";

// Botões de um pedido: o caixa confirma o pagamento (o pedido fica "liberado"); quem resolve pendências também cancela ou estorna (com motivo).
export default function AcoesDoPedido({
  pedido,
  situacao,
  podeResolver,
}: {
  pedido: string;
  situacao: string;
  podeResolver: boolean;
}) {
  const [rLiberar, liberar, ocupadoL] = useActionState<ResultadoPedido, FormData>(liberarPedido, null);
  const [rCancelar, cancelar, ocupadoC] = useActionState<ResultadoPedido, FormData>(cancelarPedido, null);
  const [rEstornar, estornar, ocupadoE] = useActionState<ResultadoPedido, FormData>(estornarPedido, null);
  const erro = [rLiberar, rCancelar, rEstornar].find((r) => r && !r.ok);

  return (
    <div>
      {situacao === "awaiting_payment" && (
        <form action={liberar}>
          <input type="hidden" name="pedido" value={pedido} />
          <button type="submit" disabled={ocupadoL} className={buttonClasses({ tamanho: "lg" })}>Finalizar</button>
        </form>
      )}
      {podeResolver && situacao === "awaiting_payment" && (
        <details>
          <summary>Cancelar</summary>
          <form action={cancelar}>
            <input type="hidden" name="pedido" value={pedido} />
            <input name="motivo" placeholder="Motivo (obrigatório)" required />
            <button type="submit" disabled={ocupadoC}>Confirmar cancelamento</button>
          </form>
        </details>
      )}
      {podeResolver && situacao !== "cancelled" && (
        <details>
          <summary>Estornar</summary>
          <form action={estornar}>
            <input type="hidden" name="pedido" value={pedido} />
            <input name="motivo" placeholder="Motivo (obrigatório)" required />
            <button type="submit" disabled={ocupadoE}>Confirmar estorno</button>
          </form>
        </details>
      )}
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro.mensagem}</p>}
    </div>
  );
}

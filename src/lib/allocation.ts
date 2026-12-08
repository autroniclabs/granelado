import { fromThousandths, toThousandths } from "./quantity";

export type GrupoParaPedido = { id: string; balance: string };
export type LinhaDePedido = { group_id: string; qty: string };

/**
 * Distribui a quantidade pedida pelos grupos escolhidos, NA ORDEM (o primeiro é o grupo lido; os
 * seguintes são os complementos que o vendedor escolheu — R7). Cada grupo dá até o seu saldo.
 * `remaining` é o que ainda falta e precisa de outro grupo escolhido.
 */
export function allocate(qty: string, grupos: GrupoParaPedido[]): { lines: LinhaDePedido[]; remaining: string } {
  let falta = toThousandths(qty);
  const lines: LinhaDePedido[] = [];
  for (const g of grupos) {
    if (falta <= 0n) break;
    const saldo = toThousandths(g.balance);
    const tira = falta < saldo ? falta : saldo;
    if (tira > 0n) lines.push({ group_id: g.id, qty: fromThousandths(tira) });
    falta -= tira;
  }
  return { lines, remaining: fromThousandths(falta) };
}

/** Quantidades são sempre números inteiros, na unidade de venda (menos de 1 kg se registra em g, e assim por diante). */
export const MENSAGEM_INTEIRO =
  "Informe um número inteiro, sem vírgula. Para menos de 1 kg ou 1 litro, cadastre o produto em g ou ml.";

/** Vale "18" e também "3.000" (formato interno do pedido); recusa fração, zero, negativo e texto. */
export function ehInteiroPositivo(valor: string): boolean {
  const v = valor.trim().replace(",", ".");
  return /^\d+(\.0+)?$/.test(v) && Number(v) >= 1;
}

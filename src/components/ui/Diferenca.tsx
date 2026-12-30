import { Badge } from "./Badge";

/** Diferença da auditoria: zero em verde, sobra em azul, falta em vermelho. */
export function Diferenca({ valor }: { valor: number }) {
  const tom = valor > 0 ? "info" : valor < 0 ? "erro" : "ok";
  return <Badge tom={tom}>{valor > 0 ? `+${valor}` : String(valor)}</Badge>;
}

import type { CSSProperties } from "react";

/** O saldo de uma peça desenhado como trena: a parte cheia é o que sobra. O número continua escrito ao lado. */
export function Trena({ saldo, inicial, unidade }: { saldo: number; inicial: number; unidade: string }) {
  const parte = inicial > 0 ? Math.min(Math.max(saldo / inicial, 0), 1) : 0;
  // um risco por unidade em peças curtas; em peças grandes, dez divisões
  const riscos = inicial >= 1 && inicial <= 40 ? Math.round(inicial) : 10;
  return (
    <div role="img" aria-label={`${saldo} de ${inicial} ${unidade}`} className="trena" style={{ "--riscos": riscos } as CSSProperties}>
      <span style={{ width: `${Math.round(parte * 100)}%` }} />
    </div>
  );
}

const DIA = 86_400_000;
const TOLERANCIA_DIAS = 3;

export type EstadoDeAcesso = { state: "active" | "grace" | "blocked"; daysLeft: number };

/**
 * Situação de acesso da loja (R15): ativa até `accessUntil` (inclusive; nulo = sem prazo), tolerância de 3 dias
 * com aviso e, depois, bloqueio. `daysLeft`: dias até o próximo marco (fim do acesso ou do bloqueio), arredondado para cima.
 * Mesma regra de `access_state_of` no banco.
 */
export function accessState(accessUntil: Date | null, now: Date): EstadoDeAcesso {
  if (accessUntil === null) return { state: "active", daysLeft: Number.POSITIVE_INFINITY };
  const fim = accessUntil.getTime();
  const t = now.getTime();
  if (t <= fim) return { state: "active", daysLeft: Math.ceil((fim - t) / DIA) };
  const bloqueio = fim + TOLERANCIA_DIAS * DIA;
  if (t <= bloqueio) return { state: "grace", daysLeft: Math.ceil((bloqueio - t) / DIA) };
  return { state: "blocked", daysLeft: 0 };
}

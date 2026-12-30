import type { UserRole } from "./permissions";

const CARGOS: Record<UserRole, string> = { manager: "Gestor", supervisor: "Supervisor", seller: "Vendedor", cashier: "Caixa" };

/** Identificação da pessoa no menu: "Nome - Cargo". */
export function nomeECargo(nome: string | null, nivel: UserRole): string {
  return [nome?.trim(), CARGOS[nivel]].filter(Boolean).join(" - ");
}

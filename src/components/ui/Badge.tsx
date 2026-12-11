import type { ReactNode } from "react";

export type TomBadge = "espera" | "ok" | "cancelado";

const TONS: Record<TomBadge, string> = {
  espera: "bg-amarelo-suave text-chumbo-escuro border-amarelo-escuro",
  ok: "bg-green-50 text-green-900 border-green-300",
  cancelado: "bg-gray-100 text-chumbo border-gray-300",
};

export function Badge({ tom, children }: { tom: TomBadge; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${TONS[tom]}`}>
      {children}
    </span>
  );
}

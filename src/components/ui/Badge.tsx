import type { ReactNode } from "react";

export type TomBadge = "espera" | "ok" | "cancelado" | "info" | "destaque" | "erro";

const TONS: Record<TomBadge, string> = {
  espera: "bg-aviso-suave text-tinta border-aviso",
  ok: "bg-green-50 text-green-900 border-green-300",
  cancelado: "bg-gray-100 text-tinta border-gray-300",
  info: "bg-[#E8F0FE] text-[#1E4391] border-[#BCD0F7]",
  destaque: "bg-[#F0EBFD] text-[#4B2E91] border-[#D5C8F5]",
  erro: "bg-red-50 text-red-800 border-red-300",
};

export function Badge({ tom, children }: { tom: TomBadge; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${TONS[tom]}`}>
      {children}
    </span>
  );
}

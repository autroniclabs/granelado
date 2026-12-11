import type { ReactNode } from "react";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-chumbo/10 bg-white p-5 shadow-sm${className ? ` ${className}` : ""}`}>
      {children}
    </div>
  );
}

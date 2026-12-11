import type { ReactNode } from "react";
import { alertClasses, type TomAviso } from "./classes";

export function Alert({ tom, children }: { tom: TomAviso; children: ReactNode }) {
  return (
    <div role={tom === "erro" ? "alert" : "status"} className={alertClasses(tom)}>
      {children}
    </div>
  );
}

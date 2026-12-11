import { Suspense } from "react";
import ConfirmarPorCodigo from "./ConfirmarPorCodigo";
import { Logo } from "@/components/ui/Logo";

export const metadata = { title: "Confirmar aparelho — Granelado" };

export default function ConfirmarAparelhoPage() {
  return (
    <Suspense fallback={null}>
      <main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm"><div className="mb-5"><Logo /></div>
        <h1>Confirmar este aparelho</h1>
        <ConfirmarPorCodigo />
      </main>
    </Suspense>
  );
}

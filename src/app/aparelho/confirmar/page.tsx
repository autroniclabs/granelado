import { Suspense } from "react";
import ConfirmarPorCodigo from "./ConfirmarPorCodigo";

export const metadata = { title: "Confirmar aparelho — Granelado" };

export default function ConfirmarAparelhoPage() {
  return (
    <Suspense fallback={null}>
      <main style={{ maxWidth: 420, margin: "2rem auto", padding: "0 1rem" }}>
        <h1>Confirmar este aparelho</h1>
        <ConfirmarPorCodigo />
      </main>
    </Suspense>
  );
}

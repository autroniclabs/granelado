import Link from "next/link";
import { Suspense } from "react";
import SairBotao from "../(app)/SairBotao";
import { gateMessage, parseGate } from "@/lib/gate";
import { Logo } from "@/components/ui/Logo";

export const metadata = { title: "Acesso indisponível — Granelado" };

export default function AcessoNegado({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  return (
    <Suspense fallback={null}>
      <Aviso searchParams={searchParams} />
    </Suspense>
  );
}

// Tela única para quem foi barrado por horário, escala, pausa ou aparelho (R22 a R24). Não mostra nenhum dado da loja.
async function Aviso({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  const { motivo } = await searchParams;
  const gate = parseGate(motivo) ?? "fora_do_horario";
  const m = gateMessage(gate);
  return (
    <main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm"><div className="mb-5"><Logo /></div>
      <h1>{m.titulo}</h1>
      <p>{m.texto}</p>
      <p>
        <Link href="/">Tentar de novo</Link>
      </p>
      {gate === "aparelho_pendente" && (
        <p>
          Se você é o gestor da loja, pode liberar este aparelho com um código enviado ao seu e-mail:{" "}
          <Link href="/aparelho/confirmar">confirmar por código</Link>.
        </p>
      )}
      <SairBotao />
    </main>
  );
}

import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import Link from "next/link";
import FormExpediente from "./FormExpediente";

export const metadata = { title: "Expediente — Granelado" };

export default function ExpedientePage() {
  return (
    <Suspense fallback={<main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Expediente />
    </Suspense>
  );
}

async function Expediente() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "store_settings" });
  if (!pode) {
    return (
      <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <h1>Expediente</h1>
        <p>Só o gestor define o expediente da loja.</p>
      </main>
    );
  }
  // A loja de quem está logado é a única que a segurança do banco deixa ler.
  const { data: loja } = await supabase.from("stores").select("opens_at, closes_at, open_days, timezone").single();
  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Expediente da loja</h1>
      <p>
        Fora do expediente ninguém, exceto o gestor, consegue usar o sistema. Os horários seguem o fuso da loja ({loja?.timezone ?? "America/Sao_Paulo"}).
        A escala de cada pessoa é definida na tela de Usuários e precisa ficar dentro deste expediente.
      </p>
      <p>Para mudar o fuso, vá em <Link href="/configuracoes">Configurações</Link>.</p>
      <FormExpediente
        dias={(loja?.open_days as number[] | null) ?? []}
        abre={loja?.opens_at?.slice(0, 5) ?? ""}
        fecha={loja?.closes_at?.slice(0, 5) ?? ""}
      />
    </main>
  );
}

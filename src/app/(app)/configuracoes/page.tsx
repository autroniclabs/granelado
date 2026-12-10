import Link from "next/link";
import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import FormFuso from "./FormFuso";

export const metadata = { title: "Configurações — Granelado" };

const caixa = { maxWidth: 720, margin: "2rem auto", padding: "0 1rem" } as const;

export default function ConfiguracoesPage() {
  return (
    <Suspense fallback={<main style={caixa}><p>Carregando…</p></main>}>
      <Configuracoes />
    </Suspense>
  );
}

async function Configuracoes() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "store_settings" });
  if (!pode) {
    return (
      <main style={caixa}>
        <h1>Configurações</h1>
        <p>Só o gestor altera as configurações da loja.</p>
      </main>
    );
  }
  // A loja de quem está logado é a única que a segurança do banco deixa ler.
  const { data: loja } = await supabase.from("stores").select("timezone").single();
  return (
    <main style={caixa}>
      <h1>Configurações da loja</h1>
      <h2>Fuso horário</h2>
      <p>Os horários do expediente, das escalas e dos relatórios seguem este fuso.</p>
      <FormFuso fuso={loja?.timezone ?? "America/Sao_Paulo"} />
      <h2>Expediente</h2>
      <p>Dias e horários em que a loja funciona. <Link href="/configuracoes/expediente">Abrir expediente</Link></p>
    </main>
  );
}

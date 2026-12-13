import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import FormSenha from "./FormSenha";

export const metadata = { title: "Minha conta — Granelado" };

export default function ContaPage() {
  return (
    <main className="mx-auto max-w-3xl">
      <h1>Minha conta</h1>
      <Suspense fallback={<p>Carregando…</p>}>
        <Dados />
      </Suspense>
      <h2>Alterar senha</h2>
      <FormSenha />
    </main>
  );
}

async function Dados() {
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();
  return <p>Você está conectado como <strong>{data.user?.email}</strong>.</p>;
}

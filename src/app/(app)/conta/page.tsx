import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import FormSenha from "./FormSenha";
import { PedirMinhaExclusao } from "../usuarios/AcoesDeGestor";
import { formatUser } from "@/lib/formatUser";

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
      <Suspense fallback={null}>
        <SairDaGestao />
      </Suspense>
    </main>
  );
}

async function Dados() {
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();
  return <p>Você está conectado como <strong>{data.user?.email}</strong>.</p>;
}

// Só para gestores: pedir a própria exclusão (o gestor principal indica quem assume).
async function SairDaGestao() {
  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: pessoas } = await supabase
    .from("profiles")
    .select("user_id, user_code, name, role, active, nominated_by")
    .order("user_code");
  const eu = pessoas?.find((p) => p.user_id === auth.user?.id);
  if (!(eu?.role === "manager" && eu.active)) return null;
  return (
    <PedirMinhaExclusao
      principal={eu.nominated_by === null}
      candidatos={(pessoas ?? []).filter((p) => p.active && p.user_id !== eu.user_id).map((p) => ({ user_id: p.user_id, label: formatUser(p.user_code, p.name) }))}
    />
  );
}

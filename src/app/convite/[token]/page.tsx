import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import CadastroForm from "../../cadastro/CadastroForm";

export const metadata = { title: "Convite — Granelado" };

export default function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main style={{ margin: "2rem auto", maxWidth: 420, padding: "0 1rem" }}><p>Carregando…</p></main>}>
      <Convite params={params} />
    </Suspense>
  );
}

async function Convite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valido = /^[0-9a-f-]{36}$/i.test(token);
  const supabase = await createServerClient();
  const { data } = valido ? await supabase.rpc("invite_info", { p_token: token }) : { data: null };
  const convite = Array.isArray(data) ? data[0] : null;
  const motivo = !convite ? "convite_invalido" : convite.state === "used" ? "convite_usado" : convite.state === "expired" ? "convite_expirado" : null;
  if (motivo || !convite) {
    return (
      <main style={{ margin: "2rem auto", maxWidth: 420, padding: "0 1rem" }}>
        <h1>Convite</h1>
        <p>{mensagemDeErro(motivo)}</p>
      </main>
    );
  }
  return <CadastroForm convite={{ token, email: convite.email }} />;
}

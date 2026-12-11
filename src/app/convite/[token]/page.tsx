import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import CadastroForm from "../../cadastro/CadastroForm";
import { Logo } from "@/components/ui/Logo";

export const metadata = { title: "Convite — Granelado" };

export default function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm"><div className="mb-5"><Logo /></div><p>Carregando…</p></main>}>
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
      <main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm"><div className="mb-5"><Logo /></div>
        <h1>Convite</h1>
        <p>{mensagemDeErro(motivo)}</p>
      </main>
    );
  }
  return <CadastroForm convite={{ token, email: convite.email }} />;
}

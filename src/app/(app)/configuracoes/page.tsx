import Link from "next/link";
import { Suspense } from "react";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { createServerClient } from "@/lib/supabase/server";
import FormFuso from "./FormFuso";

export const metadata = { title: "Configurações — Granelado" };


export default function ConfiguracoesPage() {
  return (
    <Suspense fallback={<main data-assunto="configuracoes" className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Configuracoes />
    </Suspense>
  );
}

async function Configuracoes() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "store_settings" });
  if (!pode) {
    return (
      <main data-assunto="configuracoes" className="mx-auto max-w-6xl">
        <h1>Configurações</h1>
        <p>Só o gestor altera as configurações da loja.</p>
      </main>
    );
  }
  // A loja de quem está logado é a única que a segurança do banco deixa ler.
  const { data: loja } = await supabase.from("stores").select("timezone").single();
  return (
    <main data-assunto="configuracoes" className="mx-auto max-w-6xl">
      <TituloDaPagina icone="configuracoes" titulo="Configurações da loja" />
      <div className="grid items-start gap-x-4 md:grid-cols-2">
      <section className="painel">
      <h2>Fuso horário</h2>
      <p>Os horários do expediente, das escalas e dos relatórios seguem este fuso.</p>
      <FormFuso fuso={loja?.timezone ?? "America/Sao_Paulo"} />
      </section>
      <section className="painel">
      <h2>Expediente</h2>
      <p>Dias e horários em que a loja funciona. <Link href="/configuracoes/expediente">Abrir expediente</Link></p>
      </section>
      </div>
    </main>
  );
}

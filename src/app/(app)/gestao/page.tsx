import Link from "next/link";
import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { menuFor } from "@/lib/menu";
import { effectivePermissions, type UserRole } from "@/lib/permissions";
import { Card } from "@/components/ui/Card";

export const metadata = { title: "Gestão — Granelado" };

export default function GestaoPage() {
  return (
    <>
      <section className="fundo-grade bg-chumbo-escuro px-4 py-10">
        <div className="mx-auto max-w-6xl">
          <p className="!mb-1 font-display text-sm font-bold uppercase tracking-widest text-amarelo">Gestão</p>
          <h1 className="!m-0 !border-0 !p-0 text-4xl font-black !text-white sm:text-5xl">Gestão da loja</h1>
          <p className="!mb-0 mt-2 text-white/80">Escolha uma área para trabalhar.</p>
        </div>
      </section>
      <div className="faixa-aviso h-2" />
      <main className="mx-auto max-w-6xl">
        <Suspense fallback={<p>Carregando…</p>}>
          <Atalhos />
        </Suspense>
      </main>
    </>
  );
}

async function Atalhos() {
  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: perfil } = auth.user
    ? await supabase.from("profiles").select("role, permissions, active").eq("user_id", auth.user.id).maybeSingle()
    : { data: null };
  const itens = perfil?.active ? menuFor(effectivePermissions(perfil.role as UserRole, perfil.permissions)) : [];
  if (itens.length === 0) return <p>Nenhuma área liberada para o seu acesso.</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {itens.map((i) => (
        <li key={i.href}>
          <Link href={i.href} className="block">
            <Card className="font-display text-xl font-bold text-chumbo hover:border-laranja">{i.rotulo}</Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

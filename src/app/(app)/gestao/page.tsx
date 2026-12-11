import Link from "next/link";
import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { menuFor } from "@/lib/menu";
import { effectivePermissions, type UserRole } from "@/lib/permissions";
import { Card } from "@/components/ui/Card";

export const metadata = { title: "Gestão — Granelado" };

export default function GestaoPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-1 font-display text-3xl font-black text-chumbo-escuro">Gestão da loja</h1>
      <p className="mb-6 text-chumbo">Escolha uma área para trabalhar.</p>
      <Suspense fallback={<p>Carregando…</p>}>
        <Atalhos />
      </Suspense>
    </main>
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

import Link from "next/link";
import SairBotao from "@/app/(app)/SairBotao";
import { createServerClient } from "@/lib/supabase/server";
import { destinoInicial, menuFor, type ItemDoMenu } from "@/lib/menu";
import { effectivePermissions, type UserRole } from "@/lib/permissions";
import { Logo } from "./Logo";
import MenuLinks from "./MenuLinks";

export const ALTURA_CABECALHO = "min-h-16";

export function CabecalhoVazio() {
  return <header className={`${ALTURA_CABECALHO} border-b border-chumbo/10 bg-white`} />;
}

/** Cabeçalho do app: logomarca, menu conforme as permissões da pessoa, nome e Sair. */
export default async function MenuDoApp() {
  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  let itens: ItemDoMenu[] = [];
  let nome = "";
  let inicio = "/";
  if (auth.user) {
    const { data: perfil } = await supabase
      .from("profiles")
      .select("name, role, permissions, active")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (perfil && perfil.active) {
      nome = perfil.name ?? "";
      inicio = destinoInicial(perfil.role as UserRole);
      itens = menuFor(effectivePermissions(perfil.role as UserRole, perfil.permissions));
    }
  }
  return (
    <header className={`sticky top-0 z-30 flex ${ALTURA_CABECALHO} items-center gap-3 border-b border-chumbo/10 bg-white px-3 sm:px-5`}>
      <Link href={inicio} className="shrink-0">
        <Logo />
      </Link>
      {itens.length > 0 ? <MenuLinks itens={itens} /> : <div className="flex-1" />}
      {nome ? <span className="hidden max-w-40 truncate text-sm font-semibold text-chumbo sm:block">{nome}</span> : null}
      <Link href="/conta" className="shrink-0 text-sm font-semibold text-laranja-texto underline">Conta</Link>
      <SairBotao />
    </header>
  );
}

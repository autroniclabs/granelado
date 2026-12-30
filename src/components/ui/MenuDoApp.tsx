import SairBotao from "@/app/(app)/SairBotao";
import { createServerClient } from "@/lib/supabase/server";
import { destinoInicial, menuFor, type ItemDoMenu } from "@/lib/menu";
import { nomeECargo } from "@/lib/nomeECargo";
import { effectivePermissions, type UserRole } from "@/lib/permissions";
import MenuLateral from "./MenuLateral";

export function CabecalhoVazio() {
  return <header className="min-h-16 bg-menu lg:h-screen" />;
}

/** Menu do app: logomarca, menu conforme as permissões da pessoa, nome com cargo e Sair. */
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
      nome = nomeECargo(perfil.name, perfil.role as UserRole);
      inicio = destinoInicial(perfil.role as UserRole);
      itens = menuFor(effectivePermissions(perfil.role as UserRole, perfil.permissions));
    }
  }
  return <MenuLateral itens={itens} inicio={inicio} nome={nome} sair={<SairBotao />} />;
}

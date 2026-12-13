import { createServerClient } from "@/lib/supabase/server";

/** O cadastro público está aberto? Qualquer falha conta como fechado (mais seguro). */
export async function cadastroAberto(): Promise<boolean> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("signup_open");
  return !error && data === true;
}

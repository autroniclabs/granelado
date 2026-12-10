import { createServerClient as createSsrClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { COOKIE_DO_APARELHO, deviceHeaders } from "@/lib/device";

/** Cliente do Supabase para código que roda no servidor (usa a sessão do usuário nos cookies). */
export async function createServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  return createSsrClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // O banco confere de que aparelho vem cada chamada (R24).
      global: { headers: deviceHeaders(cookieStore.get(COOKIE_DO_APARELHO)?.value) },
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Chamado de um componente de servidor: o middleware renova a sessão.
          }
        },
      },
    },
  );
}

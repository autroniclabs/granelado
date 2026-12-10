import { createBrowserClient as createSsrBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deviceHeaders, getDeviceCode } from "@/lib/device";

/** Cliente do Supabase para código que roda no navegador. */
export function createBrowserClient(): SupabaseClient {
  return createSsrBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    // O banco confere de que aparelho vem cada chamada (R24).
    { global: { headers: deviceHeaders(getDeviceCode()) } },
  );
}

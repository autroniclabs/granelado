import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui/Alert";

/** Para quem gerencia acesso: aparelhos esperando aprovação e avisos novos, no topo das telas da loja. */
export default async function AvisosDeAcesso() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_access" });
  if (!pode) return null;
  const [{ data: fila }, { data: avisos }] = await Promise.all([supabase.rpc("list_pending_devices"), supabase.rpc("list_access_alerts")]);
  const pendentes = Array.isArray(fila) ? fila.length : 0;
  const novos = Array.isArray(avisos) ? avisos.filter((a: { seen_at: string | null }) => !a.seen_at).length : 0;
  if (pendentes === 0 && novos === 0) return null;
  return (
    <div className="px-3 pt-3 sm:px-5">
      <Alert tom="info">
        {pendentes > 0 && <>{pendentes} {pendentes === 1 ? "aparelho espera" : "aparelhos esperam"} a sua aprovação. </>}
        {novos > 0 && <>{novos} {novos === 1 ? "aviso novo" : "avisos novos"} de acesso. </>}
        <Link href="/aparelhos" className="font-semibold underline">Ver aparelhos</Link>
      </Alert>
    </div>
  );
}

/** Item "Aparelhos" do menu, com o número de pendências. Não aparece para quem não gerencia acesso. */
export async function LinkAparelhos() {
  const supabase = await createServerClient();
  const { data: pode } = await supabase.rpc("has_permission", { p_key: "manage_access" });
  if (!pode) return null;
  const { data: fila } = await supabase.rpc("list_pending_devices");
  const n = Array.isArray(fila) ? fila.length : 0;
  return <Link href="/aparelhos">Aparelhos{n > 0 ? ` (${n})` : ""}</Link>;
}

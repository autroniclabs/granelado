import { createServerClient } from "@/lib/supabase/server";
import { accessState } from "@/lib/access";

/** Aviso visível durante a tolerância (R15): "seu acesso será bloqueado em X dias". */
export default async function GraceBanner() {
  const supabase = await createServerClient();
  const { data } = await supabase.rpc("my_access");
  const linha = Array.isArray(data) ? data[0] : null;
  if (!linha) return null;
  const { state, daysLeft } = accessState(linha.access_until ? new Date(linha.access_until) : null, new Date());
  if (state !== "grace") return null;
  return (
    <div role="alert" style={{ background: "#fff3cd", padding: "0.75rem 1rem", borderBottom: "1px solid #e0c36a" }}>
      Seu acesso será bloqueado em {daysLeft} {daysLeft === 1 ? "dia" : "dias"}. Fale com o dono do sistema para regularizar.
    </div>
  );
}

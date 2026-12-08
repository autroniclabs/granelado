"use client";

import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/browser";

export default function SairBotao() {
  const router = useRouter();
  async function sair() {
    await createBrowserClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }
  return <button type="button" onClick={sair}>Sair</button>;
}

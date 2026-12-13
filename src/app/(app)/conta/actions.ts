"use server";

import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase/server";
import { validarNovaSenha } from "@/lib/senha";

export type ResultadoSenha = { ok: boolean; mensagem: string } | null;

/** Troca a senha de quem está logado. Antes confere a senha atual (contra alguém que pegou o aparelho aberto). */
export async function trocarSenha(_a: ResultadoSenha, f: FormData): Promise<ResultadoSenha> {
  const atual = String(f.get("atual") ?? "");
  const nova = String(f.get("nova") ?? "");
  const confirmacao = String(f.get("confirmacao") ?? "");
  const erro = validarNovaSenha(atual, nova, confirmacao);
  if (erro) return { ok: false, mensagem: erro };

  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user?.email) return { ok: false, mensagem: "Sessão expirada. Entre de novo." };

  // Conferência da senha atual com um cliente à parte (não mexe na sessão de quem está logado).
  const conferencia = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: erroAtual } = await conferencia.auth.signInWithPassword({ email: auth.user.email, password: atual });
  if (erroAtual) return { ok: false, mensagem: "A senha atual está incorreta." };

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) {
    return { ok: false, mensagem: "Não foi possível trocar a senha. Escolha uma senha mais forte e tente de novo." };
  }
  return { ok: true, mensagem: "Senha alterada." };
}

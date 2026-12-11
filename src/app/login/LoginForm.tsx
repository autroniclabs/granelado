"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/browser";
import { destinoInicial } from "@/lib/menu";
import type { UserRole } from "@/lib/permissions";
import { destinoDoAparelho, registrarAparelho } from "@/lib/device";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Logo } from "@/components/ui/Logo";

// Entrada para todos: lojistas, funcionários e o dono da plataforma (mesma tela).
export default function LoginForm() {
  const router = useRouter();
  const supabase = useMemo(() => createBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) {
      setOcupado(false);
      return setErro("E-mail ou senha incorretos.");
    }
    // Aparelho novo fica pendente até o gestor ou o supervisor aprovar (R24).
    const aparelho = await registrarAparelho(supabase);
    if (aparelho !== "ok") {
      router.push(destinoDoAparelho(aparelho));
      router.refresh();
      return;
    }
    // O dono da plataforma vai para o painel geral dele; gestor e supervisor para a gestão geral; vendedor para o pedido e caixa para o caixa.
    const { data: dono } = await supabase.rpc("is_owner");
    let destino = "/gestao";
    if (dono) destino = "/dono";
    else {
      const { data: u } = await supabase.auth.getUser();
      const { data: perfil } = u.user ? await supabase.from("profiles").select("role").eq("user_id", u.user.id).maybeSingle() : { data: null };
      if (perfil) destino = destinoInicial(perfil.role as UserRole);
    }
    router.push(destino);
    router.refresh();
  }

  return (
    <main className="min-h-dvh bg-concreto">
      <div className="fundo-grade bg-chumbo-escuro px-4 pb-24 pt-10">
        <div className="mx-auto flex max-w-md justify-center">
          <Logo tom="escuro" tamanho="lg" />
        </div>
      </div>
      <div className="faixa-aviso h-2" />
      <div className="mx-auto -mt-16 max-w-[28rem] px-4 pb-10">
        <Card>
          <h1 className="mb-4 font-display text-2xl font-black text-chumbo-escuro">Entrar</h1>
          {erro && (
            <div className="mb-4">
              <Alert tom="erro">{erro}</Alert>
            </div>
          )}
          <form onSubmit={entrar} className="flex flex-col gap-4">
            <Field rotulo="E-mail" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Field rotulo="Senha" type="password" required autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
            <Button type="submit" tamanho="lg" cheio disabled={ocupado}>Entrar</Button>
          </form>
          <div className="mt-5 flex flex-col gap-2 text-sm">
            <a href="/primeiro-acesso" className="font-semibold text-laranja-texto underline">Primeiro acesso ou esqueci a senha</a>
            <p className="text-chumbo">
              Ainda não tem loja? <a href="/cadastro" className="font-semibold text-laranja-texto underline">Cadastre-se</a>
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}

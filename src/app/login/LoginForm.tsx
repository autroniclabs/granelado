"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/browser";
import { destinoDoAparelho, registrarAparelho } from "@/lib/device";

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
    // O dono da plataforma não tem loja: vai para o painel dele. Vendedor vai para o pedido, caixa para o caixa.
    const { data: dono } = await supabase.rpc("is_owner");
    let destino = "/usuarios";
    if (dono) destino = "/dono";
    else if ((await supabase.rpc("has_permission", { p_key: "place_order" })).data) destino = "/pedido";
    else if ((await supabase.rpc("has_permission", { p_key: "release_order" })).data) destino = "/caixa";
    router.push(destino);
    router.refresh();
  }

  return (
    <main style={{ maxWidth: 420, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Entrar</h1>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
      <form onSubmit={entrar}>
        <label>
          E-mail
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Senha
          <input type="password" required autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        <button type="submit" disabled={ocupado}>Entrar</button>
      </form>
      <p>
        <a href="/primeiro-acesso">Primeiro acesso ou esqueci a senha</a>
      </p>
      <p>
        Ainda não tem loja? <a href="/cadastro">Cadastre-se</a>
      </p>
    </main>
  );
}

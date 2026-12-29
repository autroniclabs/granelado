"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/browser";
import { destinoDoAparelho, registrarAparelho } from "@/lib/device";
import { Logo } from "@/components/ui/Logo";
import { erroDaPrimeiraSenha } from "@/lib/senha";

type Passo = "email" | "codigo" | "senha" | "pronto";

// Serve para quem foi cadastrado por um gestor (primeiro acesso) e para quem esqueceu a senha:
// e-mail → código de 6 dígitos → nova senha. Só funciona para e-mails que já existem (não cria conta).
export default function PrimeiroAcessoForm() {
  const router = useRouter();
  const supabase = useMemo(() => createBrowserClient(), []);
  const [passo, setPasso] = useState<Passo>("email");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setOcupado(false);
    if (error) return setErro("Não foi possível enviar o código. Confira o e-mail ou fale com o gestor da loja.");
    setPasso("codigo");
  }

  async function confirmarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: codigo.trim(), type: "email" });
    setOcupado(false);
    if (error) return setErro("Código incorreto ou vencido. Confira ou peça um novo código.");
    setPasso("senha");
  }

  async function guardarSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    const erroSenhaDigitada = erroDaPrimeiraSenha(senha, confirmacao);
    if (erroSenhaDigitada) return setErro(erroSenhaDigitada);
    setOcupado(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setOcupado(false);
    if (error) return setErro("Não foi possível guardar a senha. Use uma senha mais forte.");
    // Senha guardada: registra este aparelho. Aparelho novo fica pendente até o gestor ou o supervisor aprovar (R24).
    const aparelho = await registrarAparelho(supabase);
    if (aparelho !== "ok") return router.push(destinoDoAparelho(aparelho));
    setPasso("pronto");
  }

  return (
    <main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm"><div className="mb-5"><Logo /></div>
      <h1>Primeiro acesso</h1>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}

      {passo === "email" && (
        <form onSubmit={enviarCodigo}>
          <p>Use o e-mail que o gestor da loja cadastrou para você (ou o seu, se esqueceu a senha). Enviaremos um código de 6 dígitos.</p>
          <label>
            E-mail
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="submit" disabled={ocupado}>Enviar código</button>
        </form>
      )}

      {passo === "codigo" && (
        <form onSubmit={confirmarCodigo}>
          <p>Digite o código enviado para {email}. Ele vale por 10 minutos. Confira também o spam.</p>
          <label>
            Código
            <input inputMode="numeric" maxLength={6} required value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          </label>
          <button type="submit" disabled={ocupado}>Confirmar</button>
          <button type="button" disabled={ocupado} onClick={enviarCodigo}>Reenviar código</button>
        </form>
      )}

      {passo === "senha" && (
        <form onSubmit={guardarSenha}>
          <label>
            Nova senha (mínimo de 8 caracteres)
            <input type="password" required minLength={8} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
          <label>
            Repita a senha
            <input type="password" required minLength={8} autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
          </label>
          <button type="submit" disabled={ocupado}>Guardar senha</button>
        </form>
      )}

      {passo === "pronto" && (
        <p>Senha guardada! <a href="/login">Entrar</a></p>
      )}
    </main>
  );
}

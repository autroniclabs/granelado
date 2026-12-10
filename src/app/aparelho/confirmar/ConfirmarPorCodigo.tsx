"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/browser";
import { mensagemDeErro } from "@/lib/mensagens";

// O gestor aprova o PRÓPRIO aparelho novo com um código de 6 dígitos enviado ao e-mail dele.
// O banco só aceita se o código foi confirmado nos últimos 10 minutos.
export default function ConfirmarPorCodigo() {
  const router = useRouter();
  const supabase = useMemo(() => createBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, [supabase]);

  async function enviarCodigo(e?: React.FormEvent) {
    e?.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    setOcupado(false);
    if (error) return setErro("Não foi possível enviar o código. Tente de novo em instantes.");
    setEnviado(true);
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: codigo.trim(), type: "email" });
    if (error) {
      setOcupado(false);
      return setErro("Código incorreto ou vencido. Confira ou peça um novo código.");
    }
    const { error: erroBanco } = await supabase.rpc("confirm_device_by_code");
    setOcupado(false);
    if (erroBanco) return setErro(mensagemDeErro(erroBanco.message));
    router.push("/");
    router.refresh();
  }

  if (!email) return <p>Carregando…</p>;

  return (
    <>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
      {!enviado ? (
        <form onSubmit={enviarCodigo}>
          <p>Este aparelho é novo. Para liberá-lo, enviaremos um código de 6 dígitos para {email}.</p>
          <button type="submit" disabled={ocupado}>Enviar código</button>
        </form>
      ) : (
        <form onSubmit={confirmar}>
          <p>Digite o código enviado para {email}. Ele vale por 10 minutos. Confira também o spam.</p>
          <label>
            Código
            <input inputMode="numeric" maxLength={6} required value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          </label>
          <button type="submit" disabled={ocupado}>Confirmar</button>
          <button type="button" disabled={ocupado} onClick={() => enviarCodigo()}>Reenviar código</button>
        </form>
      )}
    </>
  );
}

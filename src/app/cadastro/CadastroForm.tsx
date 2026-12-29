"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { destinoDoAparelho, registrarAparelho } from "@/lib/device";
import { validateCnpj, normalizeCnpj } from "@/lib/cnpj";
import { mensagemDeErro } from "@/lib/mensagens";
import { createBrowserClient } from "@/lib/supabase/browser";
import { Logo } from "@/components/ui/Logo";
import { erroDaPrimeiraSenha } from "@/lib/senha";

type Passo = "email" | "codigo" | "dados" | "pronto";

// Cadastro da loja (R14): 1) e-mail, 2) código de 6 dígitos, 3) dados da loja e senha.
export default function CadastroForm({ convite }: { convite?: { token: string; email: string } }) {
  const router = useRouter();
  const supabase = useMemo(() => createBrowserClient(), []);
  const [passo, setPasso] = useState<Passo>("email");
  const [email, setEmail] = useState(convite?.email ?? "");
  const [codigo, setCodigo] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [celular, setCelular] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [termos, setTermos] = useState(false);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    setOcupado(false);
    if (error) return setErro("Não foi possível enviar o código. Confira o e-mail e tente de novo.");
    setPasso("codigo");
  }

  async function confirmarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: codigo.trim(),
      type: "email",
    });
    setOcupado(false);
    if (error) return setErro("Código incorreto ou vencido. Confira ou peça um novo código.");
    setPasso("dados");
  }

  async function concluir(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (!validateCnpj(cnpj)) return setErro(mensagemDeErro("cnpj_invalido"));
    const erroSenhaDigitada = erroDaPrimeiraSenha(senha, confirmacao);
    if (erroSenhaDigitada) return setErro(erroSenhaDigitada);
    if (!termos) return setErro(mensagemDeErro("aceite_dos_termos_obrigatorio"));
    setOcupado(true);
    const { error: erroSenha } = await supabase.auth.updateUser({ password: senha });
    if (erroSenha) {
      setOcupado(false);
      return setErro("Não foi possível guardar a senha. Use uma senha mais forte.");
    }
    const dados = {
      p_cnpj: normalizeCnpj(cnpj),
      p_company: empresa,
      p_responsible: responsavel,
      p_phone: celular,
      p_accepted_terms: termos,
    };
    const { error } = convite
      ? await supabase.rpc("accept_invite", { p_token: convite.token, ...dados })
      : await supabase.rpc("register_store", dados);
    setOcupado(false);
    if (error) return setErro(mensagemDeErro(error.message));
    // O primeiro aparelho da loja é aprovado sozinho (R24).
    const aparelho = await registrarAparelho(supabase);
    if (aparelho !== "ok") return router.push(destinoDoAparelho(aparelho));
    setPasso("pronto");
  }

  return (
    <main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm"><div className="mb-5"><Logo /></div>
      <h1>Cadastre a sua loja</h1>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}

      {passo === "email" && (
        <form onSubmit={enviarCodigo}>
          <p>Informe o seu e-mail. Enviaremos um código de 6 dígitos para confirmar.</p>
          <label>
            E-mail
            <input type="email" required readOnly={!!convite} value={email} onChange={(e) => setEmail(e.target.value)} />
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

      {passo === "dados" && (
        <form onSubmit={concluir}>
          <label>
            CNPJ
            <input required value={cnpj} onChange={(e) => setCnpj(e.target.value)} />
          </label>
          <label>
            Nome da empresa
            <input required value={empresa} onChange={(e) => setEmpresa(e.target.value)} />
          </label>
          <label>
            Nome do responsável
            <input required value={responsavel} onChange={(e) => setResponsavel(e.target.value)} />
          </label>
          <label>
            Celular do responsável
            <input type="tel" required value={celular} onChange={(e) => setCelular(e.target.value)} />
          </label>
          <label>
            Senha (mínimo de 8 caracteres)
            <input type="password" required minLength={8} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
          <label>
            Repita a senha
            <input type="password" required minLength={8} autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
          </label>
          <label>
            <input type="checkbox" checked={termos} onChange={(e) => setTermos(e.target.checked)} /> Li e aceito os{" "}
            <a href="/termos">termos de uso</a>
          </label>
          <button type="submit" disabled={ocupado}>Concluir cadastro</button>
        </form>
      )}

      {passo === "pronto" && (
        <p>Loja cadastrada! {convite ? "Seu acesso de parceiro já está liberado." : "Você tem 21 dias de teste."} <a href="/login">Entrar</a></p>
      )}
    </main>
  );
}

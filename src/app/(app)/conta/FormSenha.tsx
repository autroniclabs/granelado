"use client";

import { useActionState } from "react";
import { trocarSenha, type ResultadoSenha } from "./actions";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export default function FormSenha() {
  const [r, acao, ocupado] = useActionState<ResultadoSenha, FormData>(trocarSenha, null);
  return (
    <form action={acao} className="flex max-w-md flex-col gap-4">
      {r && <Alert tom={r.ok ? "ok" : "erro"}>{r.mensagem}</Alert>}
      <Field rotulo="Senha atual" type="password" name="atual" required autoComplete="current-password" />
      <Field rotulo="Nova senha" type="password" name="nova" required minLength={8} autoComplete="new-password" dica="Pelo menos 8 caracteres." />
      <Field rotulo="Repita a nova senha" type="password" name="confirmacao" required minLength={8} autoComplete="new-password" />
      <Button type="submit" disabled={ocupado}>Alterar senha</Button>
    </form>
  );
}

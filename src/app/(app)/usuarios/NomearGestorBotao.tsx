"use client";

import { useActionState } from "react";
import { nomearGestor, type Resultado } from "./actions";

export default function NomearGestorBotao({ usuario, nome }: { usuario: string; nome: string }) {
  const [r, enviar, ocupado] = useActionState<Resultado, FormData>(nomearGestor, null);
  return (
    <form
      action={enviar}
      onSubmit={(e) => {
        if (!window.confirm(`Nomear ${nome} como gestor(a)? Ela terá os mesmos poderes que você e só o dono do sistema poderá retirá-los.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="usuario" value={usuario} />
      <button type="submit" disabled={ocupado}>Nomear gestor</button>
      {r && !r.ok && <span role="alert" style={{ color: "#b00020" }}> {r.mensagem}</span>}
    </form>
  );
}

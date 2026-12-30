"use client";

import { useActionState } from "react";
import { cadastrarUsuario, type Resultado } from "./actions";

export default function NovoUsuarioForm() {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(cadastrarUsuario, null);
  return (
    <form action={enviar} className="painel campos">
      <h2>Cadastrar pessoa</h2>
      {resultado && (
        <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "#1b5e20" : "#b00020" }}>
          {resultado.mensagem}
        </p>
      )}
      <label>
        Nome
        <input name="nome" required />
      </label>
      <label>
        E-mail
        <input name="email" type="email" required />
      </label>
      <label>
        Celular
        <input name="celular" type="tel" required />
      </label>
      <label>
        Nível
        <select name="nivel" defaultValue="seller">
          <option value="seller">Vendedor</option>
          <option value="cashier">Caixa</option>
          <option value="supervisor">Supervisor</option>
        </select>
      </label>
      <button type="submit" disabled={ocupado}>Cadastrar</button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { excluirGestor, pedirMinhaExclusao, type Resultado } from "./actions";

export function ExcluirGestorBotao({ usuario, nome }: { usuario: string; nome: string }) {
  const [r, enviar, ocupado] = useActionState<Resultado, FormData>(excluirGestor, null);
  return (
    <form action={enviar} onSubmit={(e) => { if (!window.confirm(`Excluir o gestor ${nome}? A pessoa fica inativa.`)) e.preventDefault(); }}>
      <input type="hidden" name="usuario" value={usuario} />
      <button type="submit" disabled={ocupado}>Excluir gestor</button>
      {r && !r.ok && <span role="alert" style={{ color: "#b00020" }}> {r.mensagem}</span>}
    </form>
  );
}

/** O gestor pede a própria exclusão. O gestor principal precisa escolher quem assume no lugar dele. */
export function PedirMinhaExclusao({ principal, candidatos }: { principal: boolean; candidatos: { user_id: string; label: string }[] }) {
  const [r, enviar, ocupado] = useActionState<Resultado, FormData>(pedirMinhaExclusao, null);
  return (
    <section>
      <h2>Sair da gestão</h2>
      <p>
        {principal
          ? "Você é o gestor principal. Para sair, indique quem assume o seu lugar. Essa pessoa vira o gestor principal."
          : "Você deixa de ser gestor e a sua conta é encerrada."}
      </p>
      <form action={enviar} onSubmit={(e) => { if (!window.confirm("Pedir a sua exclusão? Você será desligado(a) do sistema.")) e.preventDefault(); }}>
        {principal && (
          <label>Quem assume
            <select name="sucessor" required defaultValue="">
              <option value="" disabled>Escolha…</option>
              {candidatos.map((c) => <option key={c.user_id} value={c.user_id}>{c.label}</option>)}
            </select>
          </label>
        )}
        <button type="submit" disabled={ocupado}>Pedir minha exclusão</button>
        {r && !r.ok && <p role="alert" style={{ color: "#b00020" }}>{r.mensagem}</p>}
      </form>
    </section>
  );
}

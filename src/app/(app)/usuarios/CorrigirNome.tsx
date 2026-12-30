"use client";

import { useActionState, useState } from "react";
import { corrigirNome, type Resultado } from "./actions";

/** Botão que abre o campo para o gestor corrigir o nome de uma pessoa. */
export function CorrigirNome({ usuario, nome }: { usuario: string; nome: string }) {
  const [aberto, setAberto] = useState(false);
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(async (anterior, dados) => {
    const r = await corrigirNome(anterior, dados);
    if (r?.ok) setAberto(false);
    return r;
  }, null);
  return (
    <div>
      {aberto ? (
        <form action={enviar}>
          <input type="hidden" name="usuario" value={usuario} />
          <label>
            Nome <input type="text" name="nome" required maxLength={80} defaultValue={nome} autoComplete="off" autoFocus />
          </label>
          <button type="submit" disabled={ocupado}>Salvar nome</button>
          <button type="button" disabled={ocupado} onClick={() => setAberto(false)}>Cancelar</button>
        </form>
      ) : (
        <button type="button" aria-label={`Corrigir nome de ${nome}`} onClick={() => setAberto(true)}>Corrigir nome</button>
      )}
      {resultado && (aberto ? !resultado.ok : resultado.ok) && (
        <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "#1b5e20" : "#b00020" }}>{resultado.mensagem}</p>
      )}
    </div>
  );
}

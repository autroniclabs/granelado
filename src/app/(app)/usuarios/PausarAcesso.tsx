"use client";

import { useActionState } from "react";
import { liberarPausa, pausarAcesso, type Resultado } from "./actions";

/** Pausa o acesso de uma pessoa agora (pede o motivo) ou tira a pausa. Gestor e supervisor. */
export function PausarAcesso({ usuario, nome, pausado }: { usuario: string; nome: string; pausado: boolean }) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(pausado ? liberarPausa : pausarAcesso, null);
  return (
    <details>
      <summary>{pausado ? "Liberar pausa" : "Pausar acesso"}</summary>
      <form action={enviar}>
        <input type="hidden" name="usuario" value={usuario} />
        {pausado ? (
          <p>{nome} volta a acessar o sistema na próxima ação.</p>
        ) : (
          <label>
            Motivo <input type="text" name="motivo" required placeholder="saiu para um assunto particular…" />
          </label>
        )}
        <button type="submit" disabled={ocupado}>{pausado ? "Liberar" : "Pausar"}</button>
        {resultado && <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "inherit" : "#b00020" }}>{resultado.mensagem}</p>}
      </form>
    </details>
  );
}

"use client";

import { useActionState } from "react";
import { decidirAparelho, revogarAparelho, type Resultado } from "./actions";

function Retorno({ resultado }: { resultado: Resultado }) {
  if (!resultado) return null;
  return (
    <span role={resultado.ok ? "status" : "alert"} style={{ marginLeft: "0.5rem", color: resultado.ok ? "inherit" : "#b00020" }}>
      {resultado.mensagem}
    </span>
  );
}

/** "Aprovar" e "Recusar" de um aparelho na fila. */
export function DecidirAparelho({ aparelho }: { aparelho: string }) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(decidirAparelho, null);
  return (
    <form action={enviar}>
      <input type="hidden" name="aparelho" value={aparelho} />
      <button type="submit" name="decisao" value="aprovar" disabled={ocupado}>Aprovar</button>{" "}
      <button type="submit" name="decisao" value="recusar" disabled={ocupado}>Recusar</button>
      <Retorno resultado={resultado} />
    </form>
  );
}

/** "Revogar" de um aparelho já aprovado. */
export function RevogarAparelho({ aparelho }: { aparelho: string }) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(revogarAparelho, null);
  return (
    <form action={enviar}>
      <input type="hidden" name="aparelho" value={aparelho} />
      <button type="submit" disabled={ocupado}>Revogar</button>
      <Retorno resultado={resultado} />
    </form>
  );
}

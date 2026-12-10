"use client";

import { useActionState } from "react";
import { FUSOS_DO_BRASIL } from "@/lib/fusos";
import { salvarFuso, type Resultado } from "./actions";

/** Fuso horário da loja: os horários do expediente e das escalas valem neste fuso. */
export default function FormFuso({ fuso }: { fuso: string }) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(salvarFuso, null);
  const conhecido = FUSOS_DO_BRASIL.some((f) => f.valor === fuso);
  return (
    <form action={enviar}>
      <label>
        Fuso horário da loja{" "}
        <select name="fuso" defaultValue={fuso}>
          {!conhecido && <option value={fuso}>{fuso}</option>}
          {FUSOS_DO_BRASIL.map((f) => (
            <option key={f.valor} value={f.valor}>{f.nome}</option>
          ))}
        </select>
      </label>{" "}
      <button type="submit" disabled={ocupado}>Salvar fuso</button>
      {resultado && (
        <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "inherit" : "#b00020" }}>{resultado.mensagem}</p>
      )}
    </form>
  );
}

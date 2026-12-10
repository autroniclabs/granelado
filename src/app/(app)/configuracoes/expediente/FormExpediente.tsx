"use client";

import { useActionState } from "react";
import { DIAS_DA_SEMANA } from "@/lib/diasDaSemana";
import { FUSOS_DO_BRASIL } from "@/lib/fusos";
import { salvarExpediente, salvarFuso, type Resultado } from "./actions";

type Props = { dias: number[]; abre: string; fecha: string };

/** Fuso horário da loja: os horários do expediente e das escalas valem neste fuso. */
export function FormFuso({ fuso }: { fuso: string }) {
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

export default function FormExpediente({ dias, abre, fecha }: Props) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(salvarExpediente, null);
  return (
    <form action={enviar}>
      <fieldset>
        <legend>Dias em que a loja funciona</legend>
        {DIAS_DA_SEMANA.map((d) => (
          <label key={d.valor} style={{ marginRight: "0.75rem" }}>
            <input type="checkbox" name="dias" value={d.valor} defaultChecked={dias.includes(d.valor)} /> {d.curto}
          </label>
        ))}
      </fieldset>
      <p>
        <label>
          Abre às <input type="time" name="abre" defaultValue={abre} />
        </label>{" "}
        <label>
          Fecha às <input type="time" name="fecha" defaultValue={fecha} />
        </label>
      </p>
      <p>Deixe tudo em branco para a loja funcionar sem restrição de horário.</p>
      <button type="submit" disabled={ocupado}>Salvar expediente</button>
      {resultado && (
        <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "inherit" : "#b00020" }}>
          {resultado.mensagem}
        </p>
      )}
    </form>
  );
}

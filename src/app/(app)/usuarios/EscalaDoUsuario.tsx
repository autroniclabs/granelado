"use client";

import { useActionState } from "react";
import { DIAS_DA_SEMANA } from "@/lib/diasDaSemana";
import { definirEscala, liberarTemporariamente, type Resultado } from "./actions";

type Escala = { dias: number[]; inicio: string; fim: string };

/** Escala da pessoa (só o gestor edita). */
export function EscalaDaPessoa({ usuario, nome, atual }: { usuario: string; nome: string; atual: Escala | null }) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(definirEscala, null);
  return (
    <details>
      <summary>Escala</summary>
      <form action={enviar}>
        <input type="hidden" name="usuario" value={usuario} />
        <fieldset>
          <legend>Escala de {nome}</legend>
          {DIAS_DA_SEMANA.map((d) => (
            <label key={d.valor} style={{ marginRight: "0.5rem" }}>
              <input type="checkbox" name="dias" value={d.valor} defaultChecked={atual?.dias.includes(d.valor) ?? false} /> {d.curto}
            </label>
          ))}
        </fieldset>
        <label>
          Das <input type="time" name="inicio" defaultValue={atual?.inicio ?? ""} />
        </label>{" "}
        <label>
          às <input type="time" name="fim" defaultValue={atual?.fim ?? ""} />
        </label>
        <p>Tudo em branco remove a escala (a pessoa segue o expediente da loja).</p>
        <button type="submit" disabled={ocupado}>Salvar escala</button>
        {resultado && <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "inherit" : "#b00020" }}>{resultado.mensagem}</p>}
      </form>
    </details>
  );
}

/** Liberação temporária fora da escala (gestor e supervisor). */
export function LiberarForaDaEscala({ usuario, nome }: { usuario: string; nome: string }) {
  const [resultado, enviar, ocupado] = useActionState<Resultado, FormData>(liberarTemporariamente, null);
  return (
    <details>
      <summary>Liberar agora</summary>
      <form action={enviar}>
        <input type="hidden" name="usuario" value={usuario} />
        <p>Libera {nome} fora da escala, por pouco tempo.</p>
        <label>
          Por quantas horas (1 a 24){" "}
          <input type="number" name="horas" min={1} max={24} defaultValue={2} required />
        </label>
        <label>
          Motivo <input type="text" name="motivo" required placeholder="inventário, hora extra…" />
        </label>
        <button type="submit" disabled={ocupado}>Liberar</button>
        {resultado && <p role={resultado.ok ? "status" : "alert"} style={{ color: resultado.ok ? "inherit" : "#b00020" }}>{resultado.mensagem}</p>}
      </form>
    </details>
  );
}

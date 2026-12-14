"use client";

import { useState } from "react";
import { registrarReimpressao } from "./actions";

// Na reimpressão, o registro no log vem antes de abrir a impressão; na primeira impressão só imprime.
export default function ImprimirBotao({ groupId, reimpressao }: { groupId: string; reimpressao: boolean }) {
  const [erro, setErro] = useState("");

  async function imprimir() {
    setErro("");
    if (reimpressao) {
      const r = await registrarReimpressao(groupId);
      if (!r.ok) return setErro(r.mensagem);
    }
    window.print();
  }

  return (
    <>
      <button type="button" onClick={imprimir}>Imprimir</button>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
    </>
  );
}

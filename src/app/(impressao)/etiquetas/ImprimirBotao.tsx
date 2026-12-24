"use client";

import { useState } from "react";
import { Field } from "@/components/ui/Field";
import { registrarReimpressao } from "./actions";

/**
 * Na reimpressão, o registro no log (com o motivo) vem antes de abrir a impressão; na primeira
 * impressão só imprime. Devolve a mensagem de erro, ou vazio quando imprimiu.
 */
export async function imprimirEtiquetas({ reimpressao, motivo, registrar, imprimir }: {
  reimpressao: boolean;
  motivo: string;
  registrar: (motivo: string) => Promise<{ ok: boolean; mensagem: string }>;
  imprimir: () => void;
}): Promise<string> {
  if (reimpressao) {
    if (!motivo.trim()) return "Informe o motivo da reimpressão.";
    const r = await registrar(motivo.trim());
    if (!r.ok) return r.mensagem;
  }
  imprimir();
  return "";
}

export default function ImprimirBotao({ groupId, reimpressao }: { groupId: string; reimpressao: boolean }) {
  const [erro, setErro] = useState("");
  const [motivo, setMotivo] = useState("");

  async function imprimir() {
    setErro("");
    setErro(await imprimirEtiquetas({
      reimpressao,
      motivo,
      registrar: (m) => registrarReimpressao(groupId, m),
      imprimir: () => window.print(),
    }));
  }

  return (
    <>
      {reimpressao && (
        <div className="mb-3 max-w-md">
          <Field rotulo="Motivo da reimpressão" required maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
      )}
      <button type="button" onClick={imprimir}>Imprimir</button>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
    </>
  );
}

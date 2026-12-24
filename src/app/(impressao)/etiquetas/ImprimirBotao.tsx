"use client";

import { useRef, useState } from "react";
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

/**
 * imprimirEtiquetas com trava contra o segundo clique (a trava vale antes de a tela redesenhar o
 * botão desabilitado). Devolve nulo quando o clique foi ignorado.
 */
export async function imprimirUmaVez(
  trava: { current: boolean },
  enviando: (v: boolean) => void,
  passos: Parameters<typeof imprimirEtiquetas>[0],
): Promise<string | null> {
  if (trava.current) return null;
  trava.current = true;
  enviando(true);
  try {
    return await imprimirEtiquetas(passos);
  } catch {
    return "Não foi possível registrar. Tente de novo.";
  } finally {
    trava.current = false;
    enviando(false);
  }
}

export default function ImprimirBotao({ groupId, reimpressao }: { groupId: string; reimpressao: boolean }) {
  const [erro, setErro] = useState("");
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const trava = useRef(false);

  async function imprimir() {
    setErro("");
    const mensagem = await imprimirUmaVez(trava, setEnviando, {
      reimpressao,
      motivo,
      registrar: (m) => registrarReimpressao(groupId, m),
      imprimir: () => window.print(),
    });
    if (mensagem !== null) setErro(mensagem);
  }

  return (
    <>
      {reimpressao && (
        <div className="mb-3 max-w-md">
          <Field rotulo="Motivo da reimpressão" required maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
      )}
      <button type="button" onClick={imprimir} disabled={enviando}>Imprimir</button>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
    </>
  );
}

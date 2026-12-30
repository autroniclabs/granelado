"use client";

import { useActionState, useState, useTransition } from "react";
import QrScanner from "@/components/QrScanner";
import { Diferenca } from "@/components/ui/Diferenca";
import { encerrarAuditoria, registrarContagem, type ResultadoAuditoria, type ResultadoContagem } from "../actions";

/** Leitura da etiqueta + quantidade encontrada. Mostra a diferença na hora; nada aqui muda o saldo. */
export default function Contagem({ auditoria }: { auditoria: string }) {
  const [codigo, setCodigo] = useState<number | null>(null);
  const [qtd, setQtd] = useState("");
  const [resultado, setResultado] = useState<ResultadoContagem>(null);
  const [ocupado, iniciar] = useTransition();
  const [rEncerrar, encerrar, ocupadoE] = useActionState<ResultadoAuditoria, FormData>(encerrarAuditoria, null);

  function gravar(e: React.FormEvent) {
    e.preventDefault();
    if (codigo === null) return;
    iniciar(async () => {
      const r = await registrarContagem(auditoria, codigo, qtd);
      setResultado(r);
      if (r?.ok) {
        setCodigo(null);
        setQtd("");
      }
    });
  }

  return (
    <div>
      {codigo === null ? (
        <QrScanner onCode={(c) => { setResultado(null); setCodigo(c); }} />
      ) : (
        <form onSubmit={gravar}>
          <p>Etiqueta <strong>{codigo}</strong></p>
          <label>
            Quantidade realmente encontrada
            <input inputMode="numeric" pattern="[0-9]+" value={qtd} onChange={(e) => setQtd(e.target.value)} required autoFocus />
          </label>
          <button type="submit" disabled={ocupado}>Registrar contagem</button>
          <button type="button" onClick={() => setCodigo(null)}>Ler outra etiqueta</button>
        </form>
      )}

      {resultado && !resultado.ok && <p role="alert" style={{ color: "#b00020" }}>{resultado.mensagem}</p>}
      {resultado?.ok && (
        <div role="status">
          <p>
            Etiqueta {resultado.code}: encontrado {resultado.counted}. Diferença em relação ao sistema:{" "}
            {resultado.difference === 0 ? <strong>0</strong> : <Diferenca valor={resultado.difference} />}
          </p>
          {resultado.movedSinceRead && <p role="alert">Houve movimentação deste grupo depois da leitura anterior. Confira a diferença.</p>}
        </div>
      )}

      <form action={encerrar}>
        <input type="hidden" name="auditoria" value={auditoria} />
        <button type="submit" disabled={ocupadoE}>Encerrar auditoria</button>
        {rEncerrar && !rEncerrar.ok && <p role="alert" style={{ color: "#b00020" }}>{rEncerrar.mensagem}</p>}
      </form>
    </div>
  );
}

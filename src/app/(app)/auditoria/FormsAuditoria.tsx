"use client";

import { useActionState, useState, useTransition } from "react";
import { Diferenca } from "@/components/ui/Diferenca";
import { abrirAuditoria, verificarConsistencia, type ResultadoAuditoria, type ResultadoConsistencia } from "./actions";

export function AbrirAuditoria({ produtos }: { produtos: { id: string; name: string }[] }) {
  const [r, enviar, ocupado] = useActionState<ResultadoAuditoria, FormData>(abrirAuditoria, null);
  return (
    <form action={enviar}>
      <label>
        O que auditar
        <select name="produto" defaultValue="">
          <option value="">Todos os produtos</option>
          {produtos.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <button type="submit" disabled={ocupado}>Abrir auditoria</button>
      {r && !r.ok && <p role="alert" style={{ color: "#b00020" }}>{r.mensagem}</p>}
    </form>
  );
}

export function VerificarConsistencia() {
  const [r, setR] = useState<ResultadoConsistencia>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div>
      <button type="button" disabled={ocupado} onClick={() => iniciar(async () => setR(await verificarConsistencia()))}>
        Verificar consistência
      </button>
      {r && (
        <div role={r.ok ? "status" : "alert"} style={{ color: r.ok ? undefined : "#b00020" }}>
          <p>{r.mensagem}</p>
          {r.divergencias.length > 0 && (
            <>
              <table>
                <thead><tr><th>Etiqueta</th><th>Produto</th><th>Saldo guardado</th><th>Soma dos movimentos</th><th>Diferença</th></tr></thead>
                <tbody>
                  {r.divergencias.map((d) => (
                    <tr key={d.code}>
                      <td>{d.code}</td><td>{d.product_name}</td><td>{d.balance}</td><td>{d.movements_sum}</td><td><Diferenca valor={d.difference} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>Nada foi corrigido. Se for preciso acertar, use baixa, inclusão, exclusão ou substituição no Estoque.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useActionState, useEffect } from "react";
import { Ajuda } from "@/components/ui/Ajuda";
import {
  darBaixa,
  excluirGrupo,
  incluirGrupo,
  substituirEtiqueta,
  type ResultadoEstoque,
} from "./actions";

const urlDaEtiqueta = (r: NonNullable<ResultadoEstoque>) => `/etiquetas/${r.etiquetaDe}?copies=${r.copias ?? 1}`;

// Quando a operação gera etiqueta nova, abre a página de impressão dela em uma nova aba.
function useAbrirEtiqueta(r: ResultadoEstoque) {
  useEffect(() => {
    if (r?.ok && r.etiquetaDe) window.open(urlDaEtiqueta(r), "_blank");
  }, [r]);
}

function Mensagem({ r }: { r: ResultadoEstoque }) {
  if (!r) return null;
  return (
    <p role={r.ok ? "status" : "alert"} style={{ color: r.ok ? "#1b5e20" : "#b00020" }}>{r.mensagem}{" "}
      {r.ok && r.etiquetaDe && <a href={urlDaEtiqueta(r)} target="_blank" rel="noopener">Abrir etiquetas</a>}
    </p>
  );
}

export function FormIncluir({ produto, unidade }: { produto: string; unidade: string }) {
  const [r, enviar, ocupado] = useActionState<ResultadoEstoque, FormData>(incluirGrupo, null);
  useAbrirEtiqueta(r);
  return (
    <details>
      <summary>Incluir no estoque fracionado</summary>
      <form action={enviar}>
        <input type="hidden" name="produto" value={produto} />
        <div>
          <div className="flex items-center">
            <label htmlFor="quantidade-incluir" className="!mb-0">Total de unidades a incluir ({unidade})</label>
            <Ajuda texto={`Digite o total na unidade de venda do produto (${unidade}). O sistema não faz conta por você. Exemplo: chegaram 3 barras de 6 m cada, então digite 18.`} />
          </div>
          <input id="quantidade-incluir" name="quantidade" inputMode="numeric" pattern="[0-9]+" title="Somente número inteiro" required />
        </div>
        <label>
          Motivo
          <input name="motivo" required placeholder="ex.: disponibilização para fracionamento" />
        </label>
        <button type="submit" disabled={ocupado}>Incluir e imprimir etiquetas</button>
        <Mensagem r={r} />
      </form>
    </details>
  );
}

export function AcoesDoGrupo({ grupo, unidade, podeAjustar, podeReimprimir }: {
  grupo: string; unidade: string; podeAjustar: boolean; podeReimprimir: boolean;
}) {
  const [rBaixa, baixa, ocB] = useActionState<ResultadoEstoque, FormData>(darBaixa, null);
  const [rExcluir, excluir, ocE] = useActionState<ResultadoEstoque, FormData>(excluirGrupo, null);
  const [rSubst, substituir, ocS] = useActionState<ResultadoEstoque, FormData>(substituirEtiqueta, null);
  useAbrirEtiqueta(rSubst);

  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-2 text-sm [&_details[open]]:w-full [&_form]:mt-2">
      {podeReimprimir && <a href={`/etiquetas/${grupo}?reimpressao=1`} target="_blank" rel="noopener">Reimprimir etiqueta</a>}
      {podeAjustar && (
        <>
          <details>
            <summary>Dar baixa</summary>
            <form action={baixa}>
              <input type="hidden" name="grupo" value={grupo} />
              <input name="quantidade" inputMode="numeric" pattern="[0-9]+" placeholder={`Quantidade (${unidade})`} required />
              <input name="motivo" placeholder="Motivo (obrigatório)" required />
              <button type="submit" disabled={ocB}>Confirmar baixa</button>
              <Mensagem r={rBaixa} />
            </form>
          </details>
          <details>
            <summary>Excluir grupo</summary>
            <form action={excluir}>
              <input type="hidden" name="grupo" value={grupo} />
              <input name="motivo" placeholder="Motivo (obrigatório)" required />
              <button type="submit" disabled={ocE}>Confirmar exclusão</button>
              <Mensagem r={rExcluir} />
            </form>
          </details>
          <details>
            <summary>Substituir etiqueta (extraviada)</summary>
            <form action={substituir}>
              <input type="hidden" name="grupo" value={grupo} />
              <input name="motivo" placeholder="Motivo (obrigatório)" required />
              <button type="submit" disabled={ocS}>Confirmar substituição</button>
              <Mensagem r={rSubst} />
            </form>
          </details>
        </>
      )}
    </div>
  );
}

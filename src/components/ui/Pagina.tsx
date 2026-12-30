import type { ReactNode } from "react";
import { CORES } from "./cores";
import { Icone, type NomeDoIcone } from "./Icone";

export function Selo({ icone }: { icone: NomeDoIcone }) {
  return (
    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${CORES[icone].selo}`}>
      <Icone nome={icone} className="size-6" />
    </span>
  );
}

/** Título de uma tela: ícone na cor do assunto, título, uma linha de explicação e, à direita, a ação principal. */
export function TituloDaPagina({ icone, titulo, sub, children }: { icone: NomeDoIcone; titulo: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <Selo icone={icone} />
      <div>
        <h1 className="!mb-0">{titulo}</h1>
        {sub ? <p className="!mb-0 text-tinta/70">{sub}</p> : null}
      </div>
      {children ? <div className="ml-auto">{children}</div> : null}
    </div>
  );
}

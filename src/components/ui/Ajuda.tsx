import { useId } from "react";

/** Um "?" que mostra uma explicação ao passar o mouse (ou ao tocar/focar com o teclado). */
export function Ajuda({ texto }: { texto: string }) {
  const id = useId();
  return (
    <span className="group relative ml-2 inline-flex align-middle">
      <span
        tabIndex={0}
        role="img"
        aria-label="Ajuda"
        aria-describedby={id}
        className="inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full bg-chumbo text-xs font-bold text-white"
      >?</span>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-20 mt-2 hidden w-64 max-w-[80vw] rounded-lg bg-chumbo-escuro p-3 text-sm font-normal normal-case text-white shadow-lg group-hover:block group-focus-within:block"
      >{texto}</span>
    </span>
  );
}

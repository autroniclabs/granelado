/** Anel grosso laranja, com um trecho escuro, girando rápido (meio segundo por volta), para mostrar que algo está carregando. O texto só é lido por leitor de tela. */
export function Spinner({ texto = "Carregando…", className = "" }: { texto?: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center ${className}`}>
      <span
        aria-hidden="true"
        className="inline-block size-6 animate-spin rounded-full border-4 border-laranja border-t-chumbo-escuro [animation-duration:0.5s] motion-reduce:animate-none"
      />
      <span className="sr-only">{texto}</span>
    </span>
  );
}

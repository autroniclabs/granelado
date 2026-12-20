/** Círculo girando, para mostrar que algo está carregando. O texto só é lido por leitor de tela. */
export function Spinner({ texto = "Carregando…", className = "" }: { texto?: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center ${className}`}>
      <span
        aria-hidden="true"
        className="inline-block size-5 animate-spin rounded-full border-2 border-chumbo/20 border-t-laranja motion-reduce:animate-none"
      />
      <span className="sr-only">{texto}</span>
    </span>
  );
}

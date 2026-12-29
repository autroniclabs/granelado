type LogoProps = {
  /** "claro": nome escuro, para fundo claro. "escuro": nome branco, para fundo chumbo. */
  tom?: "claro" | "escuro";
  tamanho?: "md" | "lg";
};

/** Logomarca do Granelado: cubo verde e o nome. */
export function Logo({ tom = "claro", tamanho = "md" }: LogoProps) {
  const grande = tamanho === "lg";
  const caixa = grande ? "h-14 w-14" : "h-10 w-10";
  const nome = grande ? "text-3xl" : "text-2xl";
  const cor = tom === "escuro" ? "text-white" : "text-tinta";
  return (
    <span className="inline-flex items-center gap-3" aria-label="Granelado" role="img">
      <svg className={`${caixa} shrink-0 ${tom === "escuro" ? "rounded-lg bg-white p-1" : ""}`} viewBox="0 0 64 64" aria-hidden="true">
        <path fill="#1E9C7A" d="M32 3 57 17.5 32 32 7 17.5z"/>
        <path fill="#0F6B55" d="M5 21 30.5 35.7V62L5 47.3z"/>
        <path fill="#138266" d="M33.5 35.7 59 21v10L43 40.2v5.3l8-4.6v-4l8-4.6v15L33.5 62z"/>
      </svg>
      <span className={`font-display ${nome} font-bold tracking-tight ${cor}`} aria-hidden="true">Granelado</span>
    </span>
  );
}

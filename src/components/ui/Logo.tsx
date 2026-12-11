type LogoProps = {
  /** "claro": nome escuro, para fundo claro. "escuro": nome branco, para fundo chumbo. */
  tom?: "claro" | "escuro";
  tamanho?: "md" | "lg";
};

/** Logomarca do Granelado: três quadrados (branco, laranja, amarelo) numa caixa chumbo, mais o nome. */
export function Logo({ tom = "claro", tamanho = "md" }: LogoProps) {
  const grande = tamanho === "lg";
  const caixa = grande ? "h-14 w-14" : "h-11 w-11";
  const icone = grande ? "h-9 w-9" : "h-7 w-7";
  const nome = grande ? "text-3xl" : "text-2xl";
  const cor = tom === "escuro" ? "text-white" : "text-chumbo-escuro";
  return (
    <span className="inline-flex items-center gap-3" aria-label="Granelado" role="img">
      <span className={`${caixa} flex shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#2D3134]`}>
        <svg className={icone} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="17" width="12" height="12" rx="2" fill="#FFFFFF" />
          <rect x="17" y="17" width="12" height="12" rx="2" fill="#F37021" />
          <rect x="10" y="3" width="12" height="12" rx="2" fill="#FFB800" />
        </svg>
      </span>
      <span className={`font-display ${nome} font-black tracking-tight ${cor}`} aria-hidden="true">Granelado</span>
    </span>
  );
}

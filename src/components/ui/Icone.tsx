// Ícones do Granelado em dois tons (desenho próprio, sem biblioteca): [preenchimento suave, traço].
const DESENHOS = {
  inicio: ["M10 22l14-12 14 12v19H10z", "M6 23L24 8l18 15 M10 20v21h28V20 M20 41V29h8v12"],
  pedido: ["M9 12h30l-4 17H14z", "M5 7h5l5 24h21 M12 13h28l-4 15H14 M18 39h.1 M33 39h.1"],
  caixa: ["M9 20h30v20H9z", "M9 20h30v20H9z M14 20V9h20v11 M19 14h10 M16 28h4 M24 28h4 M32 28h1 M16 34h16"],
  estoque: ["M7 27h16v14H7z M25 27h16v14H25z M16 11h16v14H16z", "M7 27h16v14H7z M25 27h16v14H25z M16 11h16v14H16z M22 11v6h4v-6"],
  produtos: ["M8 16l16 8v18L8 34z", "M24 6l16 9v19L24 43 8 34V15z M8 15l16 9 16-9 M24 24v19 M16 10.5l16 9v7"],
  relatorios: ["M11 28h6v12h-6z M21 20h6v20h-6z M31 11h6v29h-6z", "M7 41h35 M11 28h6v13h-6z M21 20h6v21h-6z M31 11h6v30h-6z"],
  auditoria: ["M10 10h22v28H10z", "M10 8h22v18 M10 8v32h13 M15 16h12 M15 23h12 M15 30h6 M33 39a7 7 0 100-14 7 7 0 000 14z M38 37l5 5"],
  usuarios: ["M18 23a8 8 0 100-16 8 8 0 000 16z M5 41c0-9 6-13 13-13s13 4 13 13z", "M18 23a8 8 0 100-16 8 8 0 000 16z M5 41c0-9 6-13 13-13s13 4 13 13 M31 9a7 7 0 010 13 M36 29c5 2 7 6 7 12"],
  aparelhos: ["M6 10h29v20H6z", "M27 34H6V10h29v7 M13 41h13 M19 34v7 M30 21h12v20H30z M35 36h2"],
  configuracoes: ["M24 30a6 6 0 100-12 6 6 0 000 12z", "M21 5h6l1 5 4 2 5-3 4 5-3 4 1 4 5 2-1 6-5 1-2 4 2 5-5 4-4-3-4 1-2 5-6-1-1-5-4-2-5 2-3-5 3-4-1-4-5-2 1-6 5-1 2-4-2-5 5-4 4 3 4-1z M24 30a6 6 0 100-12 6 6 0 000 12z"],
  menu: ["", "M8 12h32 M8 24h32 M8 36h32"],
} as const;

export type NomeDoIcone = keyof typeof DESENHOS;

export function Icone({ nome, className = "size-5" }: { nome: NomeDoIcone; className?: string }) {
  const [cheio, traco] = DESENHOS[nome];
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {cheio ? <path d={cheio} fill="currentColor" opacity="0.25" /> : null}
      <path d={traco} stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

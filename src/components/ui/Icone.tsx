// Ícones de traço do Granelado (desenho próprio, sem biblioteca).
const DESENHOS = {
  inicio: "M4 11l8-7 8 7v9H4z M10 20v-6h4v6",
  pedido: "M3 4h2l2 11h11l2-8H6 M9 20h.01 M17 20h.01",
  caixa: "M4 7h16v12H4z M4 7l12-3v3 M15 13h5",
  estoque: "M8 4h8v7H8z M3 12h8v8H3z M13 12h8v8h-8z",
  produtos: "M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9",
  relatorios: "M4 20V4 M4 20h16 M8 16v-4 M12 16V8 M16 16v-6",
  auditoria: "M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4 M8 8v8 M12 8v8 M16 8v8",
  usuarios: "M9 11a4 4 0 100-8 4 4 0 000 8z M2 21c0-4 3-6 7-6s7 2 7 6 M17 4a4 4 0 010 7 M18 15c3 .5 4 3 4 6",
  aparelhos: "M3 5h12v10H3z M7 19h5 M17 9h4v11h-4z",
  configuracoes: "M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 7a2 2 0 11-4 0 2 2 0 014 0z M10 17a2 2 0 11-4 0 2 2 0 014 0z",
  menu: "M4 6h16 M4 12h16 M4 18h16",
} as const;

export type NomeDoIcone = keyof typeof DESENHOS;

export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="size-5 shrink-0 fill-none stroke-current stroke-[1.8]" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={DESENHOS[nome]} />
    </svg>
  );
}

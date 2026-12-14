// Telas de impressão: sem menu e sem avisos, para que nada além da etiqueta apareça na página e no papel.
export default function ImpressaoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

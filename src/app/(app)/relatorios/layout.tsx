// Atalhos entre os relatórios (a permissão é conferida em cada página e no banco).
export default function RelatoriosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav style={{ display: "flex", gap: "1rem", padding: "0.5rem 1rem", background: "#f5f5f5" }}>
        <a href="/relatorios/movimentacoes">Movimentações</a>
        <a href="/relatorios/fim-de-expediente">Fim de expediente</a>
      </nav>
      {children}
    </>
  );
}

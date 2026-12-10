import Link from "next/link";
import { Suspense } from "react";
import SairBotao from "./SairBotao";
import GraceBanner from "@/components/GraceBanner";
import AvisosDeAcesso, { LinkAparelhos } from "@/components/AvisosDeAcesso";

// Menu das telas da loja. Todos os links aparecem para todos; cada página confere a permissão no banco.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav className="menu-do-app" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", padding: "0.75rem 1rem", borderBottom: "1px solid #ccc" }}>
        <a href="/pedido">Pedido</a>
        <a href="/caixa">Caixa</a>
        <a href="/estoque">Estoque</a>
        <a href="/produtos">Produtos</a>
        <a href="/relatorios/movimentacoes">Relatórios</a>
        <Link href="/auditoria">Auditoria</Link>
        <a href="/usuarios">Usuários</a>
        <Suspense fallback={null}>
          <LinkAparelhos />
        </Suspense>
        <a href="/configuracoes">Configurações</a>
        <SairBotao />
      </nav>
      <Suspense fallback={null}>
        <GraceBanner />
      </Suspense>
      <Suspense fallback={null}>
        <AvisosDeAcesso />
      </Suspense>
      {children}
    </>
  );
}

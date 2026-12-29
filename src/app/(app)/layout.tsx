import { Suspense } from "react";
import GraceBanner from "@/components/GraceBanner";
import AvisosDeAcesso from "@/components/AvisosDeAcesso";
import MenuDoApp, { CabecalhoVazio } from "@/components/ui/MenuDoApp";

// Cabeçalho das telas da loja. O menu mostra só o que a pessoa pode usar; cada página confere a permissão no banco.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start">
      <Suspense fallback={<CabecalhoVazio />}>
        <MenuDoApp />
      </Suspense>
      <div className="min-w-0">
      <Suspense fallback={null}>
        <GraceBanner />
      </Suspense>
      <Suspense fallback={null}>
        <AvisosDeAcesso />
      </Suspense>
      {children}
      </div>
    </div>
  );
}

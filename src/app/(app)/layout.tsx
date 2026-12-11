import { Suspense } from "react";
import GraceBanner from "@/components/GraceBanner";
import AvisosDeAcesso from "@/components/AvisosDeAcesso";
import MenuDoApp, { CabecalhoVazio } from "@/components/ui/MenuDoApp";

// Cabeçalho das telas da loja. O menu mostra só o que a pessoa pode usar; cada página confere a permissão no banco.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<CabecalhoVazio />}>
        <MenuDoApp />
      </Suspense>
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

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { ItemDoMenu } from "@/lib/menu";
import { CORES } from "./cores";
import { Icone, type NomeDoIcone } from "./Icone";
import { Logo } from "./Logo";

type Props = { itens: ItemDoMenu[]; inicio: string; nome: string; sair: ReactNode };

/** Menu à esquerda no computador; no celular, uma barra no topo que abre e fecha. */
export default function MenuLateral({ itens, inicio, nome, sair }: Props) {
  const atual = usePathname();
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);
  const link = (href: string, rotulo: string, icone: NomeDoIcone) => {
    const ativo = atual === href || atual.startsWith(`${href}/`);
    return (
      <li key={href}>
        <Link
          href={href}
          onClick={fechar}
          aria-current={ativo ? "page" : undefined}
          className={`flex min-h-10 items-center gap-3 rounded-lg px-3 hover:no-underline ${ativo ? "bg-white font-bold text-menu" : "text-white/85 hover:bg-white/10"}`}
        >
          <span className={ativo ? "" : CORES[icone].noMenu}>
            <Icone nome={icone} />
          </span>
          {rotulo}
        </Link>
      </li>
    );
  };
  const grupos = [...new Set(itens.map((i) => i.grupo))];
  return (
    <header className="sticky top-0 z-30 flex max-h-screen flex-col bg-menu text-white lg:h-screen">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4">
        <Link href={inicio} onClick={fechar} className="hover:no-underline">
          <Logo tom="escuro" />
        </Link>
        <button type="button" aria-label="Menu" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="!bg-white/10 !px-3 lg:hidden">
          <Icone nome="menu" />
        </button>
      </div>
      <div className={`${aberto ? "flex" : "hidden"} min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 lg:flex`}>
        <nav aria-label="Menu principal">
          {inicio === "/gestao" && <ul className="!m-0 !list-none !p-0">{link("/gestao", "Início", "inicio")}</ul>}
          {grupos.map((g) => (
            <div key={g}>
              <p className="!mb-1 mt-4 px-3 text-sm text-white/60">{g}</p>
              <ul className="!m-0 !list-none !p-0">{itens.filter((i) => i.grupo === g).map((i) => link(i.href, i.rotulo, i.icone))}</ul>
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-white/15 px-3 pt-3 text-sm">
          {nome ? <span className="w-full break-words font-semibold">{nome}</span> : null}
          <Link href="/conta" onClick={fechar} className="!text-white underline">Conta</Link>
          {sair}
        </div>
      </div>
    </header>
  );
}

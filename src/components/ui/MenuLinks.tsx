"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ItemDoMenu } from "@/lib/menu";

export default function MenuLinks({ itens }: { itens: ItemDoMenu[] }) {
  const atual = usePathname();
  return (
    <nav aria-label="Menu principal" className="min-w-0 flex-1 overflow-x-auto">
      <ul className="flex w-max items-center gap-1">
        {itens.map((i) => {
          const ativo = atual === i.href || atual.startsWith(`${i.href}/`);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={ativo ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-lg px-3 font-display font-bold ${
                  ativo ? "bg-chumbo text-white" : "text-chumbo hover:bg-concreto"
                }`}
              >
                {i.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

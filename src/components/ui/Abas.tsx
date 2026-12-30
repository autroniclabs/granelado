import Link from "next/link";

/** Abas entre telas do mesmo assunto (a permissão é conferida em cada página e no banco). */
export function Abas({ rotulo, itens, atual }: { rotulo: string; itens: readonly { href: string; rotulo: string }[]; atual: string }) {
  return (
    <nav aria-label={rotulo} className="mb-4 flex flex-wrap gap-1 border-b border-tinta/10 pb-2">
      {itens.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.href === atual ? "page" : undefined}
          className={`inline-flex min-h-10 items-center rounded-lg px-3 font-display font-bold hover:no-underline ${
            a.href === atual ? "bg-menu text-white" : "text-tinta hover:bg-white"
          }`}
        >
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}

import Link from "next/link";

const ABAS = [
  { href: "/auditoria", rotulo: "Contagens" },
  { href: "/auditoria/registro", rotulo: "Registro de alterações" },
] as const;

// Abas da Auditoria (a permissão é conferida em cada página e no banco).
export function AbasDaAuditoria({ atual }: { atual: (typeof ABAS)[number]["href"] }) {
  return (
    <nav aria-label="Seções da auditoria" className="mb-4 flex flex-wrap gap-1 border-b border-chumbo/10 pb-2">
      {ABAS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.href === atual ? "page" : undefined}
          className={`inline-flex min-h-10 items-center rounded-lg px-3 font-display font-bold ${
            a.href === atual ? "bg-chumbo text-white" : "text-chumbo hover:bg-white"
          }`}
        >
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}

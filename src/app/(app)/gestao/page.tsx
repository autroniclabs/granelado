import Link from "next/link";
import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { menuFor } from "@/lib/menu";
import { effectivePermissions, type UserRole } from "@/lib/permissions";
import { Icone, type NomeDoIcone } from "@/components/ui/Icone";
import { hojeNoFuso, lerLojaAtual } from "../auditoria/registro/consulta";
import { montarResumo } from "./resumo";

export const metadata = { title: "Gestão — Granelado" };

export default function GestaoPage() {
  return (
    <main className="mx-auto w-full max-w-6xl">
      <Suspense fallback={<p>Carregando…</p>}>
        <Inicio />
      </Suspense>
    </main>
  );
}

// Uma cor por assunto, a mesma nos cartões e nas listas.
const CORES: Record<string, string> = {
  pedido: "bg-marca-suave text-marca",
  caixa: "bg-[#E8F0FE] text-[#2857B8]",
  estoque: "bg-aviso-suave text-[#8A5A00]",
  produtos: "bg-[#F0EBFD] text-[#6440B8]",
  relatorios: "bg-[#E8F0FE] text-[#2857B8]",
  auditoria: "bg-marca-suave text-marca",
  usuarios: "bg-aviso-suave text-[#8A5A00]",
  aparelhos: "bg-marca-suave text-marca",
  configuracoes: "bg-[#F0EBFD] text-[#6440B8]",
};

function Selo({ icone }: { icone: NomeDoIcone }) {
  return (
    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${CORES[icone]}`}>
      <Icone nome={icone} className="size-6" />
    </span>
  );
}

const PAINEL = "rounded-2xl border border-tinta/10 bg-white";

async function Inicio() {
  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: perfil } = auth.user
    ? await supabase.from("profiles").select("name, role, permissions, active").eq("user_id", auth.user.id).maybeSingle()
    : { data: null };
  const itens = perfil?.active ? menuFor(effectivePermissions(perfil.role as UserRole, perfil.permissions)) : [];
  if (!perfil || itens.length === 0) return <p>Nenhuma área liberada para o seu acesso.</p>;

  // Cada consulta é barrada no banco para quem não tem a permissão: nesse caso "data" vem nulo e o número não aparece.
  const { fuso } = await lerLojaAtual(supabase);
  const hojeDaLoja = hojeNoFuso(fuso);
  const [hoje, antigos, aparelhos, auditorias, baixas] = await Promise.all([
    supabase.rpc("orders_overview", { p_date: null }),
    supabase.rpc("orders_overview", { p_date: null, p_pending: true }),
    supabase.rpc("list_pending_devices"),
    supabase.rpc("list_audits"),
    supabase.rpc("movement_report", { p_from: hojeDaLoja, p_to: hojeDaLoja, p_type: "write_off" }),
  ]);
  const { precisa, naLoja } = montarResumo({
    hoje: hoje.data,
    antigos: antigos.data,
    aparelhos: aparelhos.data ? aparelhos.data.length : null,
    auditorias: auditorias.data,
    baixas: baixas.data ? baixas.data.length : null,
  });
  const data = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: fuso }).format(new Date());

  return (
    <>
      <div className="mb-6">
        <h1 className="!mb-0">Gestão da loja</h1>
        <p className="!mb-0 text-tinta/70 first-letter:uppercase">{data}</p>
      </div>
      <ul className="!mb-8 grid !list-none grid-cols-2 gap-3 !pl-0 lg:grid-cols-3">
        {itens.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className={`${PAINEL} flex min-h-16 items-center gap-3 p-3 font-bold text-tinta hover:border-marca hover:no-underline`}>
              <Selo icone={i.icone} />
              {i.rotulo}
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 className="!mt-0">Precisa de você</h2>
          {precisa.length === 0 ? (
            <p className={`${PAINEL} p-4`}>Nada esperando por você agora.</p>
          ) : (
            <ul className={`${PAINEL} !list-none divide-y divide-tinta/10 !pl-0`}>
              {precisa.map((p) => (
                <li key={p.titulo}>
                  <Link href={p.href} className="flex items-center gap-3 p-3 text-tinta hover:bg-marca-suave hover:no-underline">
                    <Selo icone={p.icone} />
                    <span>
                      <strong className="block">{p.titulo}</strong>
                      <span className="text-sm text-tinta/70">{p.detalhe}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {naLoja.length > 0 && (
          <section>
            <h2 className="!mt-0">Hoje na loja</h2>
            <ul className={`${PAINEL} !list-none divide-y divide-tinta/10 !pl-0`}>
              {naLoja.map((n) => (
                <li key={n.titulo} className="flex items-center gap-3 p-3">
                  <Selo icone={n.icone} />
                  <span className="font-bold">{n.titulo}</span>
                  <strong className="ml-auto text-2xl tabular-nums">{n.valor}</strong>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

import { Suspense } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/mensagens";
import SairBotao from "../../(app)/SairBotao";
import { AcoesDaLoja, NovoConvite, NovoDono, RemoverDono } from "./DonoForms";

export const metadata = { title: "Painel do dono — Granelado" };

type Props = { searchParams: Promise<{ filtro?: string }> };
type Loja = {
  store_id: string; cnpj: string; name: string; responsible_name: string | null; email: string | null; phone: string | null;
  state: string; is_partner: boolean; partner_label: string | null; access_until: string | null;
};
const ESTADOS: Record<string, string> = { active: "Ativa", grace: "Em tolerância", blocked: "Bloqueada" };

export default function DonoPage(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl"><p>Carregando…</p></main>}>
      <Painel {...props} />
    </Suspense>
  );
}

async function Painel({ searchParams }: Props) {
  const { filtro } = await searchParams;
  const supabase = await createServerClient();
  const { data: lojas, error } = await supabase.rpc("owner_list_stores");
  if (error) {
    return (
      <main className="mx-auto max-w-6xl">
        <h1>Painel do dono</h1>
        <p>{mensagemDeErro(error.message)}</p>
        <SairBotao />
      </main>
    );
  }
  const { data: ind } = await supabase.rpc("owner_indicators");
  const { data: convites } = await supabase.rpc("owner_list_invites");
  const { data: donos } = await supabase.rpc("owner_list_owners");
  const i = ind?.[0];
  const todas = (lojas ?? []) as Loja[];
  const lista = todas.filter((l) =>
    filtro === "vencidas" ? l.state !== "active" : filtro === "sem-prazo" ? l.is_partner && l.access_until === null : true);
  const data = (d: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "sem prazo");

  return (
    <main className="mx-auto max-w-6xl">
      <h1>Painel do dono</h1>
      <p><a href="/conta">Minha conta (alterar senha)</a></p>
      <SairBotao />
      {i && (
        <p>
          {String(i.stores_total)} loja(s): {String(i.stores_active)} ativa(s), {String(i.stores_grace)} em tolerância,{" "}
          {String(i.stores_blocked)} bloqueada(s). Parceiras sem prazo: {String(i.partners_no_deadline)}.
          Saídas de estoque nos últimos 30 dias: {String(i.outflows_30d)}.
        </p>
      )}
      <p>
        Filtro: <a href="/dono">todas</a> · <a href="/dono?filtro=vencidas">vencidas ou em atraso</a> ·{" "}
        <a href="/dono?filtro=sem-prazo">parceiras sem prazo</a>
      </p>

      <table>
        <thead>
          <tr><th>Loja</th><th>CNPJ</th><th>Responsável</th><th>E-mail</th><th>Celular</th><th>Situação</th><th>Acesso até</th><th>Parceira</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {lista.map((l) => (
            <tr key={l.store_id}>
              <td><a href={`/dono/loja/${l.store_id}`}>{l.name}</a></td>
              <td>{l.cnpj}</td>
              <td>{l.responsible_name ?? ""}</td>
              <td>{l.email ?? ""}</td>
              <td>{l.phone ?? ""}</td>
              <td>{ESTADOS[l.state] ?? l.state}</td>
              <td>{data(l.access_until)}</td>
              <td>{l.is_partner ? l.partner_label ?? "sim" : ""}</td>
              <td><AcoesDaLoja loja={l.store_id} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {lista.length === 0 && <p>Nenhuma loja neste filtro.</p>}

      <section>
        <h2>Convidar loja parceira</h2>
        <NovoConvite />
        <h3>Convites</h3>
        {!convites || convites.length === 0 ? <p>Nenhum convite.</p> : (
          <table>
            <thead><tr><th>E-mail</th><th>Rótulo</th><th>Acesso até</th><th>Vence em</th><th>Situação</th></tr></thead>
            <tbody>
              {convites.map((c: { token: string; email: string; partner_label: string | null; access_until: string | null; expires_at: string; used_at: string | null }) => (
                <tr key={c.token}>
                  <td>{c.email}</td><td>{c.partner_label ?? ""}</td><td>{data(c.access_until)}</td>
                  <td>{new Date(c.expires_at).toLocaleDateString("pt-BR")}</td>
                  <td>{c.used_at ? "Usado" : new Date(c.expires_at) < new Date() ? "Vencido" : "Aguardando"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Donos da plataforma</h2>
        <table>
          <thead><tr><th>E-mail</th><th></th></tr></thead>
          <tbody>
            {((donos ?? []) as { user_id: string; email: string; is_me: boolean }[]).map((d) => (
              <tr key={d.user_id}>
                <td>{d.email}{d.is_me ? " (você)" : ""}</td>
                <td>{d.is_me ? "" : <RemoverDono pessoa={d.user_id} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <NovoDono />
      </section>
    </main>
  );
}

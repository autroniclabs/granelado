"use client";

import { useActionState } from "react";
import {
  adicionarDono, bloquearLoja, convidarParceiro, removerDono, definirAcesso, registrarPagamento, excluirGestor, trocarCnpj, type ResultadoDono,
} from "./actions";

type Acao = (a: ResultadoDono, f: FormData) => Promise<ResultadoDono>;

function Retorno({ r }: { r: ResultadoDono }) {
  if (!r) return null;
  return <p role={r.ok ? "status" : "alert"} style={{ color: r.ok ? undefined : "#b00020" }}>{r.mensagem}</p>;
}

export function AcoesDaLoja({ loja }: { loja: string }) {
  const [rA, acesso, oA] = useActionState<ResultadoDono, FormData>(definirAcesso as Acao, null);
  const [rP, pago, oP] = useActionState<ResultadoDono, FormData>(registrarPagamento as Acao, null);
  const [rB, bloquear, oB] = useActionState<ResultadoDono, FormData>(bloquearLoja as Acao, null);
  return (
    <div>
      <details>
        <summary>Prorrogar / reativar</summary>
        <form action={acesso}>
          <input type="hidden" name="loja" value={loja} />
          <label>Acesso até (vazio = sem prazo)<input type="date" name="data" /></label>
          <button type="submit" disabled={oA}>Salvar</button>
        </form>
      </details>
      <details>
        <summary>Registrar pagamento</summary>
        <form action={pago}>
          <input type="hidden" name="loja" value={loja} />
          <label>Pago até<input type="date" name="data" required /></label>
          <button type="submit" disabled={oP}>Registrar</button>
        </form>
      </details>
      <form action={bloquear}>
        <input type="hidden" name="loja" value={loja} />
        <button type="submit" disabled={oB}>Bloquear agora</button>
      </form>
      <Retorno r={rA} /><Retorno r={rP} /><Retorno r={rB} />
    </div>
  );
}

export function NovoConvite() {
  const [r, enviar, ocupado] = useActionState<ResultadoDono, FormData>(convidarParceiro as Acao, null);
  return (
    <form action={enviar}>
      <label>E-mail do parceiro<input type="email" name="email" required /></label>
      <label>Acesso gratuito até (vazio = sem prazo)<input type="date" name="data" /></label>
      <label>Rótulo (opcional)<input name="rotulo" placeholder="parceiro beta" /></label>
      <button type="submit" disabled={ocupado}>Criar convite</button>
      <Retorno r={r} />
      {r?.link && <p><input readOnly size={60} value={`${typeof window === "undefined" ? "" : window.location.origin}${r.link}`} /></p>}
    </form>
  );
}

export function TrocarCnpj({ loja }: { loja: string }) {
  const [r, enviar, ocupado] = useActionState<ResultadoDono, FormData>(trocarCnpj as Acao, null);
  return (
    <form action={enviar}>
      <input type="hidden" name="loja" value={loja} />
      <label>Novo CNPJ<input name="cnpj" required /></label>
      <button type="submit" disabled={ocupado}>Alterar CNPJ</button>
      <Retorno r={r} />
    </form>
  );
}

type Pessoa = { user_id: string; user_code: number; name: string; principal?: boolean };
const rotulo = (p: Pessoa) => `${String(p.user_code).padStart(4, "0")} - ${p.name}${p.principal ? " (gestor principal)" : ""}`;

export function ExcluirGestor({ loja, gestores, candidatos }: { loja: string; gestores: Pessoa[]; candidatos: Pessoa[] }) {
  const [r, enviar, ocupado] = useActionState<ResultadoDono, FormData>(excluirGestor as Acao, null);
  if (gestores.length === 0) return <p>Esta loja não tem gestor ativo.</p>;
  return (
    <form action={enviar} onSubmit={(e) => { if (!window.confirm("Excluir este gestor? A pessoa fica inativa.")) e.preventDefault(); }}>
      <input type="hidden" name="loja" value={loja} />
      <label>Gestor a excluir
        <select name="pessoa" required>
          {gestores.map((p) => <option key={p.user_id} value={p.user_id}>{rotulo(p)}</option>)}
        </select>
      </label>
      <label>Quem assume (obrigatório se for o gestor principal)
        <select name="sucessor" defaultValue="">
          <option value="">— ninguém —</option>
          {candidatos.map((p) => <option key={p.user_id} value={p.user_id}>{rotulo(p)}</option>)}
        </select>
      </label>
      <button type="submit" disabled={ocupado}>Excluir gestor</button>
      <Retorno r={r} />
    </form>
  );
}

export function NovoDono() {
  const [r, acao, ocupado] = useActionState<ResultadoDono, FormData>(adicionarDono as Acao, null);
  return (
    <form action={acao}>
      <label>E-mail do novo dono<input type="email" name="email" required /></label>
      <button type="submit" disabled={ocupado}>Adicionar dono</button>
      <Retorno r={r} />
    </form>
  );
}

export function RemoverDono({ pessoa }: { pessoa: string }) {
  const [r, acao, ocupado] = useActionState<ResultadoDono, FormData>(removerDono as Acao, null);
  return (
    <form action={acao}>
      <input type="hidden" name="pessoa" value={pessoa} />
      <button type="submit" disabled={ocupado}>Remover</button>
      <Retorno r={r} />
    </form>
  );
}

"use client";

import { useMemo, useState } from "react";
import QrScanner from "@/components/QrScanner";
import { allocate } from "@/lib/allocation";
import { addFraction, fromThousandths, subFraction, toThousandths } from "@/lib/quantity";
import {
  buscarProdutos,
  carregarProduto,
  confirmarPedido,
  lerEtiqueta,
  type DadosProduto,
  type ProdutoBusca,
  type RespostaLeitura,
} from "./actions";

// Tela do vendedor (R7, R11): lê a etiqueta, escolhe a quantidade com + e −, escolhe grupos de complemento e confirma.
// Nada é gravado até o botão "Confirmar pedido"; sair da tela ou "Descartar" não deixa rastro.
export default function PedidoTela() {
  const [dados, setDados] = useState<DadosProduto | null>(null);
  const [lidoId, setLidoId] = useState<string | null>(null);
  const [qty, setQty] = useState("0.000");
  const [extras, setExtras] = useState<string[]>([]);
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [numero, setNumero] = useState<number | null>(null);
  const [verOutros, setVerOutros] = useState(false);
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<ProdutoBusca[]>([]);

  function reiniciar() {
    setDados(null);
    setLidoId(null);
    setQty("0.000");
    setExtras([]);
    setObs("");
    setErro("");
    setNumero(null);
    setVerOutros(false);
    setBusca("");
    setAchados([]);
  }

  function receber(r: RespostaLeitura) {
    if (!r.ok) return setErro(r.mensagem);
    setErro("");
    setDados(r.dados);
    setLidoId(r.lidoId);
    setQty("0.000");
    setExtras([]);
    setAchados([]);
  }

  async function aoLerCodigo(code: number) {
    setOcupado(true);
    receber(await lerEtiqueta(code));
    setOcupado(false);
  }

  async function pesquisar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setAchados(await buscarProdutos(busca));
  }

  async function escolherProduto(id: string) {
    setOcupado(true);
    receber(await carregarProduto(id));
    setOcupado(false);
  }

  // Ordem de uso: o grupo lido primeiro; depois os complementos na ordem em que o vendedor escolheu.
  const ordem = useMemo(() => {
    if (!dados) return [];
    const ids = [...(lidoId ? [lidoId] : []), ...extras];
    return ids.map((id) => dados.grupos.find((g) => g.id === id)).filter((g) => !!g);
  }, [dados, lidoId, extras]);

  const distribuicao = useMemo(() => allocate(qty, ordem.map((g) => ({ id: g.id, balance: g.balance }))), [qty, ordem]);
  const falta = toThousandths(distribuicao.remaining) > 0n;

  if (numero !== null) {
    return (
      <main style={{ maxWidth: 480, margin: "1rem auto", padding: "0 1rem", textAlign: "center" }}>
        <p>Pedido lançado. Anote o número na papeleta:</p>
        <p style={{ fontSize: "5rem", fontWeight: "bold", margin: 0 }}>{numero}</p>
        <button type="button" onClick={reiniciar}>Novo pedido</button>
      </main>
    );
  }

  if (!dados) {
    return (
      <main style={{ maxWidth: 480, margin: "1rem auto", padding: "0 1rem" }}>
        <h1>Novo pedido</h1>
        {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
        <QrScanner onCode={aoLerCodigo} />
        <form onSubmit={pesquisar}>
          <label>
            Etiqueta ilegível? Busque o produto por nome ou código da loja
            <input value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          <button type="submit" disabled={ocupado}>Buscar</button>
        </form>
        <ul>
          {achados.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => escolherProduto(p.id)}>{p.name} ({p.sku})</button>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  const aberto = dados.grupos.find((g) => g.id === dados.grupoAbertoId) ?? null;
  const lido = dados.grupos.find((g) => g.id === lidoId) ?? null;
  const avisoR7 = !!(aberto && lido && aberto.id !== lido.id);
  const saldoDoAberto = aberto
    ? fromThousandths(
        toThousandths(aberto.balance) -
          distribuicao.lines.filter((l) => l.group_id === aberto.id).reduce((s, l) => s + toThousandths(l.qty), 0n),
      )
    : null;
  const outros = dados.grupos.filter((g) => g.id !== aberto?.id);
  const escolhiveis = dados.grupos.filter((g) => !ordem.some((o) => o.id === g.id) && toThousandths(g.balance) > 0n);
  const semSaldo = toThousandths(dados.saldoTotal) === 0n;
  const noMaximo = qty === dados.saldoTotal;

  async function confirmar() {
    if (!dados) return;
    setErro("");
    setOcupado(true);
    const r = await confirmarPedido({
      productId: dados.productId,
      note: obs,
      lines: distribuicao.lines,
      ignoredOpenWarning: avisoR7,
    });
    setOcupado(false);
    if (!r.ok) return setErro(r.mensagem);
    setNumero(r.numero);
  }

  return (
    <main style={{ maxWidth: 480, margin: "1rem auto", padding: "0 1rem" }}>
      <h1>{dados.nome}</h1>
      {erro && <p role="alert" style={{ color: "#b00020" }}>{erro}</p>}
      <p>Saldo total: <strong>{dados.saldoTotal} {dados.unidade}</strong></p>
      {aberto && (
        <p>
          Grupo aberto (etiqueta {aberto.code}): <strong>{saldoDoAberto} {dados.unidade}</strong>
        </p>
      )}
      {outros.length > 0 && (
        <p>
          <button type="button" onClick={() => setVerOutros(!verOutros)}>…</button>{" "}
          {verOutros && (
            <span>
              {outros.map((g) => `etiqueta ${g.code}: ${g.balance}`).join(" · ")}
            </span>
          )}
        </p>
      )}
      {lido && <p>Etiqueta lida: {lido.code} (saldo {lido.balance} {dados.unidade})</p>}

      {avisoR7 && aberto && (
        <p role="status" style={{ background: "#fff3cd", padding: "0.5rem" }}>
          Recomendamos consumir primeiro o grupo aberto (etiqueta {aberto.code}, saldo {aberto.balance} {dados.unidade}).
          Você pode continuar com o grupo que escolheu.
        </p>
      )}

      {semSaldo ? (
        <p>Este produto não tem saldo no Granelado. Venda do estoque normal.</p>
      ) : (
        <>
          <p style={{ fontSize: "4rem", fontWeight: "bold", textAlign: "center", margin: "0.5rem 0" }}>
            {qty} <small style={{ fontSize: "1.5rem" }}>{dados.unidade}</small>
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
            <button type="button" style={{ fontSize: "2rem", width: "4rem" }} disabled={qty === "0.000"}
              onClick={() => setQty(subFraction(qty, dados.fracaoMinima))} aria-label="Diminuir">−</button>
            <button type="button" style={{ fontSize: "2rem", width: "4rem" }} disabled={noMaximo}
              onClick={() => setQty(addFraction(qty, dados.fracaoMinima, dados.saldoTotal))} aria-label="Aumentar">+</button>
          </div>
          {noMaximo && (
            <p>Chegou no saldo do Granelado. O que passar disso se vende do estoque normal; confira fisicamente ou com o seu superior.</p>
          )}

          {distribuicao.lines.length > 1 && (
            <ul>
              {distribuicao.lines.map((l) => (
                <li key={l.group_id}>
                  Etiqueta {dados.grupos.find((g) => g.id === l.group_id)?.code}: {l.qty} {dados.unidade}
                </li>
              ))}
            </ul>
          )}

          {(falta || (!lidoId && ordem.length === 0 && toThousandths(qty) > 0n)) && (
            <div>
              <p>
                {lidoId
                  ? `Faltam ${distribuicao.remaining} ${dados.unidade}. De qual grupo você tirou o complemento?`
                  : "De qual grupo você tirou?"}
              </p>
              {escolhiveis.map((g) => (
                <button key={g.id} type="button" onClick={() => setExtras([...extras, g.id])}>
                  Etiqueta {g.code} — saldo {g.balance}
                </button>
              ))}
            </div>
          )}

          <label>
            Observação (pode ser o nome do cliente)
            <input value={obs} onChange={(e) => setObs(e.target.value)} />
          </label>
          <button type="button" onClick={confirmar}
            disabled={ocupado || toThousandths(qty) === 0n || falta}>Confirmar pedido</button>
        </>
      )}
      <button type="button" onClick={reiniciar}>Descartar</button>
    </main>
  );
}

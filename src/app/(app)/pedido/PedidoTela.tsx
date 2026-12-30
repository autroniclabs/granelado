"use client";

import { useMemo, useState } from "react";
import QrScanner from "@/components/QrScanner";
import { Alert } from "@/components/ui/Alert";
import { buttonClasses } from "@/components/ui/classes";
import { TituloDaPagina } from "@/components/ui/Pagina";
import { allocate } from "@/lib/allocation";
import { addFraction, fromThousandths, mostrarQuantidade as ver, subFraction, toThousandths } from "@/lib/quantity";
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
      <main data-assunto="pedido" className="mx-auto max-w-md pb-8 text-center">
        <div className="painel">
          <p>Pedido lançado.</p>
          <p className="font-display text-8xl font-black text-marca" style={{ margin: "0 0 1rem" }}>{numero}</p>
          <button type="button" onClick={reiniciar} className={buttonClasses({ tamanho: "lg", cheio: true })}>Novo pedido</button>
        </div>
      </main>
    );
  }

  if (!dados) {
    return (
      <main data-assunto="pedido" className="mx-auto max-w-md pb-8">
        <TituloDaPagina icone="pedido" titulo="Novo pedido" />
        {erro && <div className="mb-3"><Alert tom="erro">{erro}</Alert></div>}
        <section className="painel">
          <QrScanner onCode={aoLerCodigo} />
        </section>
        <section className="painel">
          <form onSubmit={pesquisar}>
            <label>
              Etiqueta ilegível? Busque o produto por nome ou código da loja
              <input value={busca} onChange={(e) => setBusca(e.target.value)} />
            </label>
            <button type="submit" disabled={ocupado} className={buttonClasses({ variante: "escuro", cheio: true })}>Buscar</button>
          </form>
          {achados.length > 0 && (
            <ul className="!mt-3 flex !list-none flex-col gap-2 !pl-0">
              {achados.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => escolherProduto(p.id)} className={buttonClasses({ variante: "contorno", cheio: true })}>{p.name} ({p.sku})</button>
                </li>
              ))}
            </ul>
          )}
        </section>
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
    <main data-assunto="pedido" className="mx-auto max-w-md pb-8">
      <TituloDaPagina icone="pedido" titulo={dados.nome} />
      {erro && <div className="mb-3"><Alert tom="erro">{erro}</Alert></div>}

      <section className="painel">
        <div className="flex flex-wrap gap-2">
          <p className="!mb-0 rounded-lg bg-fundo px-3 py-2">Saldo total: <strong>{ver(dados.saldoTotal)} {dados.unidade}</strong></p>
          {aberto && (
            <p className="!mb-0 rounded-lg bg-aviso-suave px-3 py-2">
              Grupo aberto (etiqueta {aberto.code}): <strong>{saldoDoAberto && ver(saldoDoAberto)} {dados.unidade}</strong>
            </p>
          )}
        </div>
        {lido && <p className="!mt-2 text-sm text-tinta/70">Etiqueta lida: {lido.code} (saldo {ver(lido.balance)} {dados.unidade})</p>}
        {outros.length > 0 && (
          <div className="mt-2">
            <button type="button" onClick={() => setVerOutros(!verOutros)} aria-expanded={verOutros}
              className="!bg-transparent !p-0 text-sm !text-marca underline">
              {verOutros ? "Esconder outros grupos" : `Outros grupos (${outros.length})`}
            </button>
            {verOutros && (
              <ul className="!mb-0 !mt-1 !list-none !pl-0 text-sm">
                {outros.map((g) => <li key={g.id}>Etiqueta {g.code}: {ver(g.balance)} {dados.unidade}</li>)}
              </ul>
            )}
          </div>
        )}
      </section>

      {avisoR7 && aberto && (
        <div className="mb-3">
          <Alert tom="aviso">
            Recomendamos consumir primeiro o grupo aberto (etiqueta {aberto.code}, saldo {ver(aberto.balance)} {dados.unidade}).
            Você pode continuar com o grupo que escolheu.
          </Alert>
        </div>
      )}

      {semSaldo ? (
        <p>Este produto não tem saldo no Granelado. Venda do estoque normal.</p>
      ) : (
        <section className="painel">
          <p className="!mb-2 text-center font-display text-7xl font-black text-tinta">
            {ver(qty)} <small className="text-2xl font-bold">{dados.unidade}</small>
          </p>
          <div className="mb-4 grid grid-cols-2 gap-3">
            <button type="button" className={buttonClasses({ variante: "escuro", tamanho: "lg", cheio: true }) + " !min-h-16 !text-4xl"} disabled={qty === "0.000"}
              onClick={() => setQty(subFraction(qty, dados.fracaoMinima))} aria-label="Diminuir">−</button>
            <button type="button" className={buttonClasses({ tamanho: "lg", cheio: true }) + " !min-h-16 !text-4xl"} disabled={noMaximo}
              onClick={() => setQty(addFraction(qty, dados.fracaoMinima, dados.saldoTotal))} aria-label="Aumentar">+</button>
          </div>
          {noMaximo && (
            <p>Chegou no saldo do Granelado. O que passar disso se vende do estoque normal; confira fisicamente ou com o seu superior.</p>
          )}

          {distribuicao.lines.length > 1 && (
            <ul>
              {distribuicao.lines.map((l) => (
                <li key={l.group_id}>
                  Etiqueta {dados.grupos.find((g) => g.id === l.group_id)?.code}: {ver(l.qty)} {dados.unidade}
                </li>
              ))}
            </ul>
          )}

          {(falta || (!lidoId && ordem.length === 0 && toThousandths(qty) > 0n)) && (
            <div>
              <p>
                {lidoId
                  ? `Faltam ${ver(distribuicao.remaining)} ${dados.unidade}. De qual grupo você tirou o complemento?`
                  : "De qual grupo você tirou?"}
              </p>
              {escolhiveis.map((g) => (
                <button key={g.id} type="button" onClick={() => setExtras([...extras, g.id])} className={buttonClasses({ variante: "contorno", cheio: true }) + " mb-2"}>
                  Etiqueta {g.code} — saldo {ver(g.balance)}
                </button>
              ))}
            </div>
          )}

          <label>
            Observação
            <input className="w-full" value={obs} onChange={(e) => setObs(e.target.value)} />
          </label>
          <button type="button" onClick={confirmar} className={buttonClasses({ tamanho: "lg", cheio: true })}
            disabled={ocupado || toThousandths(qty) === 0n || falta}>Confirmar pedido</button>
        </section>
      )}
      <button type="button" onClick={reiniciar} className={buttonClasses({ variante: "contorno", cheio: true })}>Descartar</button>
    </main>
  );
}

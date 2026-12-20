"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/classes";
import { Spinner } from "@/components/ui/Spinner";
import { filtrarProdutos, type ProdutoBusca } from "@/lib/busca-produto";

/** Calcula o próximo item ativo ao apertar seta para baixo ou para cima (dá a volta nas pontas). */
export function moverAtivo(tecla: "ArrowDown" | "ArrowUp", ativo: number, total: number): number {
  if (total <= 0) return -1;
  if (tecla === "ArrowDown") return ativo >= total - 1 ? 0 : ativo + 1;
  return ativo <= 0 ? total - 1 : ativo - 1;
}

export function BuscaProduto({
  produtos,
  escolhido,
}: {
  produtos: ProdutoBusca[];
  escolhido: string | null;
}) {
  const router = useRouter();
  // Enquanto a página nova não chega, `carregando` fica verdadeiro e mostramos o spinner.
  const [carregando, iniciarTroca] = useTransition();
  const base = useId();
  const idLista = `${base}-lista`;
  const idOrientacao = `${base}-orientacao`;
  const idOpcao = (i: number) => `${base}-op-${i}`;

  // Com um produto só não há para onde trocar: a página voltaria ao mesmo produto.
  const podeTrocar = !!escolhido && produtos.length > 1;
  const nomeEscolhido = escolhido ? (produtos.find((p) => p.id === escolhido)?.name ?? "") : "";
  const [texto, setTexto] = useState(nomeEscolhido);
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const raiz = useRef<HTMLDivElement>(null);

  const { itens, total } = filtrarProdutos(produtos, texto);
  const semResultado = texto.trim() !== "" && total === 0;
  const listaVisivel = aberto && texto.trim() !== "";
  const temOpcaoAtiva = listaVisivel && ativo >= 0 && ativo < itens.length;

  // Fecha a lista ao tocar ou clicar fora do componente.
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  function escolher(p: ProdutoBusca) {
    setTexto(p.name);
    setAberto(false);
    setAtivo(-1);
    iniciarTroca(() => router.replace(`/estoque?produto=${p.id}`));
  }

  function aoDigitar(valor: string) {
    setTexto(valor);
    setAberto(true);
    setAtivo(-1);
  }

  function aoTeclar(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) setAberto(true);
      setAtivo((a) => moverAtivo(e.key as "ArrowDown" | "ArrowUp", a, itens.length));
    } else if (e.key === "Enter") {
      if (temOpcaoAtiva) {
        e.preventDefault();
        escolher(itens[ativo]);
      }
    } else if (e.key === "Escape") {
      if (aberto) e.preventDefault();
      setAberto(false);
      setAtivo(-1);
    }
  }

  return (
    <div ref={raiz} className="relative max-w-xl">
      <label htmlFor={`${base}-campo`} className="text-sm font-semibold text-chumbo">
        Produto
      </label>
      <div className="mt-1 flex items-center gap-2" aria-busy={carregando}>
        <input
          id={`${base}-campo`}
          type="text"
          role="combobox"
          aria-expanded={listaVisivel}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={temOpcaoAtiva ? idOpcao(ativo) : undefined}
          aria-describedby={idOrientacao}
          autoComplete="off"
          value={texto}
          onChange={(e) => aoDigitar(e.target.value)}
          onKeyDown={aoTeclar}
          className="min-h-11 w-full rounded-lg border border-chumbo/30 bg-white px-3 text-base text-chumbo-escuro focus-visible:outline-2 focus-visible:outline-laranja"
        />
        {carregando && <Spinner texto="Carregando produto…" className="shrink-0" />}
        {podeTrocar && (
          <button
            type="button"
            onClick={() => iniciarTroca(() => router.replace("/estoque"))}
            disabled={carregando}
            className={`${buttonClasses({ variante: "contorno" })} shrink-0`}
          >
            Trocar produto
          </button>
        )}
      </div>
      <p id={idOrientacao} className="mt-1 text-xs text-chumbo/70">
        {podeTrocar
          ? "Para trocar de produto, use o botão Trocar produto."
          : escolhido
          ? "Esta loja tem um único produto cadastrado."
          : "Digite no campo o nome do produto que você quer pesquisar e escolha-o na lista."}
      </p>

      <div
        className={`absolute left-0 right-0 z-10 mt-1 rounded-lg border border-chumbo/30 bg-white shadow-lg ${listaVisivel ? "" : "hidden"}`}
      >
        <ul id={idLista} role="listbox" aria-label="Produtos encontrados">
          {listaVisivel &&
            itens.map((p, i) => (
              <li
                key={p.id}
                id={idOpcao(i)}
                role="option"
                aria-selected={i === ativo}
                // Mantém o foco no campo e escolhe também ao tocar (celular).
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => escolher(p)}
                onMouseEnter={() => setAtivo(i)}
                className={`cursor-pointer px-3 py-2 text-chumbo-escuro ${i === ativo ? "bg-laranja text-chumbo-escuro" : "hover:bg-concreto"}`}
              >
                {p.name} <span className="text-sm opacity-70">({p.sale_unit})</span>
              </li>
            ))}
        </ul>
        {listaVisivel && (semResultado || total > itens.length) && (
          <p role="status" className="border-t border-chumbo/10 px-3 py-2 text-sm text-chumbo/80">
            {semResultado ? "Nenhum produto encontrado." : "Há mais produtos. Digite mais letras para refinar."}
          </p>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { cadastroAberto } from "@/lib/cadastro";
import { buttonClasses } from "@/components/ui/classes";

export const metadata = {
  title: "Granelado — controle de estoque de produtos vendidos em pedaços",
  description:
    "Saiba quanto resta de cada tubo, caixa ou saco. Etiqueta com QR, pedido pelo celular e saldo que baixa sozinho. 21 dias grátis, sem cartão.",
};

const PASSOS = [
  ["Você cadastra o produto e dá entrada no estoque.", " Cada tubo de PVC, caixa ou saco ganha uma etiqueta com QR e um número."],
  ["Ao pedido do cliente, o vendedor lê a etiqueta no celular,", " informa a quantidade pedida e confirma. O pedido fica aguardando a finalização pelo caixa."],
  ["O caixa confirma a finalização do pedido.", " O saldo do tubo de PVC baixa de imediato."],
  ["Você acompanha tudo:", " saldo de cada grupo ou produto, movimentações, fim de expediente e auditoria por leitura das etiquetas."],
] as const;

const VANTAGENS = [
  "Saiba o que ainda resta de cada produto, sem contagem manual.",
  "Cada pessoa com o seu acesso: gestor, supervisor, vendedor e caixa. Cada um vê só o que precisa.",
  "Tudo registrado: quem fez, quando e por quê.",
  "Funciona no celular e no computador. Não precisa instalar nada.",
];

// Botão de cadastro: some enquanto o cadastro público está fechado (testes só por convite).
async function Chamada({ cheio, texto, nota }: { cheio?: boolean; texto: string; nota?: string }) {
  if (await cadastroAberto()) {
    return (
      <>
        <Link href="/cadastro" className={`${buttonClasses({ tamanho: "lg", cheio })} ${cheio ? "" : "mt-6 "}hover:no-underline`}>{texto}</Link>
        {nota ? <p className="mt-2 text-sm">{nota}</p> : null}
      </>
    );
  }
  return (
    <p className={`rounded-lg border border-amarelo-escuro bg-amarelo-suave px-4 py-3 font-semibold text-chumbo-escuro ${cheio ? "" : "mt-6 "}`}>
      Em fase de testes: no momento só recebemos lojas por convite.
    </p>
  );
}

export default function Inicio() {
  return (
    <main>
      <section className="py-12">
        <h1 className="max-w-3xl font-display text-4xl font-black leading-tight sm:text-5xl">
          Controle o estoque dos produtos que você vende em pedaços.
        </h1>
        <p className="mt-4 max-w-2xl text-lg">
          Tubos de PVC, fios, cabos, correntes, parafusos a granel, tinta e outros itens que saem por metro, quilo ou unidade avulsa.
          O Granelado mostra quanto ainda tem de cada tubo, caixa ou saco.
        </p>
        <Suspense fallback={null}>
          <Chamada texto="Testar 21 dias grátis" nota="Sem cartão de crédito." />
        </Suspense>
      </section>

      <section className="border-t border-chumbo/15 py-8">
        <h2 className="!mt-0 mb-5 font-display text-2xl font-extrabold">Como funciona</h2>
        <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {PASSOS.map(([forte, resto], i) => (
            <li key={forte} className="rounded-2xl border border-chumbo/10 bg-white p-5 shadow-sm">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-laranja font-display text-lg font-black text-chumbo-escuro">{i + 1}</span>
              <strong>{forte}</strong>{resto}
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-chumbo/15 py-8">
        <h2 className="!mt-0 mb-4 font-display text-2xl font-extrabold">Por que as lojas gostam</h2>
        <ul className="grid gap-3 pl-0 [list-style:none]">
          {VANTAGENS.map((v) => (
            <li key={v} className="border-l-4 border-amarelo bg-white px-4 py-3 shadow-sm">{v}</li>
          ))}
        </ul>
      </section>

      <section className="border-t border-chumbo/15 py-8">
        <h2 className="!mt-0 mb-3 font-display text-2xl font-extrabold">O que o Granelado não faz</h2>
        <p>
          É um sistema à parte, e controla só quantidades. Não mexe nos seus preços, na nota fiscal, no financeiro nem no sistema que você já usa.
        </p>
      </section>

      <section className="border-t border-chumbo/15 py-8">
        <h2 className="!mt-0 mb-4 font-display text-2xl font-extrabold">Plano único</h2>
        <div className="max-w-lg overflow-hidden rounded-2xl border-2 border-chumbo bg-white shadow-sm">
          <div className="fundo-grade bg-chumbo-escuro px-5 py-4">
            <p className="!mb-0 font-display text-3xl font-black text-white">R$ 197,00 por mês</p>
          </div>
          <div className="faixa-aviso h-2" />
          <div className="p-5">
            <p>Para a sua loja, com todas as funções. Os primeiros 21 dias são grátis, sem cartão.</p>
            <p>Sem fidelidade: você pode cancelar a qualquer momento.</p>
            <Suspense fallback={null}>
              <Chamada cheio texto="Cadastrar minha loja" />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  );
}

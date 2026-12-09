import Link from "next/link";
import styles from "./publico.module.css";

export const metadata = {
  title: "Granelado — controle de estoque de produtos vendidos em pedaços",
  description:
    "Saiba quanto resta de cada tubo, caixa ou saco. Etiqueta com QR, pedido pelo celular e saldo que baixa sozinho. 21 dias grátis, sem cartão.",
};

export default function Inicio() {
  return (
    <main>
      <section className={styles.heroi}>
        <h1>Controle o estoque dos produtos que você vende em pedaços.</h1>
        <p className={styles.sub}>
          Tubos de PVC, fios, cabos, correntes, parafusos a granel, tinta e outros itens que saem por metro, quilo ou unidade avulsa.
          O Granelado mostra quanto ainda tem de cada tubo, caixa ou saco.
        </p>
        <Link href="/cadastro" className={styles.botao}>Testar 21 dias grátis</Link>
        <p className={styles.nota}>Sem cartão de crédito.</p>
      </section>

      <section className={styles.secao}>
        <h2>Como funciona</h2>
        <ol className={styles.passos}>
          <li>
            <strong>Você cadastra o produto e dá entrada no estoque.</strong> Cada tubo de PVC, caixa ou saco ganha uma etiqueta com QR e um número.
          </li>
          <li>
            <strong>Ao pedido do cliente, o vendedor lê a etiqueta no celular,</strong> informa a quantidade pedida e confirma. O pedido fica aguardando a finalização pelo caixa.
          </li>
          <li>
            <strong>O caixa confirma a finalização do pedido.</strong> O saldo do tubo de PVC baixa de imediato.
          </li>
          <li>
            <strong>Você acompanha tudo:</strong> saldo de cada grupo ou produto, movimentações, fim de expediente e auditoria por leitura das etiquetas.
          </li>
        </ol>
      </section>

      <section className={styles.secao}>
        <h2>Por que as lojas gostam</h2>
        <ul className={styles.lista}>
          <li>Saiba o que ainda resta de cada produto, sem contagem manual.</li>
          <li>Cada pessoa com o seu acesso: gestor, supervisor, vendedor e caixa. Cada um vê só o que precisa.</li>
          <li>Tudo registrado: quem fez, quando e por quê.</li>
          <li>Funciona no celular e no computador. Não precisa instalar nada.</li>
        </ul>
      </section>

      <section className={styles.secao}>
        <h2>O que o Granelado não faz</h2>
        <p>
          É um sistema à parte, e controla só quantidades. Não mexe nos seus preços, na nota fiscal, no financeiro nem no sistema que você já usa.
        </p>
      </section>

      <section className={styles.secao}>
        <h2>Plano único</h2>
        <div className={styles.plano}>
          <p className={styles.preco}>R$ 197,00 por mês</p>
          <p>Para a sua loja, com todas as funções. Os primeiros 21 dias são grátis, sem cartão.</p>
          <p>Sem fidelidade: você pode cancelar a qualquer momento.</p>
          <Link href="/cadastro" className={styles.botao}>Cadastrar minha loja</Link>
        </div>
      </section>
    </main>
  );
}

import styles from "../publico.module.css";

export const metadata = { title: "Termos de uso — Granelado" };

export default function Termos() {
  return (
    <main className={styles.texto}>
      <h1>Termos de uso</h1>
      <p className={styles.provisorio} role="note">
        <strong>TEXTO PROVISÓRIO.</strong> Este texto é só um resumo para o período de testes e será substituído pelo texto definitivo.
      </p>
      <h2>O serviço</h2>
      <p>O Granelado é um sistema à parte que controla apenas quantidades de estoque de produtos vendidos em pedaços. Ele não controla preços, notas fiscais nem financeiro, e não se conecta a outros sistemas da loja.</p>
      <h2>Teste e plano</h2>
      <p>Toda loja nova tem 21 dias grátis, sem cartão. Depois, o plano único custa R$ 197,00 por mês. Não há fidelidade: a loja pode cancelar a qualquer momento.</p>
      <h2>Fim do acesso</h2>
      <p>Terminado o período de teste ou pago, há 3 dias de tolerância, com aviso na tela. Depois disso o acesso é bloqueado até a regularização. Os dados da loja ficam guardados por 30 dias após o fim do acesso.</p>
      <h2>Responsabilidades</h2>
      <p>A loja é responsável pelas informações que cadastra e pelas pessoas a quem dá acesso. Cada pessoa usa o seu próprio acesso.</p>
    </main>
  );
}

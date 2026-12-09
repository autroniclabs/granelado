import styles from "../publico.module.css";

export const metadata = { title: "Privacidade — Granelado" };

export default function Privacidade() {
  return (
    <main className={styles.texto}>
      <h1>Privacidade</h1>
      <p className={styles.provisorio} role="note">
        <strong>TEXTO PROVISÓRIO.</strong> Este texto é só um resumo para o período de testes e será substituído pelo texto definitivo.
      </p>
      <h2>Quais dados guardamos</h2>
      <p>Dados da loja (CNPJ e nome), dados de quem usa o sistema (nome, e-mail e celular) e o registro das movimentações de estoque, que contém apenas quantidades. Não guardamos preços nem dados de clientes da loja.</p>
      <h2>Para que usamos</h2>
      <p>Para fazer o sistema funcionar, manter o registro de quem fez o quê e entrar em contato com o responsável pela loja sobre o teste e o pagamento.</p>
      <h2>Quanto tempo guardamos</h2>
      <p>Enquanto a loja usar o sistema e por 30 dias depois do fim do acesso.</p>
      <h2>Contato</h2>
      <p>Para dúvidas sobre os seus dados, use o contato no rodapé desta página.</p>
    </main>
  );
}

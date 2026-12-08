import SairBotao from "../(app)/SairBotao";

export const metadata = { title: "Acesso bloqueado — Granelado" };

// Contato do dono: definido na variável CONTATO_DONO (texto livre, ex.: "WhatsApp (11) 90000-0000").
export default function Bloqueado() {
  const contato = process.env.CONTATO_DONO;
  return (
    <main style={{ margin: "3rem auto", maxWidth: 560, padding: "0 1rem" }}>
      <h1>Acesso bloqueado</h1>
      <p>O período de acesso desta loja terminou e a tolerância de 3 dias já passou. Seus dados continuam guardados.</p>
      <p>Para voltar a usar o Granelado, fale com o dono do sistema{contato ? `: ${contato}` : "."}</p>
      <SairBotao />
    </main>
  );
}

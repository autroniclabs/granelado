import Link from "next/link";
import styles from "./publico.module.css";

// Moldura das páginas públicas (início, termos, privacidade). O e-mail de contato vem da variável CONTATO_EMAIL.
export default function PublicoLayout({ children }: { children: React.ReactNode }) {
  const contato = process.env.CONTATO_EMAIL ?? "automalabs9@gmail.com"; // e-mail público de contato informado pelo dono
  return (
    <div className={styles.pagina}>
      <header className={styles.topo}>
        <Link href="/" className={styles.marca}>Granelado</Link>
        <Link href="/login">Entrar</Link>
      </header>
      <div className={styles.conteudo}>{children}</div>
      <footer className={styles.rodape}>
        <Link href="/termos">Termos de uso</Link> · <Link href="/privacidade">Privacidade</Link> ·{" "}
        {contato ? <a href={`mailto:${contato}`}>{contato}</a> : <span>Contato: em breve</span>}
      </footer>
    </div>
  );
}

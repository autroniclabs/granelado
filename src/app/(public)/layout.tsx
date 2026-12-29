import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { buttonClasses } from "@/components/ui/classes";

// Moldura das páginas públicas (início, termos, privacidade). O e-mail de contato vem da variável CONTATO_EMAIL.
export default function PublicoLayout({ children }: { children: React.ReactNode }) {
  const contato = process.env.CONTATO_EMAIL ?? "automalabs9@gmail.com"; // e-mail público de contato informado pelo dono
  return (
    <div className="flex min-h-dvh flex-col bg-fundo">
      <header className="fundo-grade bg-tinta">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="hover:no-underline"><Logo tom="escuro" /></Link>
          <Link href="/login" className={`${buttonClasses({ variante: "primario" })} hover:no-underline`}>Entrar</Link>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 pb-12">{children}</div>
      <footer className="bg-tinta px-5 py-6 text-center text-sm text-white">
        <Link href="/termos" className="mx-2 text-realce">Termos de uso</Link> ·{" "}
        <Link href="/privacidade" className="mx-2 text-realce">Privacidade</Link> ·{" "}
        {contato ? <a href={`mailto:${contato}`} className="mx-2 text-realce">{contato}</a> : <span>Contato: em breve</span>}
      </footer>
    </div>
  );
}

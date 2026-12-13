import { Suspense } from "react";
import CadastroForm from "./CadastroForm";
import { cadastroAberto } from "@/lib/cadastro";
import { Logo } from "@/components/ui/Logo";

export const metadata = { title: "Cadastro — Granelado" };

export default function CadastroPage() {
  return (
    <Suspense fallback={null}>
      <Cadastro />
    </Suspense>
  );
}

async function Cadastro() {
  if (await cadastroAberto()) return <CadastroForm />;
  return (
    <main className="mx-auto my-8 max-w-md rounded-2xl border border-chumbo/10 bg-white p-6 shadow-sm">
      <div className="mb-5"><Logo /></div>
      <h1>Cadastro fechado por enquanto</h1>
      <p>O Granelado está em fase de testes e só recebe lojas por convite.</p>
      <p>Se você recebeu um convite, abra o link que veio no seu e-mail. Já tem conta? <a href="/login">Entrar</a>.</p>
    </main>
  );
}

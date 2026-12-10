import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { parseGate } from "@/lib/gate";
import { COOKIE_DO_APARELHO, deviceHeaders } from "@/lib/device";

// Páginas que qualquer pessoa pode abrir sem entrar.
const PUBLICAS = ["/", "/login", "/cadastro", "/primeiro-acesso", "/termos", "/privacidade"];

// Renova a sessão e manda para /login quem não entrou. (Nesta versão do Next, "middleware" se chama "proxy".)
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: deviceHeaders(request.cookies.get(COOKIE_DO_APARELHO)?.value) },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser confere a sessão no servidor do Supabase (não confia só no cookie).
  const { data } = await supabase.auth.getUser();

  const publica = PUBLICAS.includes(request.nextUrl.pathname) || request.nextUrl.pathname.startsWith("/convite/");
  if (!data.user && !publica) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Loja com o acesso vencido além da tolerância (R15): só a tela de aviso.
  const caminho = request.nextUrl.pathname;
  if (data.user && !PUBLICAS.includes(caminho) && !caminho.startsWith("/convite/") && caminho !== "/bloqueado" && !caminho.startsWith("/dono")) {
    // Presença: o banco grava no máximo uma vez por minuto (aparece como "online" no painel do dono).
    const [{ data: acesso }] = await Promise.all([supabase.rpc("my_access"), supabase.rpc("touch_presence")]);
    if (Array.isArray(acesso) && acesso[0]?.state === "blocked") {
      return NextResponse.redirect(new URL("/bloqueado", request.url));
    }
    // Barrado por horário, escala, pausa ou aparelho (R22 a R24): só a tela de aviso, e a tentativa vai para o log.
    const gate = parseGate(Array.isArray(acesso) ? acesso[0]?.gate : null);
    // O gestor com aparelho novo ainda pode abrir a tela que confirma o aparelho por código de e-mail.
    const confirmandoAparelho = gate === "aparelho_pendente" && caminho === "/aparelho/confirmar";
    if (gate && caminho !== "/acesso-negado" && !confirmandoAparelho) {
      await supabase.rpc("note_gate_denied", { p_reason: gate });
      return NextResponse.redirect(new URL(`/acesso-negado?motivo=${gate}`, request.url));
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

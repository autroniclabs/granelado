import type { SupabaseClient } from "@supabase/supabase-js";

// Código do aparelho (R24): um UUID guardado no navegador e enviado ao banco no cabeçalho x-dispositivo.
// Não é segredo (o navegador precisa lê-lo); quem entra de um aparelho sem aprovação fica pendente.
export const COOKIE_DO_APARELHO = "granelado_dispositivo";
const DOIS_ANOS = 60 * 60 * 24 * 365 * 2;

/** Cabeçalhos que o banco lê para saber de que aparelho vem a chamada. */
export function deviceHeaders(code: string | undefined): Record<string, string> {
  return code ? { "x-dispositivo": code } : {};
}

/** Lê o código do aparelho no navegador; se ainda não existe, cria (UUID v4, 2 anos). Fora do navegador devolve undefined. */
export function getDeviceCode(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const achado = document.cookie
    .split("; ")
    .find((c) => c.startsWith(COOKIE_DO_APARELHO + "="))
    ?.slice(COOKIE_DO_APARELHO.length + 1);
  if (achado) return achado;
  const novo = crypto.randomUUID();
  const seguro = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_DO_APARELHO}=${novo}; max-age=${DOIS_ANOS}; path=/; SameSite=Lax${seguro}`;
  return novo;
}

/** Nome curto do aparelho para o gestor reconhecer na fila ("Chrome em Windows"). */
export function rotuloDoAparelho(userAgent: string = typeof navigator === "undefined" ? "" : navigator.userAgent): string {
  const navegador = /Edg\//.test(userAgent) ? "Edge" : /OPR\//.test(userAgent) ? "Opera" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\//.test(userAgent) ? "Chrome" : /Safari\//.test(userAgent) ? "Safari" : "Navegador";
  const sistema = /Android/.test(userAgent) ? "Android" : /iPhone|iPad/.test(userAgent) ? "iPhone/iPad" : /Windows/.test(userAgent) ? "Windows" : /Mac OS X/.test(userAgent) ? "Mac" : /Linux/.test(userAgent) ? "Linux" : "sistema desconhecido";
  return `${navegador} em ${sistema}`;
}

/** Depois de entrar: registra ou reconhece este aparelho. "ok" segue; "pendente" e "negado" vão para a tela de aviso. */
export async function registrarAparelho(supabase: SupabaseClient): Promise<"ok" | "pendente" | "negado"> {
  const { data, error } = await supabase.rpc("register_login", { p_label: rotuloDoAparelho() });
  if (error) return "negado";
  return data === "pendente" ? "pendente" : "ok";
}

/** Para onde mandar quem não passou no registro do aparelho. */
export function destinoDoAparelho(resultado: "pendente" | "negado"): string {
  return resultado === "pendente" ? "/acesso-negado?motivo=aparelho_pendente" : "/acesso-negado?motivo=aparelho_nao_autorizado";
}

import type { PermissionKey, UserRole } from "./permissions";

export type ItemDoMenu = { href: string; rotulo: string };

const ITENS: { href: string; rotulo: string; quaisquer: PermissionKey[] }[] = [
  { href: "/pedido", rotulo: "Pedido", quaisquer: ["place_order"] },
  { href: "/caixa", rotulo: "Caixa", quaisquer: ["release_order"] },
  { href: "/estoque", rotulo: "Estoque", quaisquer: ["include_stock", "adjust_stock"] },
  { href: "/produtos", rotulo: "Produtos", quaisquer: ["manage_products"] },
  { href: "/relatorios/movimentacoes", rotulo: "Relatórios", quaisquer: ["reports"] },
  { href: "/auditoria", rotulo: "Auditoria", quaisquer: ["audit"] },
  { href: "/usuarios", rotulo: "Usuários", quaisquer: ["manage_users", "manage_access", "store_settings"] },
  { href: "/aparelhos", rotulo: "Aparelhos", quaisquer: ["manage_access"] },
  { href: "/configuracoes", rotulo: "Configurações", quaisquer: ["store_settings"] },
];

/** Itens do menu que a pessoa pode usar, na ordem fixa da tela. */
export function menuFor(p: Record<PermissionKey, boolean>): ItemDoMenu[] {
  return ITENS.filter((i) => i.quaisquer.some((k) => p[k])).map(({ href, rotulo }) => ({ href, rotulo }));
}

/** Para onde a pessoa vai ao entrar: gestão e supervisão na página geral; vendedor e caixa direto na sua tela. */
export function destinoInicial(role: UserRole): string {
  if (role === "seller") return "/pedido";
  if (role === "cashier") return "/caixa";
  return "/gestao";
}

import type { NomeDoIcone } from "@/components/ui/Icone";
import type { PermissionKey, UserRole } from "./permissions";

export type ItemDoMenu = { href: string; rotulo: string; grupo: string; icone: NomeDoIcone };

const ITENS: (ItemDoMenu & { quaisquer: PermissionKey[] })[] = [
  { href: "/pedido", rotulo: "Pedido", grupo: "Vender", icone: "pedido", quaisquer: ["place_order"] },
  { href: "/caixa", rotulo: "Caixa", grupo: "Vender", icone: "caixa", quaisquer: ["release_order"] },
  { href: "/estoque", rotulo: "Estoque", grupo: "Mercadoria", icone: "estoque", quaisquer: ["include_stock", "adjust_stock"] },
  { href: "/produtos", rotulo: "Produtos", grupo: "Mercadoria", icone: "produtos", quaisquer: ["manage_products"] },
  { href: "/relatorios/movimentacoes", rotulo: "Relatórios", grupo: "Conferir", icone: "relatorios", quaisquer: ["reports"] },
  { href: "/auditoria", rotulo: "Auditoria", grupo: "Conferir", icone: "auditoria", quaisquer: ["audit"] },
  { href: "/usuarios", rotulo: "Usuários", grupo: "Loja", icone: "usuarios", quaisquer: ["manage_users", "manage_access", "store_settings"] },
  { href: "/aparelhos", rotulo: "Aparelhos", grupo: "Loja", icone: "aparelhos", quaisquer: ["manage_access"] },
  { href: "/configuracoes", rotulo: "Configurações", grupo: "Loja", icone: "configuracoes", quaisquer: ["store_settings"] },
];

/** Itens do menu que a pessoa pode usar, na ordem fixa da tela. */
export function menuFor(p: Record<PermissionKey, boolean>): ItemDoMenu[] {
  return ITENS.filter((i) => i.quaisquer.some((k) => p[k])).map(({ href, rotulo, grupo, icone }) => ({ href, rotulo, grupo, icone }));
}

/** Para onde a pessoa vai ao entrar: gestão e supervisão na página geral; vendedor e caixa direto na sua tela. */
export function destinoInicial(role: UserRole): string {
  if (role === "seller") return "/pedido";
  if (role === "cashier") return "/caixa";
  return "/gestao";
}

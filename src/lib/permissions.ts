// Permissões da loja: interruptores por pessoa, com um padrão para cada nível.
// ATENÇÃO: os mesmos padrões existem no banco (função role_default_permission,
// migração 0002). Se mudar aqui, mude lá também — os testes dos dois lados avisam.

export const PERMISSION_KEYS = [
  "place_order", // lançar pedido (tela do vendedor)
  "release_order", // ver pedidos do dia e liberar (caixa)
  "include_stock", // incluir estoque fracionado e imprimir etiquetas
  "adjust_stock", // baixa de saldo, excluir grupo, substituir etiqueta
  "cancel_refund_order", // cancelar e estornar pedido
  "reports", // gerar relatórios de movimentações
  "audit", // auditoria por leitura de etiquetas
  "manage_products", // cadastrar produtos (liberável ao supervisor)
  "manage_users", // gerenciar usuários da loja (liberável ao supervisor)
  "store_settings", // configurações da loja (liberável ao supervisor)
  "manage_access", // pausar, liberar e aprovar aparelhos (supervisor tem por padrão)
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];
export type UserRole = "manager" | "supervisor" | "seller" | "cashier";

const SUPERVISOR_PADRAO: PermissionKey[] = [
  "place_order",
  "release_order",
  "include_stock",
  "adjust_stock",
  "cancel_refund_order",
  "reports",
  "audit",
  "manage_access",
];

const PADRAO_POR_NIVEL: Record<UserRole, readonly PermissionKey[]> = {
  manager: PERMISSION_KEYS,
  supervisor: SUPERVISOR_PADRAO,
  seller: ["place_order"],
  cashier: ["release_order"],
};

/** Permissões que um nível tem antes de qualquer ajuste feito pelo gestor. */
export function defaultPermissions(role: UserRole): Record<PermissionKey, boolean> {
  const ligadas = new Set(PADRAO_POR_NIVEL[role]);
  return Object.fromEntries(PERMISSION_KEYS.map((k) => [k, ligadas.has(k)])) as Record<
    PermissionKey,
    boolean
  >;
}

/**
 * Permissões que a pessoa realmente tem: padrão do nível, ajustado pelo gestor.
 * Mesma regra de has_permission no banco: o gestor tem tudo; para os demais, só
 * chaves conhecidas com valor booleano sobrescrevem o padrão.
 */
export function effectivePermissions(
  role: UserRole,
  ajustes: unknown,
): Record<PermissionKey, boolean> {
  const base = defaultPermissions(role);
  if (role === "manager") return base;
  if (typeof ajustes !== "object" || ajustes === null || Array.isArray(ajustes)) return base;
  const dados = ajustes as Record<string, unknown>;
  for (const k of PERMISSION_KEYS) {
    if (typeof dados[k] === "boolean") base[k] = dados[k];
  }
  return base;
}

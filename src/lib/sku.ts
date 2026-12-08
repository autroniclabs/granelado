/** SKU comparado sem espaços nas pontas e sem diferença de maiúsculas (igual ao banco). */
export function normalizeSku(sku: string): string {
  return sku.trim().toLowerCase();
}

/** Código único para quem não tem SKU próprio (R3). */
export function generateSku(): string {
  return crypto.randomUUID();
}

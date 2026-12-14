/** SKU comparado sem espaços nas pontas e sem diferença de maiúsculas (igual ao banco). */
export function normalizeSku(sku: string): string {
  return sku.trim().toLowerCase();
}

// Sem 0/O e 1/I: ninguém confunde ao ler a etiqueta ou digitar.
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Código único para quem não tem SKU próprio (R3): 9 caracteres. O banco recusa repetido. */
export function generateSku(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("");
}

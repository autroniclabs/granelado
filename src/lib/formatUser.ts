/** Como o usuário aparece nos relatórios (R17/R18): código com 4 dígitos, hífen e nome. Ex.: "0007 - Maria Souza". */
export function formatUser(code: number, name: string): string {
  return `${String(code).padStart(4, "0")} - ${name}`;
}

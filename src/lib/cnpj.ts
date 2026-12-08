// CNPJ: 14 caracteres. Os 12 primeiros podem ser números ou letras maiúsculas
// (formato alfanumérico da Receita, desde julho de 2026); os 2 últimos são dígitos verificadores.
// O mesmo cálculo existe no banco (função is_valid_cnpj, migração 0003).

const PESOS_12 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_13 = [6, ...PESOS_12];

/** Tira pontuação e espaços e põe as letras em maiúsculas: "11.222.333/0001-81" -> "11222333000181". */
export function normalizeCnpj(input: string): string {
  return input.replace(/[.\-/\s]/g, "").toUpperCase();
}

function digitoVerificador(caracteres: string, pesos: number[]): number {
  // Cada caractere vale seu código ASCII menos 48: "0".."9" valem 0..9 e "A".."Z" valem 17..42.
  const soma = pesos.reduce((acc, peso, i) => acc + (caracteres.charCodeAt(i) - 48) * peso, 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** O CNPJ (com ou sem pontuação) tem formato e dígitos verificadores corretos? Não consulta a Receita. */
export function validateCnpj(input: string): boolean {
  const cnpj = normalizeCnpj(input);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(.)\1{13}$/.test(cnpj)) return false; // todos iguais passam na conta, mas não existem
  const dv1 = digitoVerificador(cnpj, PESOS_12);
  const dv2 = digitoVerificador(cnpj + dv1, PESOS_13);
  return cnpj.endsWith(`${dv1}${dv2}`);
}

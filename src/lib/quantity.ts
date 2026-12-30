// Quantidades como texto decimal com até 3 casas (igual ao banco, numeric(14,3)).
// As contas são feitas em milésimos inteiros (BigInt): nunca há erro de ponto flutuante.

/** "2.5" ou "2,5" → 2500n. Recusa mais de 3 casas ou texto que não é número. */
export function toThousandths(value: string): bigint {
  const m = /^(\d+)(?:[.,](\d{1,3}))?$/.exec(value.trim());
  if (!m) throw new Error(`quantidade inválida: ${value}`);
  return BigInt(m[1]) * 1000n + BigInt((m[2] ?? "").padEnd(3, "0"));
}

/** 2500n → "2.500". */
export function fromThousandths(value: bigint): string {
  const inteiro = value / 1000n;
  const frac = (value % 1000n).toString().padStart(3, "0");
  return `${inteiro}.${frac}`;
}

/** Soma uma fração (botão +), sem passar do saldo total. */
export function addFraction(current: string, step: string, maxTotal: string): string {
  const soma = toThousandths(current) + toThousandths(step);
  const max = toThousandths(maxTotal);
  return fromThousandths(soma > max ? max : soma);
}

/** Subtrai uma fração (botão −), sem ficar abaixo de zero. */
export function subFraction(current: string, step: string): string {
  const dif = toThousandths(current) - toThousandths(step);
  return fromThousandths(dif < 0n ? 0n : dif);
}

/** Como a quantidade aparece na tela: "3.000" → "3" (e não parece três mil); "2.500" → "2,5". */
export function mostrarQuantidade(value: string): string {
  return fromThousandths(toThousandths(value)).replace(/\.?0+$/, "").replace(".", ",");
}

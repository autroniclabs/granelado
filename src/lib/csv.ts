type Valor = string | number | null | undefined;

const BOM = "﻿";

function celula(v: Valor): string {
  if (v === null || v === undefined) return "";
  let texto = String(v);
  // Texto digitado por alguém (motivo, nome) que começa com = + - @ viraria fórmula no Excel.
  // Números de verdade (ex.: -5, -2.500) são deixados como estão.
  if (typeof v === "string" && /^[=+\-@]/.test(texto) && !/^-?\d+([.,]\d+)?$/.test(texto)) {
    texto = "'" + texto;
  }
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** CSV para o Excel brasileiro: separador `;`, UTF-8 com BOM, aspas e quebras de linha protegidas. */
export function toCsv(rows: Record<string, Valor>[], headers: string[]): string {
  const linhas = [headers.map(celula).join(";")];
  for (const r of rows) linhas.push(headers.map((h) => celula(r[h])).join(";"));
  return BOM + linhas.join("\r\n") + "\r\n";
}

type Valor = string | number | null | undefined;

// A planilha sai em Windows-1252: o Excel antigo (2007) ignora a marca de UTF-8 e estraga os acentos.
// Caracteres 0x80–0x9F do Windows-1252, na ordem (os vazios são posições sem uso).
const EXTRAS = "€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ";

/** Troca o que o Windows-1252 não tem e que aparece nos textos do sistema. */
function adaptar(texto: string): string {
  return texto
    .normalize("NFC")
    .replace(/→/g, "->")
    .replace(/\u2212/g, "-") // sinal de menos
    .replace(/[\u2007\u2009\u202f]/g, " "); // espaços finos
}

/** Um byte por caractere. O que não existir no formato (emoji, por exemplo) vira "?". */
function emWindows1252(texto: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(Array.from(texto), (c) => {
    const n = c.codePointAt(0)!;
    if (n < 0x80 || (n >= 0xa0 && n <= 0xff)) return n;
    const extra = EXTRAS.indexOf(c);
    return extra >= 0 ? 0x80 + extra : 0x3f;
  });
}

function celula(v: Valor): string {
  if (v === null || v === undefined) return "";
  let texto = adaptar(String(v));
  // Texto digitado por alguém (motivo, nome) que começa com = + - @ viraria fórmula no Excel.
  // Números de verdade (ex.: -5, -2.500) são deixados como estão.
  if (typeof v === "string" && /^[=+\-@]/.test(texto) && !/^-?\d+([.,]\d+)?$/.test(texto)) {
    texto = "'" + texto;
  }
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** CSV para o Excel brasileiro: separador `;`, Windows-1252, aspas e quebras de linha protegidas. */
export function toCsv(rows: Record<string, Valor>[], headers: string[]): Uint8Array<ArrayBuffer> {
  const linhas = [headers.map(celula).join(";")];
  for (const r of rows) linhas.push(headers.map((h) => celula(r[h])).join(";"));
  return emWindows1252(linhas.join("\r\n") + "\r\n");
}

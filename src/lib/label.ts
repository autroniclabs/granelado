import QRCode from "qrcode";

/** O QR traz SÓ o código numérico do grupo (R19): nada de CNPJ, nome de produto ou endereço. */
export function labelPayload(code: number): string {
  return String(code);
}

const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Etiqueta em SVG: o QR e, logo abaixo, o texto para digitar se a leitura falhar.
 * Com o código do produto, o texto é "código-grupo" (o código é cortado em 12 caracteres e a letra encolhe para caber).
 */
export async function renderLabelSvg(code: number, sku?: string | null): Promise<string> {
  const qr = await QRCode.toString(labelPayload(code), { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const miolo = qr.replace(/^<\?xml[^>]*>\s*/, "").replace(/<svg /, '<svg x="10" y="10" width="100" height="100" ');
  const texto = sku?.trim() ? `${sku.trim().slice(0, 12)}-${code}` : String(code);
  const tamanho = Math.max(Math.min(20, Math.floor(112 / (texto.length * 0.62))), 9);
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 142" width="120" height="142">' +
    '<rect width="120" height="142" fill="#fff"/>' +
    miolo +
    `<text x="60" y="132" text-anchor="middle" font-family="monospace" font-size="${tamanho}" font-weight="bold">${escapar(texto)}</text>` +
    "</svg>"
  );
}

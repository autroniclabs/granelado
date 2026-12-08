import QRCode from "qrcode";

/** O QR traz SÓ o código numérico do grupo (R19): nada de CNPJ, nome de produto ou endereço. */
export function labelPayload(code: number): string {
  return String(code);
}

/** Etiqueta em SVG: o QR e, logo abaixo, o código numérico para digitar se a leitura falhar. */
export async function renderLabelSvg(code: number): Promise<string> {
  const qr = await QRCode.toString(labelPayload(code), { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const miolo = qr.replace(/^<\?xml[^>]*>\s*/, "").replace(/<svg /, '<svg x="10" y="10" width="100" height="100" ');
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 142" width="120" height="142">' +
    '<rect width="120" height="142" fill="#fff"/>' +
    miolo +
    `<text x="60" y="132" text-anchor="middle" font-family="monospace" font-size="20" font-weight="bold">${code}</text>` +
    "</svg>"
  );
}

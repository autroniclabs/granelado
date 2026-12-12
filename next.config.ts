import type { NextConfig } from "next";

// Cabeçalhos de segurança simples, valem para todas as páginas. O CSP (política de conteúdo) vem numa etapa à parte.
const CABECALHOS_DE_SEGURANCA = [
  // Ninguém pode embutir o Granelado dentro de outro site (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // O navegador não "adivinha" o tipo de um arquivo.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Ao sair para outro site, só o endereço-base vai junto (não vazam caminhos nem códigos).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // A câmera é só deste site (leitura de QR); microfone, localização e pagamento ficam desligados.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  // Só HTTPS por 2 anos (sem subdomínios e sem preload, de propósito).
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: CABECALHOS_DE_SEGURANCA }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Tailwind CSS v4 pelo loader do Turbopack (jeito indicado na documentação do Next 16).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};

export default nextConfig;

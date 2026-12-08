import { defineConfig } from "vitest/config";
import path from "node:path";

// Testes das funções puras (CNPJ, SKU, quantidades etc.) ficam ao lado do código, em *.test.ts.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: { include: ["src/**/*.test.ts"] },
});

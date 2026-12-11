export type VarianteBotao = "primario" | "escuro" | "contorno" | "perigo";
export type TomAviso = "aviso" | "erro" | "info" | "ok";

// Classes escritas por extenso (nunca montadas por pedaços) para o Tailwind enxergar.
const BASE_BOTAO =
  "inline-flex items-center justify-center gap-2 rounded-lg font-display font-bold uppercase tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laranja disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTES: Record<VarianteBotao, string> = {
  primario: "bg-laranja text-chumbo-escuro hover:bg-laranja-escuro",
  escuro: "bg-chumbo text-white hover:bg-chumbo-claro",
  contorno: "border-2 border-chumbo bg-white text-chumbo hover:bg-concreto",
  perigo: "bg-red-700 text-white hover:bg-red-800",
};

const TAMANHOS = {
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-6 text-lg",
} as const;

export function buttonClasses(
  o: { variante?: VarianteBotao; tamanho?: "md" | "lg"; cheio?: boolean } = {},
): string {
  const { variante = "primario", tamanho = "md", cheio = false } = o;
  return [BASE_BOTAO, VARIANTES[variante], TAMANHOS[tamanho], cheio ? "w-full" : ""]
    .filter(Boolean)
    .join(" ");
}

const AVISOS: Record<TomAviso, string> = {
  aviso: "border-amarelo-escuro bg-amarelo-suave text-chumbo-escuro",
  erro: "border-red-300 bg-red-50 text-red-800",
  info: "border-chumbo/20 bg-concreto text-chumbo",
  ok: "border-green-300 bg-green-50 text-green-800",
};

export function alertClasses(tom: TomAviso): string {
  return `rounded-lg border px-4 py-3 text-sm ${AVISOS[tom]}`;
}

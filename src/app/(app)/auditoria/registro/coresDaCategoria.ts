import type { NomeDoIcone } from "@/components/ui/Icone";

// Uma cor e um ícone por categoria do registro, iguais no resumo de hoje e na tabela.
const CATEGORIAS: Record<string, { icone: NomeDoIcone; fundo: string; etiqueta: string }> = {
  estoque: { icone: "estoque", fundo: "border-[#C98A00] bg-[#FFF8E6]", etiqueta: "bg-[#FFF0C9] text-[#6E4700]" },
  pedidos: { icone: "pedido", fundo: "border-[#2857B8] bg-[#F1F5FE]", etiqueta: "bg-[#DFE9FD] text-[#1E4391]" },
  acessos: { icone: "aparelhos", fundo: "border-[#C2410C] bg-[#FFF4ED]", etiqueta: "bg-[#FFE6D5] text-[#9A3412]" },
  pessoas: { icone: "usuarios", fundo: "border-[#BE185D] bg-[#FDF2F8]", etiqueta: "bg-[#FCE1EF] text-[#9D174D]" },
  configuracao: { icone: "produtos", fundo: "border-[#6440B8] bg-[#F6F3FE]", etiqueta: "bg-[#EAE3FC] text-[#4B2E91]" },
  auditoria: { icone: "auditoria", fundo: "border-[#0F6B55] bg-[#EFF9F5]", etiqueta: "bg-[#D5F0E5] text-[#0A5543]" },
  outras: { icone: "configuracoes", fundo: "border-[#64748B] bg-[#F4F6F8]", etiqueta: "bg-[#E7EBF0] text-[#334155]" },
};

export const corDaCategoria = (categoria: string) => CATEGORIAS[categoria] ?? CATEGORIAS.outras;

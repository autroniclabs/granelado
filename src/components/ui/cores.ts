import type { NomeDoIcone } from "./Icone";

// Uma cor por assunto: a mesma no menu, nos cartões da Gestão, no título e nas tabelas da tela.
// Os botões de ação continuam verdes em todas as telas.
const VERDE = { selo: "bg-marca-suave text-marca", noMenu: "text-realce" };
const AZUL = { selo: "bg-[#E8F0FE] text-[#2857B8]", noMenu: "text-[#A9C4FF]" };
const AMBAR = { selo: "bg-aviso-suave text-[#8A5A00]", noMenu: "text-[#FFD47A]" };
const ROXO = { selo: "bg-[#F0EBFD] text-[#6440B8]", noMenu: "text-[#CDBBFF]" };

export const CORES: Record<NomeDoIcone, { selo: string; noMenu: string }> = {
  inicio: VERDE, pedido: VERDE, auditoria: VERDE, aparelhos: VERDE, menu: VERDE,
  caixa: AZUL, relatorios: AZUL,
  estoque: AMBAR, usuarios: AMBAR,
  produtos: ROXO, configuracoes: ROXO,
};

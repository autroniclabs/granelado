// Motivos pelos quais uma pessoa da loja é barrada (R22 a R24). O banco devolve estes códigos em my_access().gate.

export type Gate =
  | "fora_do_horario"
  | "pausado"
  | "aparelho_pendente"
  | "aparelho_nao_autorizado"
  | "sessao_encerrada";

export const GATES: readonly Gate[] = [
  "fora_do_horario",
  "pausado",
  "aparelho_pendente",
  "aparelho_nao_autorizado",
  "sessao_encerrada",
];

const MENSAGENS: Record<Gate, { titulo: string; texto: string }> = {
  fora_do_horario: {
    titulo: "Fora do seu horário",
    texto: "Agora é fora do expediente da loja ou da sua escala. Se precisa trabalhar neste horário, peça ao gestor ou ao supervisor para liberar.",
  },
  pausado: {
    titulo: "Acesso pausado",
    texto: "O seu acesso foi pausado pelo gestor ou pelo supervisor. Fale com eles para voltar a usar o sistema.",
  },
  aparelho_pendente: {
    titulo: "Aguardando aprovação do aparelho",
    texto: "Este aparelho ainda não foi aprovado. Peça ao gestor ou ao supervisor para aprová-lo e depois entre de novo.",
  },
  aparelho_nao_autorizado: {
    titulo: "Aparelho não autorizado",
    texto: "Este aparelho não está autorizado a usar a sua conta. Entre pelo aparelho de sempre ou fale com o gestor.",
  },
  sessao_encerrada: {
    titulo: "Sessão encerrada",
    texto: "A sua conta foi aberta em outro aparelho, e esta sessão foi encerrada. Se não foi você, avise o gestor.",
  },
};

/** Título e texto, em português simples, para mostrar a quem foi barrado. */
export function gateMessage(g: Gate): { titulo: string; texto: string } {
  return MENSAGENS[g];
}

/** Aceita o texto vindo da URL ou do banco e devolve um Gate válido, ou nulo. */
export function parseGate(valor: string | null | undefined): Gate | null {
  return GATES.find((g) => g === valor) ?? null;
}

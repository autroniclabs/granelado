// Tradução dos códigos de erro do banco para mensagens que o lojista entende.

const MENSAGENS: Record<string, string> = {
  nao_autenticado: "Entre com o seu e-mail para continuar.",
  email_nao_confirmado: "Confirme o seu e-mail com o código antes de continuar.",
  usuario_ja_tem_loja: "Este e-mail já está ligado a uma loja. Entre com a sua senha.",
  aceite_dos_termos_obrigatorio: "Para continuar, aceite os termos de uso.",
  campos_obrigatorios: "Preencha todos os campos.",
  cnpj_invalido: "CNPJ inválido. Confira os números e letras digitados.",
  cnpj_ja_cadastrado: "Este CNPJ já está cadastrado.",
  sem_permissao: "Você não tem permissão para fazer isso.",
  ninguem_vira_gestor: "Não é possível cadastrar outro gestor.",
  nao_pode_desativar_a_si_mesmo: "Você não pode inativar a si mesmo.",
  quantidades_invalidas: "As quantidades (fração mínima, máximo e conversão) precisam ser maiores que zero.",
  motivo_obrigatorio: "Informe o motivo.",
  acima_do_maximo: "Passa da quantidade máxima configurada para este produto.",
  fracao_invalida: "A quantidade precisa ser múltipla da menor fração do produto.",
  quantidade_invalida: "A quantidade precisa ser maior que zero.",
  copias_invalidas: "O número de cópias da etiqueta precisa ser pelo menos 1.",
  saldo_insuficiente: "A quantidade é maior que o saldo do grupo.",
  etiqueta_invalida: "Etiqueta inválida ou já fora do estoque. Retire e descarte esta etiqueta.",
  pedido_vazio: "Informe a quantidade do pedido.",
  linhas_invalidas: "Pedido inválido. Atualize a tela e tente de novo.",
  pedido_nao_encontrado: "Pedido não encontrado.",
  pedido_nao_pendente: "Este pedido não está mais aguardando pagamento.",
  produto_irreversivel: "Este produto não aceita estorno (o corte não volta). Para disponibilizar de novo, faça uma inclusão.",
  grupo_excluido: "O grupo de origem foi excluído; não é possível estornar.",
  periodo_obrigatorio: "Informe a data inicial e a data final do período.",
  periodo_invalido: "A data inicial não pode ser depois da data final.",
  produto_inativo: "Este produto está inativo.",
  produto_nao_encontrado: "Produto não encontrado.",
  usuario_nao_encontrado: "Usuário não encontrado.",
  gestor_nao_editavel: "O gestor não pode ser alterado por aqui.",
  data_invalida: "Informe uma data futura válida.",
  loja_nao_encontrada: "Loja não encontrada.",
  convite_invalido: "Convite não encontrado. Confira o link.",
  convite_usado: "Este convite já foi usado.",
  convite_expirado: "Este convite venceu. Peça um novo ao dono do sistema.",
  convite_de_outro_email: "Este convite foi feito para outro e-mail.",
  loja_bloqueada: "O acesso desta loja está bloqueado. Fale com o dono do sistema.",
  auditoria_nao_encontrada: "Auditoria não encontrada.",
  auditoria_encerrada: "Esta auditoria já foi encerrada.",
  grupo_fora_do_escopo: "Este grupo é de outro produto e não faz parte desta auditoria.",
};

/** Mensagem em português para um código de erro do banco; texto genérico se não conhecemos o código. */
export function mensagemDeErro(codigo: string | undefined | null): string {
  return (codigo && MENSAGENS[codigo]) || "Algo deu errado. Tente de novo em instantes.";
}

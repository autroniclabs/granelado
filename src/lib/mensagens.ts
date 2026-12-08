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
  produto_nao_encontrado: "Produto não encontrado.",
  usuario_nao_encontrado: "Usuário não encontrado.",
  gestor_nao_editavel: "O gestor não pode ser alterado por aqui.",
};

/** Mensagem em português para um código de erro do banco; texto genérico se não conhecemos o código. */
export function mensagemDeErro(codigo: string | undefined | null): string {
  return (codigo && MENSAGENS[codigo]) || "Algo deu errado. Tente de novo em instantes.";
}

/** Confere os campos do formulário de troca de senha. Devolve a mensagem de erro, ou null se estiver tudo certo. */
export function validarNovaSenha(atual: string, nova: string, confirmacao: string): string | null {
  if (atual === "") return "Informe a senha atual.";
  if (nova.length < 8) return "A nova senha precisa ter pelo menos 8 caracteres.";
  if (nova !== confirmacao) return "A confirmação não é igual à nova senha.";
  if (nova === atual) return "A nova senha precisa ser diferente da atual.";
  return null;
}

/** Senha criada no primeiro acesso ou no cadastro da loja, digitada duas vezes. */
export function erroDaPrimeiraSenha(senha: string, confirmacao: string): string | null {
  if (senha.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (senha !== confirmacao) return "As duas senhas não são iguais. Digite de novo.";
  return null;
}

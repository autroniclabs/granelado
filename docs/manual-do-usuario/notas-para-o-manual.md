# Granelado — Notas para o manual do usuário

Anotações para serem escritas no manual quando ele for feito. Cada nota diz de qual regra vem (documento de regras de negócio).

## Cadastro de produto: o campo "Código da loja" é obrigatório (R3)

- **O campo "Código da loja" é obrigatório.** O produto não pode ser cadastrado sem ele.
- Digite o código que a sua loja já usa no sistema de estoque dela (equivale ao SKU). Ele serve para comparar com o seu outro sistema e para encontrar o produto mais rápido na busca do Granelado.
- **Se você não tem um código**, use o botão **"Gerar código"**, que fica no último passo do cadastro. Ele cria um código único (UUID), uma sequência longa de letras e números. Depois disso o botão **CONFIRMAR** é liberado e você pode concluir o cadastro.
- O botão **CONFIRMAR** só fica ativo quando o campo tem um código, seja digitado ou gerado.
- **Você pode alterar o código a qualquer momento.** Trocar o código não afeta as etiquetas já impressas.
- **Não é possível repetir um código na mesma loja.** Se você tentar usar um código que já existe, o sistema mostra o produto que já tem aquele código, para você ver se é uma cópia ou se há algo diferente no cadastro existente, e não deixa salvar.
- Maiúsculas, minúsculas e espaços no começo ou no fim **não contam**: `abc-1` e `ABC-1 ` são o mesmo código.
- Um produto **inativado continua reservando o seu código** até você editá-lo.
- Toda alteração de código fica registrada (quem alterou, quando e qual era o valor anterior).
- Quem pode editar o código: quem tem a permissão de cadastrar produtos.

## Cadastro da loja (R14)

1. Digite seu e-mail e informe o **código de 6 dígitos** que chegará na caixa de entrada (confira o spam; vale por 10 minutos, e há "reenviar código").
2. Preencha todos os campos, que são obrigatórios:
   - **CNPJ:** 14 caracteres, sem ponto, barra nem traço (os CNPJs novos da Receita podem ter letras).
   - **Nome da empresa.**
   - **Nome do responsável.**
   - **Celular do responsável** (é por ele que entraremos em contato).
   - **Senha.**
   - Aceite dos termos de uso.

O responsável pelo cadastro passa a ser o **gestor** da loja. Cada CNPJ completo é uma loja separada: as filiais se cadastram cada uma com o seu CNPJ. Depois, o acesso é com e-mail e senha; o código por e-mail só serve para o cadastro e para recuperar a senha.

## Lojas parceiras (R16) — manual do dono da plataforma

- Convite: informe o e-mail do parceiro; ele recebe um link de uso único (vale 7 dias) e faz o cadastro normal.
- Defina o fim do acesso gratuito (uma data ou "sem prazo") e, se quiser, um rótulo (ex.: "parceiro beta").
- O acesso do convite substitui os 21 dias de teste. Ao chegar a data, aplica-se a tolerância de 3 dias e depois o bloqueio (R15).
- As lojas "sem prazo" aparecem numa lista própria no painel.

## Auditoria por leitura de etiquetas (R21)

- Gestor e supervisor abrem uma auditoria (de um produto ou de todos), leem o QR de cada grupo e digitam a quantidade encontrada.
- O sistema mostra as diferenças e os grupos não conferidos, e gera o relatório ao encerrar.
- **A auditoria não altera o saldo.** As correções são feitas depois, a critério de quem audita, com baixa, inclusão, exclusão de grupo ou substituição de etiqueta.

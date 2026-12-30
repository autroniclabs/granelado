# Granelado — Notas para o manual do usuário

Anotações para serem escritas no manual quando ele for feito. Cada nota diz de qual regra vem (documento de regras de negócio).

## Cadastro de produto: o campo "Código da loja" é obrigatório (R3)

- **O campo "Código da loja" é obrigatório.** O produto não pode ser cadastrado sem ele.
- Digite o código que a sua loja já usa no sistema de estoque dela (equivale ao SKU). Ele serve para comparar com o seu outro sistema e para encontrar o produto mais rápido na busca do Granelado.
- **Se você não tem um código**, use o botão **"Gerar código"**, que fica ao lado do campo. Ele cria um código único de **9 caracteres** (letras maiúsculas e números, sem 0, O, 1 e I, para não confundir na leitura), por exemplo `K7MQ3XB9T`. Depois disso o botão **CONFIRMAR** é liberado e você pode concluir o cadastro.
- **O código aparece na etiqueta**, ao lado do número do grupo, separado por hífen (por exemplo `K7MQ3XB9T-12`). **Para código digitado muito longo, a etiqueta mostra só os 12 primeiros caracteres** (e a letra fica menor para caber). Por isso, prefira códigos curtos, de até 9 caracteres.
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

## Expediente, escala e liberação temporária (R22)

- Em **Configurações**, o gestor escolhe o **fuso horário** da loja; em **Configurações → Expediente**, os **dias** e o **horário** em que a loja funciona. Todos os horários valem no fuso da loja, não no do celular.
- Na tela **Usuários**, o gestor pode **corrigir o nome** de qualquer pessoa da loja, inclusive o dele, no botão **Corrigir nome**. A mudança fica no Registro de alterações.
- Na tela **Usuários**, o gestor define a **escala** de cada pessoa (dias e horário), sempre dentro do expediente da loja. O gestor nunca tem escala: entra a qualquer hora.
- Fora do expediente ou da escala, a pessoa vê só a mensagem "fora do seu horário" e não acessa nada, nem para consultar. O início do horário vale; a hora de fim, não.
- **Liberação temporária:** para inventário ou hora extra, o gestor (ou o supervisor, para vendedor e caixa) libera a pessoa por até 24 horas, informando o motivo. Pode ser cancelada antes.
- Loja sem expediente configurado funciona sem restrição de horário.

## Pausa de acesso (R23)

- Gestor ou supervisor **pausa** uma pessoa na hora, com motivo, e depois a **libera**. O supervisor só pausa vendedor e caixa. Ninguém pausa a si mesmo, e o gestor não pode ser pausado.
- Quem está com a tela aberta é barrado na **próxima ação**. A liberação temporária **não** levanta a pausa.
- Pausar não é inativar: a pessoa continua cadastrada e volta assim que for liberada.

## Aparelhos autorizados (R24)

- Cada pessoa usa até **2 aparelhos aprovados**, **um de cada vez**. O **primeiro** aparelho é aprovado sozinho; os seguintes ficam **aguardando aprovação**.
- O aparelho é reconhecido por um código guardado no navegador. **Quem limpar os dados do navegador, ou trocar de navegador, aparece como aparelho novo** e precisa de nova aprovação.
- **Gestor e supervisor** veem a fila em **Aparelhos** (o menu mostra o número de pendências) e uma faixa de aviso no topo das telas. O supervisor decide só aparelhos de vendedor e caixa; os do supervisor são decididos pelo gestor.
- **Gestor em aparelho novo:** aprova o próprio aparelho com um **código de 6 dígitos enviado ao e-mail dele** (vale por 10 minutos), na tela "confirmar por código".
- Para aprovar um terceiro aparelho é preciso **revogar** um dos dois (botão "Revogar" na lista de aparelhos da pessoa).
- **Sessão única:** se a pessoa entra em outro aparelho, a sessão do primeiro é encerrada e o gestor recebe um aviso (no máximo um a cada 10 minutos por pessoa).
- Aprovação, recusa, revogação, sessão derrubada e tentativa de aparelho desconhecido ficam no registro de atividades.

## Estoque: como pesquisar o produto

- A página **Estoque** abre vazia, só com o campo de pesquisa. Digite no campo qualquer parte do nome do produto; não precisa de acento nem de maiúscula ("flexivel" acha "Cabo flexível").
- Escolha o produto na lista que aparece (pelo mouse, pelo toque ou pelas setas do teclado e Enter). A lista mostra até 8 produtos; se houver mais, digite mais letras para refinar.
- Escolhido o produto, a página mostra só ele: o saldo, o formulário de entrada de estoque e os grupos. Para outro produto, use o botão **Trocar produto**. Se a loja tem um único produto, ele já vem escolhido e o botão não aparece.
- Se a loja tem **um único produto**, ele já vem escolhido.
- O endereço da página guarda o produto escolhido, então dá para recarregar ou salvar o link sem perder a escolha.

## Registro de alterações (quem fez o quê)

- Fica em **Auditoria → Registro de alterações**. Mostra o que mexeu em estoque, pedidos, pessoas, acessos e configuração: **quando, quem, o que foi feito, o detalhe e o motivo**. Ninguém edita nem apaga o registro.
- **Quem vê:** quem tem a permissão **Auditoria**. O **gestor** vê tudo da loja. O **supervisor** não vê "Pessoas e permissões", "Produtos e configuração" nem "Outras"; dos acessos e aparelhos, vê só os de vendedores e caixas.
- **Hoje:** os cartões no alto contam o que pede atenção no dia (no horário da loja), por exemplo baixas de saldo ou pedidos cancelados.
- **Histórico:** escolha o período (começa com os últimos 7 dias, contando hoje) e, se quiser, o usuário e a categoria; depois aperte **Filtrar**. O mais recente aparece primeiro, 50 linhas por página.
- **Incluir rotina:** o dia a dia (entrada no estoque, pedido lançado e liberado, aparelho registrado, contagens) fica escondido; marque a caixa para ver.
- **Motivo:** quando a ação não tem motivo, aparece "—". Reimpressões feitas antes desta novidade também aparecem assim.
- **Baixar planilha:** baixa as linhas do período e dos filtros escolhidos (todas as páginas), para abrir no Excel. O botão aparece quando há linhas na tela.

## Reimpressão de etiqueta: o motivo é obrigatório

- Em **Estoque**, no grupo desejado, clique em **Reimprimir etiqueta**. Abre a tela de impressão.
- Preencha o **Motivo da reimpressão** (por exemplo "etiqueta rasgou") e aperte **Imprimir**. Sem motivo, o sistema não imprime.
- O registro é gravado quando você aperta **Imprimir**, mesmo que depois você feche a janela de impressão sem imprimir. Cada novo clique grava uma nova linha.
- Use sempre o botão **Imprimir** da tela, e não o atalho de impressão do navegador, para a reimpressão ficar registrada.
- A primeira impressão, logo após a entrada no estoque, não pede motivo.

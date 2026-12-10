# Granelado — Regras de negócio

Documento vivo, complementar ao [design do sistema](2026-12-06-granel-saas-design.md). Cada regra tem um número e um status: **aprovada** ou **em discussão**. O plano de construção só começa depois que todas as regras forem aprovadas.

Quando uma regra aprovada mudar algo do documento de design, o ajuste correspondente está listado na própria regra e deve ser aplicado ao design. **Todos os ajustes** das regras R1 a R21 já foram aplicados ao documento de design (versão de 2026-12-07).

---

## R1 — Independência (aprovada)

O Granelado é um sistema independente. Não substitui, não se conecta e não executa comandos ou tarefas nos sistemas que a loja já use (estoque geral, financeiro, contábil, fiscal etc.). Ele controla apenas o estoque de itens fracionados.

- A loja pode **exportar manualmente** relatórios (planilha ou PDF) para usar onde quiser. Não há integração automática nem interface para outros sistemas.
- O Granelado não recebe pagamento do cliente final nem emite nota fiscal.
- Duplicidade de estoque entre o Granelado e outro sistema da loja é responsabilidade da loja.
- O Granelado **não registra compras, recebimentos nem o estoque normal da loja** (ver R13).

## R2 — Sem preços (aprovada)

O Granelado não registra preços, valores nem pagamentos. Ele controla apenas quantidades físicas de estoque.

Ajustes no design:
- Tela de pedido: saem "preço unitário" e "valor a pagar"; ficam produto, quantidade, saldo e observação.
- Permissões: "cadastrar produtos e preços" passa a "cadastrar produtos"; "relatórios financeiros" passa a "relatórios", sem valores.
- Painel do dono: indicadores falam em saídas de estoque, não em vendas em dinheiro.
- Relatórios exportados (R1) contêm só quantidades.
- O pedido do Granelado serve ao caixa como lista do que foi retirado; a cobrança é feita no sistema da loja.
- A mensalidade do próprio Granelado (R$ 197,00) é do negócio do dono do projeto e não tem relação com esta regra.

## R3 — Código da loja / SKU (aprovada)

No cadastro do produto existe o campo **código da loja**, equivalente a um **SKU**: um código externo que a loja usa para comparar com o seu próprio sistema de estoque e para **agilizar a busca** no Granelado. O campo é **pesquisável** (indexado por loja + código). Não há integração (R1) e o campo **não afeta as etiquetas nem o QR** (R6).

- **O código da loja é obrigatório.** O usuário digita o código que usa no sistema dele. Quem **não tem código** usa o botão **"Gerar código"**, no último passo do cadastro, que cria um **UUID** (identificador aleatório universal, versão 4). O botão **CONFIRMAR** só é liberado quando o campo tem um código (digitado ou gerado). A loja pode **editar o código a qualquer momento**.
- **Único por loja.** Se alguém tentar incluir um código já existente, o sistema **impede a duplicidade** e **mostra o produto original** que já tem aquele código, para o usuário verificar se é uma cópia ou se há divergência no cadastro existente.

Refinamentos (aprovados):
- A comparação de duplicidade **ignora maiúsculas, minúsculas e espaços** nas pontas (`abc-1` e `ABC-1 ` são o mesmo código).
- Produtos **não são apagados**, só **inativados**, e um produto inativo continua reservando o seu código até a loja editá-lo.
- Toda alteração do código fica no **log** (quem, quando, valor anterior).
- Quem pode editar: quem tem a permissão de cadastrar produtos.

## R4 — Inclusão no estoque fracionado (aprovada)

O gestor ou o supervisor **inclui** no Granelado a quantidade de um produto que a loja decide disponibilizar para venda fracionada, seja do estoque normal ou uma sobra que ainda não estava no sistema. **O Granelado não propõe nem inclui nada por conta própria.** A etiqueta gerada remete às informações cadastradas.

- A entrada informa o **produto**, a **quantidade total** incluída (na unidade de venda, ou unidade de compra × quantidade, convertida pelo cadastro) e **quantas cópias da etiqueta** imprimir. Gera **um grupo com um código único** (R6). A **soma dos saldos dos grupos do produto, mais a quantidade incluída, não pode passar do máximo configurado** para o produto (R13).
- **Motivo obrigatório** em toda entrada, para gestor e supervisor (ex.: disponibilização para fracionamento, sobra não registrada, ajuste de inventário).
- Toda entrada fica registrada em **log** (quem, quando, quantidade, motivo) e aparece nos **relatórios de auditoria e de fim de expediente**.
- **Não há aviso ao gestor** por entrada, nem conceito de "entrada fracionada": o grupo incluído já é distinto pelo código gerado.

## R5 — Identificação da loja (aprovada)

Cada loja é identificada pelo **CNPJ completo**, com **14 caracteres**, sem ponto, barra, traço nem espaço. Aceita o **formato numérico** (14 dígitos) e o **formato alfanumérico** adotado pela Receita desde julho de 2026: os **12 primeiros** caracteres podem ser números ou **letras maiúsculas** (A–Z) e os **2 últimos** são sempre dígitos verificadores. O sistema ignora pontuação e minúsculas ao digitar, valida os dígitos verificadores (cada letra vale seu código ASCII menos 48) e não aceita dois cadastros com o mesmo CNPJ. Rejeita sequências com todos os caracteres iguais. **Não consulta a Receita** (decisão do dono): a existência e a situação da empresa são conferidas pelo contato telefônico.

- Como cada filial tem o seu CNPJ completo, **cada filial é uma loja distinta**, com usuários, estoque e assinatura próprios.
- O CNPJ é **obrigatório** para o cadastro; lojas sem CNPJ não se cadastram.
- Cada CNPJ paga o plano mensal cheio (R$ 197,00). **Sem desconto para filiais por enquanto.** Um "grupo" reunindo filiais pode ser considerado no futuro.
- O **código da etiqueta não carrega o CNPJ**; usa um número interno da loja, para o código continuar curto. O CNPJ fica só no cadastro.

## R6 — O grupo é o indivíduo (aprovada)

Cada entrada de estoque (R4) gera **um código único para o grupo** de tudo o que foi incluído naquela entrada: um tubo, 5 pacotes de pregos, um saco de cimento, um lote de sacos. O código identifica o **grupo**, não as partes: **não há número sequencial por metro nem por pacote**.

- O grupo tem um **saldo** na unidade de venda; cada retirada subtrai do saldo. O saldo do produto é a soma dos saldos dos seus grupos.
- **Etiquetas:** a loja escolhe quantas cópias imprimir (ex.: 6 para um tubo de 6 m, uma por pacote), todas com o **mesmo código**. A cópia pode trazer o traço de corte, usado só como guia: o sistema não registra em qual metro foi o corte.
- **O limite é a quantidade máxima, não o número de grupos.** A loja pode ter **um ou mais grupos** por produto, desde que a **soma dos saldos** fique dentro da **quantidade máxima** que ela mesma configurou para o produto (R13). Um lote de 3 sacos de cimento pode ser um grupo único (180 kg) ou três grupos.
- **Nunca se acrescenta nada a um grupo existente** (decisão do dono). Para incluir mais, a loja cria um **novo grupo**, respeitando o máximo.
- A conferência física (a etiqueta estar na parte certa) é responsabilidade da loja.
- Isso **substitui** a ideia anterior de um código por metro e de um código por unidade física.

## R7 — Recomendação: consumir o grupo aberto primeiro (aprovada como recomendação)

Um grupo é **aberto** quando já teve retirada (saldo menor que o inicial). **Recomenda-se**, mas **não se exige**, consumir o grupo aberto antes de outro, porque grupos podem estar em locais distantes dentro da mesma loja.

- Se o vendedor ler a etiqueta de outro grupo havendo um aberto, o sistema **avisa** a recomendação e **deixa continuar**, sem autorização e sem motivo obrigatório. O aviso ignorado fica no **log**, para auditoria.
- O grupo debitado é o da **etiqueta lida**.
- Quando o pedido passa do saldo do grupo lido, o **vendedor escolhe na tela, numa lista com os saldos, o grupo de onde tirou o complemento**. O sistema não escolhe sozinho e não exige leitura de etiqueta.
- Vale para **todos os produtos**.

## R8 — Pedido e caixa (aprovada)

Fluxo do balcão:

1. O **vendedor lança o pedido** (R11). Cada pedido é de **um produto**; um cliente que leva vários produtos tem vários pedidos, ligados pela observação (nome do cliente). O sistema atribui um **número de pedido** e o pedido fica **aguardando pagamento**. O produto já foi separado fisicamente (cortado ou medido) e fica na loja.
2. O vendedor **anota o número (ou os números) numa papeleta** e entrega ao cliente.
3. O **caixa** vê a lista dos **pedidos do dia da própria loja** e localiza o pedido pelo número.
4. **Sem papeleta**, o caixa pergunta quais produtos o cliente pediu e confere na lista, ou **chama o vendedor** (cada pedido mostra o vendedor e a observação, que pode ser o nome do cliente).
5. A **cobrança é feita no sistema da loja** (R1, R2); o caixa marca o pedido como **liberado** no Granelado.
6. O cliente **só recebe o produto depois de pagar e de o pedido ser liberado**. O produto não vai até o caixa.

Consequências:
- **O caixa não lê etiqueta.** A leitura acontece no lançamento do pedido, pelo vendedor (R11), e nas auditorias. Isso substitui a decisão anterior "o caixa lê só 1 etiqueta".
- O estoque é baixado **no lançamento do pedido**, porque o produto já foi separado.

**Pedido não pago ou não retirado:**
- O pedido **fica em aberto** até um supervisor ou gestor resolver. Pedidos pendentes de dias anteriores aparecem no painel de avisos.
- Ao cancelar, o pedido fica registrado como **cancelado, com motivo e log**, e o saldo **não muda**. Corrigir o saldo é o **estorno** (R13), possível só em produtos de fracionamento reversível. Se a loja quiser disponibilizar essa quantidade de novo sem estorno, faz uma **inclusão nova** (R4, R13), respeitando o máximo configurado.
- **Recomendação ao gestor e ao supervisor:** conferir o relatório de fim de expediente e resolver as pendências no mesmo dia. A verificação pode ser feita depois, mas dificulta a conciliação. **É escolha da loja**; o sistema não obriga o fechamento do dia.
- O **relatório de fim de expediente** (gerável a qualquer momento) lista pedidos não liberados, entradas e exceções autorizadas do dia.

**Número do pedido:** sequencial que **reinicia todo dia** (1, 2, 3…). O sistema registra também a **data e a hora**, para auditoria; o pedido é identificado por loja + data + número. A data é a do fuso horário da loja (padrão: Brasília).

**Entrega:** não é confirmada no sistema. O pedido termina no estado *liberado*.

## R9 — Etiquetas não retornam (aprovada)

Uma etiqueta que saiu do estoque nunca volta ao sistema.

- Produtos que saíram do estoque fracionado (vendidos, perdidos, excluídos) **não voltam**: o Granelado **não trata devolução física ao estoque** (o estorno de correção está na R13). Se a loja quiser disponibilizar de novo qualquer parte, faz uma **inclusão nova (R4)**, com **novo grupo e nova etiqueta**, respeitando o máximo configurado (R13). As etiquetas antigas devem ser **retiradas e descartadas pela loja**.
- **Exceção:** produto de fracionamento reversível devolvido por **estorno** (R13) volta com a **etiqueta original**.
- O sistema **rejeita a leitura de um código de grupo já esgotado ou excluído**, mostrando erro e registrando a tentativa em log. Como as cópias de etiqueta de um grupo ativo têm o mesmo código, o sistema **não consegue distinguir** uma parte que saiu e voltou de um grupo ainda ativo: isso depende da disciplina da loja de descartar as etiquetas.
- **Excluir grupo:** o supervisor ou gestor pode excluir um grupo por **qualquer motivo** (perda, extravio, dano, outro), com **motivo obrigatório**; o saldo restante sai do estoque e o código passa a ser rejeitado.
- Os códigos nunca são reutilizados nem liberados: grupos não são apagados fisicamente, apenas marcados como esgotados ou excluídos; os contadores só crescem.

**Etiqueta extraviada — função "Substituir etiqueta":**
- O **supervisor ou gestor** escolhe o grupo antigo, marca **Excluir** e informa o **motivo** (obrigatório).
- O sistema marca o código antigo como **excluído** e cria um grupo novo com o **mesmo saldo** e uma **nova etiqueta**.
- A exclusão é **lógica**: o registro antigo fica marcado como excluído, **invisível** em telas e relatórios, **sem como restaurar** e fora do saldo; o histórico de retiradas dele continua consultável na auditoria. O código antigo nunca é reutilizado e continua sendo rejeitado se lido.
- O **log** registra a movimentação (código antigo, código novo, saldo, motivo, data e **usuário que a efetivou**).
- O novo grupo **herda a data de entrada** do antigo.
- Como as cópias de um grupo ativo têm o mesmo código, perder **uma cópia** não exige substituição; basta **reimprimir** cópias do mesmo código (supervisor ou gestor, registrado em log).

## R10 — O lojista define o que fracionar (aprovada)

A loja decide o que fraciona e disponibiliza no sistema. O que importa é o **saldo final do produto**, que é **auditado pelo próprio lojista**.

- **Cadastro do produto:** a loja define a **unidade de venda**, a **unidade de compra com a conversão** (1 saco = 60 kg) e a **menor fração vendável** (ela escolhe).
- **Produtos sem embalagem fixa:** a loja fraciona como preferir (ex.: pregos de vários tamanhos em pacotinhos de 100 g), soma a quantidade de pacotes, **inclui no sistema como um grupo** (ex.: 5 pacotes = 500 g, um código) e imprime as cópias de etiqueta que precisar, colando uma em cada pacote.
- **Cabos e mangueiras:** não há exceção de "peça contínua". Se a loja quiser vender comprimentos fixos ou pré-cortados, registra esses comprimentos como **grupos** do produto (R6).
- **Devolução parcial:** não é retorno ao estoque; a loja faz uma inclusão nova (R4, R9). O estorno só existe nos casos da R13.

A leitura das etiquetas na venda está na R11.

## R11 — Tela de pedido do vendedor (aprovada; itens marcados como proposta a confirmar)

Referência visual: rascunho `TELA DE PEDIDO.png`, adaptado pelas regras R2, R6 e R7.

- O vendedor **escolhe o produto lendo o QR** da etiqueta do grupo de onde tirou, com a câmera do celular. Se não for o grupo aberto, o sistema avisa a recomendação da R7 e deixa continuar.
- A tela mostra o **nome do produto**, o **saldo total** (soma dos grupos), o **saldo do grupo aberto** e, em **"…"**, os demais grupos com seus saldos; a **quantidade pedida** em número grande; e os botões **+ e −**, que somam e subtraem **uma fração** (a menor fração vendável, R10). **A quantidade nunca é negativa.** À medida que o vendedor toca em **+**, o saldo do grupo aberto diminui na tela. O sistema só baixa o estoque ao **confirmar o pedido**.
- **Complemento (R7):** se a quantidade passar do saldo do grupo lido, a tela mostra o que sai dele e uma **lista dos demais grupos com seus saldos**, para o vendedor escolher de qual tirou o complemento.
- **O botão + é desabilitado** quando não há saldo total suficiente no sistema. O Granelado é para venda fracionada, não de grandes volumes: o que passar do saldo cadastrado a loja **vende obrigatoriamente do estoque normal**, fora do Granelado (R13). Quem tenta aumentar a quantidade deve **verificar fisicamente ou com o superior**.
- Campo de **observação** (pode ser o nome do cliente). **Sem preço e sem valor a pagar** (R2).
- Ao confirmar, o sistema gera o **número do pedido** (R8).
- Se a etiqueta estiver ilegível ou ausente, o vendedor pode **buscar o produto por nome**. (O código da loja, R3, também é pesquisável; o campo de busca aceita os dois.)

## R12 — Baixa de saldo por perda ou ajuste (aprovada)

O **supervisor ou o gestor** pode dar baixa em parte do saldo do grupo de um produto (ex.: saco danificado, material perdido, ajuste de inventário).

- **Motivo obrigatório** e registro em **log** (quem, quando, quantidade, motivo, saldo antes e depois).
- A baixa só **reduz** o saldo; não altera o código do grupo. Se o saldo chegar a zero, o grupo fica esgotado (R9).
- Vendedor e caixa não fazem baixa.

## R13 — Escopo: apenas venda fracionada (aprovada)

O Granelado controla **somente a quantidade que o lojista disponibiliza para venda fracionada**. Ele **não propõe, não sugere e não inclui** nada que chegue à loja; quem inclui é o lojista. O **estoque normal da loja não é controlado** pelo Granelado.

- **Quantidade máxima configurada por produto** nas configurações (por quem tem a permissão de cadastrar produtos, R3). O limite é a **soma dos saldos de todos os grupos do produto**: a loja pode cadastrar **um ou mais grupos**, desde que a soma fique dentro do máximo. O máximo é **obrigatório** no cadastro do produto; se a loja o reduzir abaixo do saldo atual, nada é removido, e só não se pode incluir mais até o saldo cair.
- **Inclusão:** permitida quando o saldo total do produto mais a quantidade incluída não passa do máximo. Cada inclusão cria um **grupo novo**; nunca se acrescenta a um grupo existente (R6).
- **Compra de quantidade superior ao saldo cadastrado:** a loja **vende obrigatoriamente do estoque normal**, não do fracionado. O Granelado é para venda fracionada, não de grandes volumes. O botão **+** da tela de pedido é desabilitado ao chegar no saldo (R11).
- O sistema registra no pedido só até o saldo; o excedente, ou a venda inteira, é vendido do estoque normal, a critério da loja.
- **Estorno e produtos de fracionamento irreversível.** Há produtos que, depois de **cortados**, não voltam ao estado original (tubos, mangueiras, cabos, perfis). Para esses, o saldo **nunca** é devolvido, por nenhum motivo. Para os demais (fracionamento **reversível**, como pacotes ou sacos fechados), o supervisor ou gestor pode fazer **estorno**, **a seu critério**, para corrigir erros de usuários ou falhas e também em **devolução física** do produto, com **motivo obrigatório** e **log**. O produto devolvido volta com a **etiqueta original** (exceção à R9).
- O cadastro do produto indica se o fracionamento é **irreversível** (cortado) ou **reversível**. O padrão é **irreversível**, por segurança; quem tem a permissão de cadastrar produtos muda.
- Consequência para o design: a permissão "cancelar ou corrigir venda" passa a ser **"cancelar e estornar pedido"**, e o estorno só vale para produtos reversíveis.
- **Limites do estorno:** só vale se o grupo original não foi excluído e o saldo total depois do estorno não passa do máximo; se o grupo foi esgotado pelo próprio pedido, o estorno o reativa..

## R14 — Cadastro da loja (aprovada)

**Passo 1 — validar o e-mail.** Na tela inicial, o lojista digita o e-mail, o sistema envia um **código de 6 dígitos** (validade sugerida: 10 minutos, com "reenviar código" e limite de tentativas) e ele o digita. Só com o e-mail confirmado o formulário aparece. A loja **só é criada ao concluir** o formulário; quem desiste no meio não deixa cadastro pela metade.

**Passo 2 — formulário** (usado no **autocadastro** e no **cadastro feito pelo dono**), todos os campos obrigatórios:

- **CNPJ** (14 caracteres, numérico ou alfanumérico, validado, R5)
- **Nome da empresa**
- **Nome do responsável**
- **Celular do responsável** (obrigatório; é o contato da R15)
- **Senha**
- **Aceite dos termos de uso** (um clique)

O **telefone da empresa** foi retirado do cadastro (decisão do dono). O e-mail já vem validado do passo 1.

O **responsável** vira o **gestor** da loja. O painel do dono mostra os contatos (e-mail e celular) de cada loja, para o contato comercial (R15).

**Login depois do cadastro:** e-mail e senha. O código por e-mail serve só para o cadastro e para recuperar a senha.

**Lojas cadastradas pelo dono:** o gestor recebe um convite por e-mail e, no primeiro acesso, confirma o e-mail e define a senha (proposta do construtor).

**CNPJ:** só o dono da plataforma pode alterar (proposta do construtor, ainda a confirmar); os demais campos podem ser alterados pelo gestor.

Construção: o envio de e-mail exige um serviço próprio (o envio padrão do Supabase é só para testes) e, de preferência, o domínio próprio para o e-mail não cair no spam.

## R15 — Fim do teste e falta de pagamento (aprovada)

Depois dos 21 dias de teste, se a loja não paga, **o dono entra em contato** pelo celular do responsável (R14). O painel do dono lista as lojas com teste vencido ou pagamento em atraso, com os contatos.

**Acesso da loja:**
- Ao fim do teste (ou do período pago), começa uma **tolerância de 3 dias**, com **aviso visível na tela** da loja ("seu acesso será bloqueado em X dias").
- Passada a tolerância, o **acesso é bloqueado automaticamente**.
- O dono pode **prorrogar** o prazo de uma loja manualmente no painel (registrado em log) e **reativar** a loja quando o pagamento for confirmado.
- Os dados da loja são mantidos por **30 dias** após o fim da gratuidade, e o mesmo prazo vale depois do cancelamento de uma assinatura paga.

## R16 — Lojas parceiras: convite e acesso gratuito (aprovada)

O dono pode oferecer o sistema, sem custo, a lojistas parceiros que vão testá-lo, por **convite**.

- **Convite:** no painel, o dono informa o e-mail do parceiro e o sistema envia um link de **uso único**, com validade (sugestão: 7 dias para aceitar). O cadastro é o mesmo da R14, com validação do e-mail por código. O cadastro público (landing page) continua existindo, com os 21 dias de teste.
- **Acesso gratuito:** a loja nasce marcada como **parceira**, com um **fim do acesso gratuito** que o dono escolhe: uma **data** ou **"sem prazo"** (vale até o dono mudar). O dono pode alterar isso a qualquer momento no painel, e cada mudança fica no log.
- **Substitui o teste:** o acesso do convite **substitui** os 21 dias de teste; vale a data escolhida pelo dono.
- **Fim do prazo:** ao chegar a data, vale a R15 (tolerância de 3 dias com aviso na tela, depois bloqueio automático). O dono pode prorrogar ou passar a loja para o plano pago.
- **Rótulo:** a loja parceira recebe um **rótulo opcional** (por exemplo, "parceiro beta"), para identificação e filtro nos relatórios do painel.
- **Painel:** lista as lojas parceiras com rótulo e fim do acesso, e tem uma lista própria das parceiras **sem prazo**, para não ficarem esquecidas.

## R17 — Relatório de movimentações (aprovada)

Relatório de quantidades (R1), que **o gestor ou o supervisor** podem gerar **a qualquer momento**. Cada linha é **uma movimentação de um grupo**: se um pedido consome mais de um grupo, ele aparece em uma linha por grupo (mesmo número de pedido).

Colunas:
1. **Número do pedido** (em branco nas movimentações sem pedido: inclusão, baixa, exclusão, substituição)
2. **Código do grupo** (a etiqueta)
3. **Código da loja (SKU)** do produto
4. **Nome do produto**
5. **Data e hora** da movimentação
6. **Motivo** (em branco para venda normal)
7. **Usuário**, no formato **código do usuário - nome** (ex.: `0007 - Maria Souza`)
8. **Quantidade**, **com sinal** (−5 quando sai, +5 quando entra), para somar direto na planilha. Não há coluna de tipo: venda = pedido preenchido e motivo em branco.

Regras de geração:
- O relatório sempre pede um **período**, com filtro opcional por produto e por grupo, e exporta em planilha (CSV).
- Movimentações de grupos excluídos continuam aparecendo (a exclusão é lógica).
- Usuários inativados continuam aparecendo no histórico (usuário nunca é apagado).

## R18 — Código de usuário (aprovada)

Cada usuário recebe, ao ser criado, um **código sequencial dentro da loja** (0001, 0002…), dado automaticamente pelo sistema. O código **nunca é reaproveitado**, mesmo que o usuário seja inativado (usuários nunca são apagados). É usado no relatório de movimentações (R17), no formato `código - nome`.

## R19 — Conteúdo da etiqueta (aprovada)

A etiqueta do grupo traz **somente o QR code e o código numérico** correspondente (para digitar caso a leitura falhe). Não há nome do produto, unidade nem saldo impressos: o nome e os saldos aparecem na tela depois da leitura (R11). O tamanho continua servindo tanto a impressora comum quanto a térmica.

**Nome do produto na página de impressão (complemento do dono, 2026-12-08):** a página impressa mostra, **no topo**, o nome do produto das etiquetas daquela página, só para a pessoa identificá-las. O nome **não faz parte da etiqueta** (que segue só com QR e código numérico). Isso vale **só para a folha comum**, onde o nome se repete no topo de cada página impressa. Na **impressora térmica não sai nome**: só a etiqueta (QR e número).

O **código numérico** é um **número sequencial por loja**, dado automaticamente a cada grupo criado e **nunca reaproveitado** (mesmo critério da R18). O código não leva o CNPJ (R5); a separação entre lojas é garantida pelo sistema.

## R20 — Filtros do relatório de movimentações (aprovada)

Gestor e supervisor pedem o relatório da R17 por uma **opção própria na escolha de relatórios**, com estes filtros, **combináveis entre si**:

- **Período** (data inicial e final): **sempre obrigatório**.
- **Usuário**.
- **Produto** e/ou **grupo**.
- **Tipo de movimentação**.

Os filtros por usuário, produto e grupo valem sempre junto com o período. Os filtros funcionam mesmo sem a coluna "tipo" no relatório (a R17 identifica a venda por pedido preenchido e motivo em branco); o sistema sabe o tipo internamente.

Nota para a construção (banco de dados): a consulta precisa de índices por loja + período, usuário, produto e grupo, para continuar rápida com anos de histórico.

Tipos de movimentação (lista confirmada pelo dono): **venda**, **inclusão**, **baixa de saldo**, **estorno**, **exclusão de grupo** e **substituição de etiqueta**. O cancelamento de pedido não altera saldo (R8) e por isso não é movimentação de estoque.

## R21 — Auditoria por leitura de etiquetas (aprovada)

**Gestor e supervisor** podem fazer a auditoria física dos grupos pela leitura das etiquetas.

- **Abertura:** o gestor ou supervisor abre uma auditoria de **um produto** ou de **todos os produtos**; ela registra a data e quem a abriu.
- **Contagem:** lê-se o **QR de cada grupo** encontrado na loja e digita-se a **quantidade realmente encontrada**. O sistema mostra a **diferença** em relação ao saldo do sistema. A leitura de grupo esgotado ou excluído continua sendo rejeitada (R9).
- **Não conferidos:** os grupos ativos que não foram lidos aparecem numa lista de "não conferidos".
- **Encerramento:** gera o **relatório da auditoria**, com grupos conferidos, diferenças e não conferidos (somente quantidades, R2).
- **A auditoria nunca altera o saldo, nem automaticamente nem por botão dentro dela** (decisão do dono). As diferenças ficam **sempre a critério do gestor ou do supervisor**, que fazem as correções depois pelas ferramentas que já existem: baixa de saldo (R12), inclusão (R4), exclusão de grupo e substituição de etiqueta (R9). Se faltar saldo no sistema, a correção é uma **inclusão nova**, nunca soma a um grupo existente (R6).

Pedidos lançados durante a auditoria mudam o saldo; por decisão do dono, a tela da auditoria **avisa** quando houve movimentação do grupo depois de ele ser lido.

## R22 a R24 — Controle de acesso humano (aprovadas em 2026-12-10)

Texto completo, decisões e abordagens em [controle de acesso humano](2026-12-09-controle-de-acesso-humano-design.md). Resumo:

- **R22 — Expediente, escala e liberação temporária:** o gestor define dias e horário da loja (no fuso da loja) e a escala de cada subordinado, dentro do expediente. Fora disso a pessoa não acessa nada. O gestor não tem escala. Liberação temporária de até 24 horas, com motivo, pelo gestor ou pelo supervisor (para vendedor e caixa). Loja sem expediente não tem restrição.
- **R23 — Pausa de acesso:** gestor ou supervisor pausa e libera uma pessoa na hora, com motivo. Vale na próxima ação e não é desfeita pela liberação temporária. Pausar não é inativar (R18).
- **R24 — Aparelhos autorizados:** cada pessoa usa até 2 aparelhos aprovados, um por vez (sessão única). O primeiro é automático; os seguintes esperam o gestor ou o supervisor. O gestor aprova o próprio aparelho por código enviado ao e-mail dele. Tudo vai para o registro de atividades, e o gestor é avisado no painel.
- **Onde vale:** nas telas (proxy) e nas gravações do banco (mesmas tabelas da R15). A leitura direta pela API com sessão válida em aparelho não autorizado é um ponto em aberto registrado em `docs/publicacao.md`.

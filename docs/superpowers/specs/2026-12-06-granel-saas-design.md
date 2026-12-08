# Granelado — Design do sistema (SaaS multiloja de estoque fracionado)

Data: 2026-12-07 · Status: aprovado pelo dono do projeto em 2026-12-07

Este documento foi atualizado com todas as regras de negócio aprovadas (R1 a R21), que estão detalhadas em [regras de negócio](2026-12-06-granelado-regras-de-negocio.md). Em caso de dúvida sobre uma regra, vale o texto daquele documento.

## 1. Intenção e porquê

Lojas de material de construção vendem alguns itens **fracionados**: tubo de PVC por metro, cabos e mangueiras por metro, cimento por quilo, pregos por pacote. Quando a loja decide disponibilizar uma quantidade de um produto para venda fracionada, ninguém sabe ao certo quanto sobrou dela.

O Granelado é um sistema na internet (SaaS), usado pelo navegador, que controla **somente o saldo dessa quantidade disponibilizada para venda fracionada**, com etiquetas QR, para que o saldo seja confiável e auditável. Ele **não** controla o estoque normal da loja, não registra compras, preços nem pagamentos, e não se integra a outros sistemas (R1, R2, R13).

O dono do projeto é pessoa física, leigo em desenvolvimento, e vende o sistema por assinatura mensal a várias lojas.

Referência visual: `TELA DE PEDIDO.png`, adaptada pelas regras R2, R6, R7 e R11 (sem preço; mostra o saldo total, o grupo aberto e os demais grupos).

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Saldo confiável por produto na venda fracionada, sempre atualizado.
- Venda rápida no balcão: o vendedor lê o QR do grupo, ajusta a quantidade com + e − e lança o pedido.
- Caixa que vê os pedidos do dia e libera cada um depois de cobrado (a cobrança é feita no sistema da loja).
- Rastreabilidade: relatório de movimentações por pedido, grupo, usuário e produto.
- Várias lojas isoladas no mesmo sistema (multiloja/multitenant), sem personalização visual.
- Cadastro de lojas por conta própria (landing page/Instagram), por convite do dono (lojas parceiras) e pelo painel do dono.

**Não-objetivos**
- Controlar o estoque normal da loja, registrar compras, preços, pagamentos ou emitir nota fiscal.
- Integração automática com outros sistemas (só exportação manual de relatórios de quantidade).
- Devolução de saldo ao estoque, exceto o estorno em produtos reversíveis (R13).
- White-label ou personalização por loja; modo offline.
- Dados críticos/sensíveis (o sistema não trata dados financeiros nem pessoais sensíveis).

**Anti-objetivos (seria fracasso mesmo funcionando)**
- Uma loja ver dados de outra.
- Exigir trabalho manual demorado do vendedor no balcão.
- O sistema propor ou incluir estoque por conta própria (quem inclui é sempre o lojista).
- Colocar a conta pessoal do dono em risco por causa dos pagamentos.

## 3. Restrições

- Escala: poucos milhares de **lojas**.
- Exige internet (restrição do produto; as lojas devem se adequar).
- Funciona no navegador (computador, tablet, celular). A câmera do celular lê o QR; exige https.
- O dono vende como pessoa física, sem empresa por enquanto; cobrança manual no início (seção 9).
- O dono conhece um pouco de Django e PostgreSQL, mas quer experimentar Next.js + Supabase; o código deve ser claro e comentado.
- Linguagem do sistema e do manual: português do Brasil, simples, para leigos.

## 4. Papéis e permissões

Cinco níveis fixos: **dono da plataforma**, **gestor**, **supervisor**, **vendedor** e **caixa**.

Permissões são **interruptores por pessoa**, em uma lista fechada de ações, com valores **padrão por nível**; o gestor ajusta por pessoa num painel de configurações.

Padrão proposto (editável pelo gestor):

| Ação | Vendedor | Caixa | Supervisor | Gestor |
|---|---|---|---|---|
| Lançar pedido (tela do vendedor) | ✔ | | ✔ | ✔ |
| Ver pedidos do dia e liberar pedido (caixa) | | ✔ | ✔ | ✔ |
| Incluir estoque fracionado e imprimir etiquetas (R4, R9) | | | ✔ | ✔ |
| Baixa de saldo, excluir grupo, substituir etiqueta (R9, R12) | | | ✔ | ✔ |
| Cancelar e estornar pedido (R8, R13) | | | ✔ | ✔ |
| Gerar relatórios de movimentações (R17, R20) | | | ✔ | ✔ |
| Auditoria por leitura de etiquetas (R21) | | | ✔ | ✔ |
| Cadastrar produtos, código da loja, máximo e reversibilidade (R3, R13) | | | liberável | ✔ |
| Gerenciar usuários da loja | | | liberável | ✔ |
| Configurações da loja | | | | ✔ |

Regras:
- Ninguém dentro da loja promove alguém a gestor. O primeiro gestor é o responsável que cadastrou a loja (R14), ou quem o dono indicar. Se o gestor sair, o dono troca pelo painel do dono.
- Travas (decisão do construtor): ninguém altera as próprias permissões; ninguém concede uma permissão que não tem; toda mudança de permissão fica registrada (quem, o quê, quando).
- Cada usuário tem um **código sequencial dentro da loja** (0001, 0002…), nunca reaproveitado; usuários são inativados, nunca apagados (R18).

## 5. Estoque fracionado, produtos e etiquetas

**Produto (R3, R10, R13).** Cadastro com: nome; **código da loja (SKU)** obrigatório, único por loja (ignora maiúsculas e espaços nas pontas), pesquisável, editável com log, com botão "Gerar código" (UUID v4) que libera o "CONFIRMAR"; unidade de venda; unidade de compra e conversão; menor fração vendável; **quantidade máxima** para venda fracionada (obrigatória); e se o fracionamento é **irreversível** (padrão, cortado) ou **reversível**. Produtos são inativados, nunca apagados.

**Grupo (R6).** Cada inclusão (R4) cria **um grupo**: um **código único** e um **saldo** na unidade de venda. O grupo é o "indivíduo": não há código por metro nem por pacote. A soma dos saldos dos grupos de um produto é o saldo do produto e **nunca passa da quantidade máxima**. Nunca se acrescenta nada a um grupo existente.

**Inclusão (R4).** Só gestor ou supervisor. Informa produto, quantidade total, quantidade de cópias da etiqueta e **motivo obrigatório**; fica no log. O sistema nunca propõe nem inclui nada por conta própria.

**Etiqueta (R6, R19).** Traz **somente o QR code e o código numérico** do grupo. O código numérico é um **número sequencial por loja**, nunca reaproveitado, e não leva o CNPJ. As cópias de um grupo têm o mesmo código; a cópia pode ter um traço de corte como guia (o sistema não o registra). Tamanho que sirva tanto a impressora comum quanto a térmica. Reimprimir cópias de um grupo ativo é permitido, com log.

**Ciclo de vida do grupo (R9, R12, R13).**
- **Esgotado:** o saldo chegou a zero.
- **Baixa de saldo** por perda ou ajuste: supervisor/gestor, com motivo e log.
- **Excluir grupo:** supervisor/gestor, motivo obrigatório; exclusão **lógica** (invisível, sem restauração, fora do saldo).
- **Substituir etiqueta:** exclui o grupo e cria outro com o mesmo saldo e a data de entrada herdada, com log.
- O sistema **rejeita a leitura de código de grupo esgotado ou excluído** e registra a tentativa. Contadores só crescem.
- **Estorno (R13):** só em produtos reversíveis, a critério de supervisor/gestor, com motivo e log; o grupo original não pode estar excluído e o saldo total depois do estorno não pode passar do máximo. Se o pedido esgotou o grupo, o estorno o reativa. Produtos irreversíveis nunca têm saldo devolvido.

## 6. Fluxo de venda (R7, R8, R11)

1. **Vendedor** lê o QR da etiqueta do grupo de onde tirou (ou busca o produto por nome ou código da loja). A tela mostra o nome do produto, o **saldo total**, o **saldo do grupo aberto** e, em "…", os demais grupos. A quantidade é ajustada com **+ e −** (de uma fração mínima por toque), nunca fica negativa e **o + é desabilitado quando não há saldo total suficiente** (o excedente é vendido do estoque normal, fora do sistema). Campo de **observação** (ex.: nome do cliente). Sem preço.
2. **Recomendação (R7):** consumir o grupo aberto antes de outro. O sistema avisa, deixa continuar e registra o aviso ignorado. O grupo debitado é o da etiqueta lida; no complemento, o vendedor escolhe na tela, numa lista com saldos, de qual grupo tirou o resto.
3. Ao confirmar, o sistema gera o **número do pedido** (um produto por pedido; sequencial que reinicia todo dia, com data e hora no fuso da loja, padrão Brasília) e **baixa o saldo** na hora. O pedido fica **aguardando pagamento**. O vendedor anota o número numa papeleta para o cliente.
4. **Caixa** vê a lista dos pedidos do dia da loja (pode chamar o vendedor, que aparece em cada pedido), cobra **no sistema da loja** e marca o pedido como **liberado**. O caixa não lê etiqueta. A entrega não é confirmada.
5. **Pedido não pago:** fica em aberto até supervisor ou gestor cancelar (com motivo e log); cancelar **não muda o saldo**. Pedidos pendentes de dias anteriores aparecem em avisos. Recomenda-se conferir o relatório de fim de expediente no mesmo dia; não é obrigatório.

## 7. Relatórios (R17, R20)

Gerados por gestor ou supervisor, a qualquer momento, em tela e exportados em planilha (CSV). Só quantidades (R2).

**Relatório de movimentações** (uma linha por grupo movimentado; um pedido que consome dois grupos gera duas linhas): número do pedido (vazio fora de venda), código do grupo, código da loja (SKU), nome do produto, data e hora, motivo (vazio na venda normal), usuário no formato `código - nome`, e quantidade **com sinal** (−5 sai, +5 entra).

**Filtros combináveis:** período (**sempre obrigatório**), usuário, produto, grupo e tipo de movimentação (venda, inclusão, baixa de saldo, estorno, exclusão de grupo, substituição de etiqueta).

Há também o **relatório de fim de expediente** (pedidos não liberados, entradas e exceções do dia), gerável a qualquer momento.

## 7b. Auditoria por leitura de etiquetas (R21)

Gestor ou supervisor abre uma auditoria de um produto ou de todos, lê o QR de cada grupo e digita a quantidade encontrada. O sistema mostra a diferença para o saldo e lista os **grupos não conferidos**; ao encerrar, gera o relatório da auditoria. **A auditoria nunca altera o saldo**: as correções ficam sempre a critério do gestor ou supervisor, pelas ferramentas já existentes (baixa, inclusão, exclusão de grupo, substituição de etiqueta). A tela avisa se o grupo teve movimentação depois de lido (decisão do dono).

## 8. Cadastro de lojas, teste gratuito e parceiros

**Autocadastro (R14).** Passo 1: o lojista digita o e-mail e informa um **código de 6 dígitos** recebido por e-mail (10 minutos, com reenvio e limite de tentativas). Passo 2: formulário com **CNPJ** (14 caracteres, numérico ou alfanumérico como o novo padrão da Receita, validado, único, sem consulta à Receita; filiais são lojas separadas, R5), **nome da empresa**, **nome do responsável**, **celular do responsável**, **senha** e **aceite dos termos de uso**. A loja só é criada ao concluir. O responsável vira o **gestor**. Login depois: e-mail e senha (o código serve só no cadastro e na recuperação de senha). Só o dono altera o CNPJ depois.

**Cadastro pelo dono.** O dono cadastra a loja e o gestor recebe um convite por e-mail; no primeiro acesso confirma o e-mail e define a senha.

**Teste gratuito (R15).** 21 dias sem cartão. Ao fim, **tolerância de 3 dias** com aviso na tela, depois **bloqueio automático**. O dono contata a loja pelo celular do responsável, e pode **prorrogar** ou **reativar** no painel (com log). Dados guardados por **30 dias** após o fim da gratuidade ou após o cancelamento de uma assinatura paga.

**Lojas parceiras (R16).** O dono envia um **convite** por e-mail (link de uso único, 7 dias para aceitar). A loja nasce marcada como **parceira**, com **fim do acesso gratuito** escolhido pelo dono (uma data ou "sem prazo"), alterável no painel com log. O acesso do convite **substitui** o teste de 21 dias; no fim do prazo vale a tolerância da R15. **Rótulo opcional** (ex.: "parceiro beta"). O painel lista as parceiras e, em lista própria, as "sem prazo".

**Proteções no cadastro (decisão do construtor):** confirmação de e-mail por código, proteção contra robôs, aceite dos termos de uso e da política de privacidade. O envio de e-mail exige um serviço próprio (o envio padrão do Supabase serve só para testes) e, de preferência, o domínio próprio para não cair no spam.

## 9. Painel do dono da plataforma

Área restrita dentro do mesmo sistema (mesmo login, papel de dono):
- Lista de lojas com status (teste, ativa, tolerância, bloqueada, parceira), data de entrada e **contatos** (e-mail e celular do responsável).
- Lista de lojas com **teste vencido ou pagamento em atraso** (R15) e das parceiras (R16).
- Criar, convidar, bloquear, reativar e prorrogar lojas; trocar gestor; alterar CNPJ.
- Registro de pagamentos: marcar assinatura como paga e até quando.
- Indicadores simples de uso, em saídas de estoque e não em dinheiro (lojas, produtos, pedidos, lojas com pouco uso).
- Acesso de suporte aos dados de uma loja, **registrado em log**.

O conteúdo exato do painel do dono será definido depois (ponto em aberto, seção 14).

## 10. Cobrança

**Plano único mensal: R$ 197,00** por CNPJ, sem desconto para filiais por enquanto (R5).

Primeira versão: **manual**. A loja paga por Pix numa conta separada (não a pessoal do Mercado Pago); o dono marca como paga no painel; o sistema libera ou bloqueia a loja. A camada de pagamento é feita de forma **trocável**, para ligar um gateway automático (Asaas, Mercado Pago, Stripe etc.) depois, sem refazer o resto. O dono deve consultar um contador sobre a forma de vender o SaaS de modo regular (ex.: formalizar como MEI); isso não é decisão técnica.

## 11. Landing page

Páginas públicas no mesmo projeto Next.js (mesmo endereço do sistema), com apresentação, plano e botão de cadastro; o Instagram aponta o link para ela. Texto e imagens editáveis sem mexer no sistema.

## 12. Tecnologia e hospedagem

- **Next.js** (front-end e servidor) + **Supabase** (banco PostgreSQL e login) + **Vercel** (hospedagem) + **serviço de envio de e-mail** (a escolher na construção; ex.: Resend).
- **Multiloja:** um único banco; cada registro com a coluna da loja; regras de acesso no banco (RLS) para cada usuário ver só a sua loja. Exigem testes automatizados específicos de isolamento antes de qualquer loja real entrar.
- **Banco:** índices por loja + período, usuário, produto e grupo (R20); unicidade do código da loja por loja; contadores sequenciais por loja (grupo, usuário, pedido do dia) que nunca reaproveitam números; exclusões sempre lógicas.
- Planos gratuitos de Vercel e Supabase só para desenvolvimento e testes; planos pagos antes de abrir para as lojas (conferir termos vigentes).

**Controle de versão:** Git com repositório **privado no GitHub**, ligado à Vercel para publicação automática e links de pré-visualização. O desenho do banco fica versionado em arquivos de migração junto do código.

**Fluxo de trabalho:** versão principal (a que as lojas usam) + um ramo curto para cada função nova, testado no link de pré-visualização da Vercel antes de entrar na principal.

## 13. Abordagens consideradas

| Tema | Opções | Escolha | Por quê |
|---|---|---|---|
| Separação das lojas | 1 banco com coluna da loja / banco por loja / instalação por loja | 1 banco | Simples e barato para milhares de lojas |
| Códigos | por produto / por peça / um por metro / **um por grupo** | um por grupo (R6) | Sem imprimir a cada corte; a etiqueta tem só QR e número |
| Leitura do QR | câmera no navegador / aplicativo / leitor USB | câmera no navegador | Sem instalar; leitor pode vir depois |
| Unidades | unidade fixa / tudo peças / compra+venda+conversão | compra+venda+conversão | Combina com fracionar |
| Internet | exige / offline sincronizado / offline sem registro | exige | Mais simples e seguro |
| Etiquetas | térmica / comum / gráfica | formato servindo comum e térmica | Cada loja decide |
| Tecnologia | Django / Next.js+Supabase / sem código | Next.js + Supabase | Escolha do dono (queria experimentar) |
| Hospedagem | Vercel+Supabase / outra plataforma / VPS | Vercel + Supabase | Menos manutenção |
| Controle de versão | GitHub / GitLab ou Bitbucket / sem Git | GitHub privado | Melhor integração com Vercel e Supabase |
| Fluxo de trabalho | tudo na principal / principal + ramo por função / principal + desenvolvimento + testes | principal + ramo por função | Seguro e simples |
| Níveis de usuário | 4 fixos / 2 / personalizáveis | 5 níveis com interruptores | Pedido do dono |
| Painel do dono | no mesmo sistema / site separado / painel da Supabase | no mesmo sistema | Um só código |
| Entrada de lojas | só dono / autocadastro / autocadastro com aprovação | autocadastro + convite + cadastro pelo dono | Pedido do dono (Instagram, parceiros) |
| Teste | teste sem cartão / pagar de início / plano grátis limitado | teste sem cartão | Converte melhor vindo de rede social |
| Login | e-mail+senha / só código por e-mail / os dois | e-mail+senha, código só no cadastro e na recuperação | Hábito do lojista, sem depender do e-mail a cada entrada |
| Fim do teste | bloqueio no 22º dia / tolerância de 3 dias / sem bloqueio automático | tolerância de 3 dias | Dá tempo para o contato do dono |
| Cobrança | formalizar+gateway / PF+gateway / manual | manual na primeira versão | Evita risco na conta pessoal |

## 14. Pontos em aberto

**Para o dono decidir depois (não bloqueiam a construção inicial):**
- **Termos de uso e política de privacidade:** quem escreve e o que dizem; necessários antes de abrir o cadastro público.
- **Conteúdo do painel do dono:** o que mais mostrar além do descrito na seção 9.
- **Endereço (domínio):** será configurado na Vercel; também ajuda o e-mail a não cair no spam.
- **Contador:** consultar sobre vender o SaaS como pessoa física.

**Para o construtor resolver com o dono quando chegar na tela:**
- Tamanho exato da etiqueta e formato do QR.
- Layout do relatório exportado e da lista de pedidos do caixa.

## 15. Escopo sugerido para a primeira versão

1. Estrutura multiloja, login e cadastro com validação de e-mail por código, e os cinco níveis com interruptores de permissão.
2. Cadastro de produtos (código da loja, unidades, máximo, reversibilidade).
3. Inclusão de estoque fracionado, grupos e geração de etiquetas (QR + código numérico).
4. Tela do vendedor (leitura do QR, + e −, complemento por grupo) e tela do caixa (lista do dia, liberar).
5. Baixa, exclusão de grupo, substituição de etiqueta, cancelamento e estorno.
6. Relatório de movimentações com filtros e exportação; relatório de fim de expediente; auditoria por leitura de etiquetas (R21).
7. Painel do dono: lojas, contatos, convite de parceiros, teste, tolerância e bloqueio, cobrança manual.
8. Landing page.
9. Testes de isolamento entre lojas antes de qualquer loja real.

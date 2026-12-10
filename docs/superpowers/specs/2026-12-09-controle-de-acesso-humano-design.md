# Controle de acesso humano: expediente, escala, pausa e aparelhos (R22 a R24)

Data: 2026-12-09. Estado: **aprovado pelo dono em 2026-12-10**. Complementa [regras de negócio](2026-12-06-granelado-regras-de-negocio.md) (R1 a R21) e o [design](2026-12-06-granel-saas-design.md).

## 1. Intenção
O objetivo do Granelado é dar ao lojista um controle seguro do que é vendido fracionado. A maior falha dessas lojas é humana: o funcionário erra ou age em proveito próprio. Hoje qualquer login válido lança pedido a qualquer hora e de qualquer aparelho, e o desvio só aparece em auditoria tardia.

Dois casos reais que o dono apontou:
1. O funcionário passa usuário e senha a um terceiro, que lança pedido durante o dia.
2. O funcionário entra na loja, em sua folga, e lança pedido indevido.

Meta: o uso indevido deve ser **impedido** e, quando acontecer, **visível na hora**, sem travar a loja.

## 2. Metas, não metas e anti-metas
- **Metas:** impedir lançamento fora do expediente e da escala; permitir que gestor ou supervisor corte o acesso de uma pessoa na hora; impedir que um aparelho desconhecido use um login; registrar tudo em log.
- **Não metas (por enquanto):** PIN a cada lançamento, localização por GPS, aviso por WhatsApp, reconhecimento biométrico.
- **Anti-metas (seria falha mesmo que funcione):** a loja parar esperando aprovação; o sistema ficar lento; o gestor perder o controle por exceções que ninguém vê.

## 3. Regras

### R22. Expediente da loja e escala
- O gestor define o **expediente da loja** (hora de abrir e de fechar) e os **dias da semana** em que a loja funciona. Vale o **fuso da loja** (`stores.timezone`), não o do aparelho.
- O gestor define a **escala de cada subordinado** (supervisor, vendedor, caixa): dias da semana e horário de início e fim, sempre **dentro do expediente da loja**. A escala do supervisor também é definida pelo gestor.
- Fora do expediente da loja, ou fora da escala do usuário, o usuário **não acessa nada** (nem consulta). Vê apenas a tela "fora do seu horário".
- O **gestor não tem escala**: ele acessa a qualquer hora, porque precisa poder resolver problemas. Os acessos do gestor aparecem no log como os dos demais.
- **Liberação temporária:** o gestor (ou o supervisor, para vendedor e caixa) libera um usuário fora da escala, com **hora para acabar** e **motivo**. Serve para inventário e hora extra.
- Uma loja sem expediente definido funciona como hoje, sem restrição de horário (as lojas existentes não são afetadas até o gestor configurar).

### R23. Pausa de acesso
- O gestor ou o supervisor **pausa** um usuário na hora, com motivo, e depois o **libera**. O supervisor pausa só vendedor e caixa; não pausa outro supervisor nem o gestor.
- A pausa vale imediatamente: quem estiver com a tela aberta é barrado na **próxima ação ou página**.
- Pausa não é inativação (R18): o usuário continua cadastrado e volta quando for liberado.
- Pausa, liberação, motivo e autor ficam no log.

### R24. Aparelhos autorizados
- Cada usuário usa só **aparelhos autorizados**. O aparelho é reconhecido por um **código aleatório guardado no navegador** (não por impressão digital do aparelho).
- O **primeiro aparelho** de cada pessoa é autorizado automaticamente quando ela conclui o cadastro (convite ou criação da loja).
- Do **segundo** aparelho em diante, o login fica **aguardando aprovação**. O gestor ou o supervisor recebe o aviso no painel e aprova ou recusa com um toque. O supervisor aprova aparelhos de vendedor e caixa; só o gestor aprova os do supervisor; os do gestor são aprovados por código enviado ao próprio e-mail dele.
- Aparelho aprovado vale **até ser revogado**. Não pede aprovação de novo a cada dia.
- **Limite de 2 aparelhos ativos por pessoa.** Para aprovar um terceiro, é preciso revogar um.
- **Sessão única:** se o mesmo usuário entra em outro aparelho, a sessão do primeiro é encerrada e o gestor é avisado no painel.
- Aprovação, recusa, revogação, derrubada de sessão e tentativa de aparelho desconhecido ficam no log.
- Aparelho não autorizado: o usuário vê só a tela "aguardando aprovação do aparelho" e **não acessa nada**.

## 4. Abordagens consideradas
| Abordagem | Resultado |
|---|---|
| Só impedir por escala (R22) | Resolve a folga, mas a senha emprestada dentro do horário passa. |
| Só avisar o gestor na hora | Simples, mas depende de alguém estar olhando; o lançamento já aconteceu. |
| **Impedir (escala, pausa, aparelhos) com aviso e log (escolhida pelo dono)** | Cobre os dois casos; o aviso cobre o que não dá para impedir. |
| PIN a cada lançamento | Deixado para depois: o PIN também pode ser passado e deixa cada pedido mais lento. |

Para a senha emprestada, o dono escolheu **aparelhos autorizados**, desde que **não gere gargalo**.

## 5. Decisões do dono (registradas)
- Fora da escala ou pausado: acesso a **nada**.
- Quem aprova aparelhos: **gestor ou supervisor**, com as limitações acima.
- Primeiro aparelho automático; limite de 2; sessão única.

## 6. Decisões minhas, para o dono conferir
- Gestor sem escala (acesso sempre liberado), para ele nunca ficar trancado fora da própria loja.
- Aparelho identificado por código no navegador, que é rápido de checar e não exige instalar nada. Quem apagar os dados do navegador precisará de nova aprovação.
- O aviso ao gestor é no painel do sistema. E-mail automático fica para depois (depende do SMTP em produção).
- Loja sem expediente configurado continua sem restrição, para não bloquear lojas existentes.

## 7. Restrições técnicas
- Sem gargalo: a verificação de escala, pausa e aparelho entra **na mesma consulta de acesso** que o `proxy.ts` já faz (`my_access`), sem ida extra ao banco.
- As verificações valem também no banco: as funções que lançam ou alteram dados recusam usuário fora da escala, pausado ou em aparelho não autorizado, para que um cliente alterado não contorne o proxy.
- Exclusões lógicas, nunca apagar (R18). Mudanças de configuração geram log.
- Migration nova (`0019`); as 18 anteriores não mudam. Testes pgTAP para cada regra, incluindo o isolamento entre lojas (teste 200 atualizado).

## 8. Fica a critério do construtor
Nomes de tabelas e funções; desenho das telas (configuração de escala, lista de aparelhos, fila de aprovação, aviso no painel); texto das mensagens; formato do código do aparelho e sua validade no navegador.

## 9. Pontos em aberto (não bloqueiam)
- Feriados e folgas pontuais: por ora, o gestor usa a pausa ou ajusta a escala.
- Aviso por e-mail e WhatsApp, PIN por lançamento: fase futura, se os parceiros pedirem.

# Granelado — roteiro de publicação

Estado em 2026-12-10. **Nenhuma loja real entra antes de todos os itens "Antes de abrir" estarem marcados.**
O que é com você está marcado **(você)**; o que posso fazer sozinho, **(Claude)**.

## 1. O que já está pronto e testado

- Todas as funções do plano (Tarefas 1 a 24, incluindo o controle de acesso humano da Fase 6: expediente, escala, pausa e aparelhos), em ramos empilhados no GitHub (`feat/...`). **Nada foi unido ao `main` ainda**, de propósito: o banco da nuvem ainda não tem tabelas.
- 557 testes no banco (`npm run test:db`), 55 no TypeScript (`npm run test`), build limpo (`npm run build`).
- **Isolamento entre lojas:** `supabase/tests/200_isolation_full.sql` povoa duas lojas e prova que um usuário da loja A não lê nem altera nada da loja B (leituras, 18 funções de escrita, relatórios, auditoria, convites, contadores e, desde a Fase 6, escalas, liberações, pausas, aparelhos e avisos) e que o visitante não chama nenhuma função da loja. Foi conferido com falhas plantadas de propósito (acesso direto liberado e política de linha aberta): o teste acusou as duas. Na Fase 6 plantei também uma falha em `device_target` (tirei o filtro de loja de `decide_device` e `revoke_device`) e o teste acusou.
- Dono, parceiros, tolerância e bloqueio, auditoria, relatórios e página inicial prontos.

## 2. Antes de abrir (checklist)

### Contas e custos
- [ ] **(você)** Planos **pagos** da Vercel e do Supabase. Os gratuitos servem só para teste; conferir os termos vigentes (uso comercial, backup, limites).
- [x] **(feito; DNS na Vercel, www no ar)** Domínio próprio e apontar para a Vercel.
- [x] **(feito; domínio verificado no Resend)** Conta no serviço de e-mail (sugestão: Resend) e, no domínio, os registros **SPF, DKIM e DMARC**, para os códigos de e-mail não caírem no spam.

### Banco da nuvem
- [x] **(feito em 2026-12-10, sem erro; use `--remote`, pois o CLI 3.5.0 mira o banco local por padrão)** Ligar o projeto local ao da nuvem (`supabase link`) e enviar as migrações `0001` a `0022` (`supabase db push`). **As migrações `0019` a `0022` (controle de acesso humano) sobem junto com as `0001` a `0018`, no mesmo envio:** a nuvem ainda está vazia, então não há dados a migrar. Só depois do envio decidimos o `db push`; ele não foi feito. A **senha do banco é digitada só por você**; nunca me passe.
- [ ] **(você + Claude)** Rodar os testes de banco contra uma cópia antes do envio (já passam localmente).
- [x] **(feito)** Em Authentication, configurar o SMTP do serviço de e-mail e colar `supabase/templates/codigo.html` nos modelos "Confirm signup" e "Magic link"; validade do código de 10 minutos (600 s).
- [ ] **(você)** Ativar backup diário (plano pago) e, uma vez, testar a restauração.

### Variáveis na Vercel (Project → Settings → Environment Variables)
| Nome | Valor | Observação |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto | pública |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave anon/publishable | pública |
| `SUPABASE_SERVICE_ROLE_KEY` | chave de serviço | **Secret, sem `NEXT_PUBLIC`.** Só você cola; nunca me passe |
| `CONTATO_DONO` | texto livre, ex.: "WhatsApp (11) 90000-0000" | aparece na tela de bloqueio |
| `CONTATO_EMAIL` | e-mail público | opcional; o padrão já é automalabs9@gmail.com |

### Conta do dono
- [ ] **(você)** Criar a sua conta no sistema (primeiro acesso por e-mail) e me avisar o e-mail para eu montar o comando que a registra como dono (`insert into platform_owners`). Você executa no painel SQL do Supabase.

### Textos e regras do negócio
- [ ] **(você)** **Termos de uso e Privacidade definitivos.** Hoje as páginas têm texto provisório, marcado como tal.
- [ ] **(você)** Conversa com o **contador**: como emitir a cobrança, impostos do plano de R$ 197,00 e o modelo de recibo.
- [ ] **(você)** Pix em **conta separada** para as mensalidades; definir como você confirma o pagamento (o painel do dono registra "pago até").

### Teste real
- [ ] **(você + Claude)** Em um **celular de verdade**: abrir a câmera, ler uma etiqueta, fazer um pedido e finalizar no caixa. Imprimir etiquetas em **folha comum** e em **impressora térmica** e conferir o tamanho e a leitura do QR.
- [ ] **(você + Claude)** Controle de acesso humano em **celular de verdade** (segundo aparelho): vendedor entra em outro celular → aparece o aviso para o gestor → gestor aprova → o vendedor passa a lançar e o primeiro celular perde a sessão. Gestor entrando em um aparelho novo: confirmar por código de e-mail (`/aparelho/confirmar`). Conferir também loja com expediente restrito e uma pessoa pausada.
- [ ] **(você + Claude)** Fluxo completo na nuvem: cadastro por e-mail, convite de parceiro, tolerância e bloqueio (mudando o prazo pelo painel).

### Liberação
- [ ] **(Claude)** Unir os ramos ao `main`, na ordem, depois que a nuvem estiver funcionando, e marcar a versão.
- [ ] **(você)** Só então divulgar o endereço (Instagram) e convidar as primeiras lojas.

## 3. Pontos em aberto (não bloqueiam a abertura, mas precisam de decisão)

- **Leitura direta pela API (R22 a R24):** a trava do banco por horário, escala, pausa e aparelho vale para **gravações** (as mesmas 6 tabelas do bloqueio por falta de pagamento: products, groups, movements, orders, audits, audit_items). As **telas** são barradas pelo `proxy`. Quem chamar a API diretamente com uma sessão válida, num aparelho não autorizado ou fora do horário, ainda conseguiria **ler** as tabelas liberadas ao navegador (não consegue gravar). Decidir se vale fechar também a leitura (custo: uma checagem em cada consulta) ou aceitar o risco, já que um login válido já enxerga esses dados em qualquer aparelho aprovado.
- **Aviso ao gestor só no painel:** não há e-mail nem WhatsApp quando surge aparelho novo ou sessão derrubada; depende do SMTP em produção.
- **Feriados e folgas pontuais:** por ora o gestor usa a pausa ou ajusta a escala.
- **Envio automático do convite de parceiro por e-mail:** hoje o painel mostra o link e você o envia. Depois do e-mail configurado, dá para enviar sozinho.
- **Apagar dados 30 dias depois do fim do acesso (R15):** a regra está escrita, mas **ainda não existe rotina que apague**. Decidir se será manual (você pede) ou automática, e como avisar a loja.
- **Tamanho exato da etiqueta** e margens: ajustar depois do teste de impressão.
- **Gestor excluído não volta pela tela:** para reaproveitar a pessoa, cadastrar de novo (ou criar o botão "reativar gestor").
- **Cobrança é manual:** o painel registra "pago até"; não há integração com Pix.
- **Texto da página inicial e contato** podem ser mudados a qualquer momento.

## 4. Como rodar tudo localmente

```
supabase start          # banco local (precisa do Docker)
supabase db reset       # recria o banco com todas as migrações
npm run test:db         # 557 testes do banco
npm run test            # testes do TypeScript
npm run build           # build de produção
```

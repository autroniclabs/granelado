# Granelado — Plano de construção

> **Para quem executa (agentes):** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa a tarefa. Os passos usam caixas `- [ ]`.

**Objetivo:** construir o Granelado, SaaS multiloja que controla o saldo de produtos vendidos fracionados, com grupos de estoque etiquetados por QR, pedidos, relatórios, auditoria e painel do dono.

**Arquitetura:** a regra de negócio que mexe em saldo mora em **funções SQL (RPC) no Postgres do Supabase**, dentro de transação, protegidas por RLS e permissões; o Next.js (App Router, TypeScript) só chama essas funções e desenha as telas. Funções puras (CNPJ, SKU, estado de acesso, CSV) ficam em `src/lib` com testes Vitest; as funções SQL e o isolamento entre lojas são testados com pgTAP (`supabase test db`).

**Stack:** Next.js + TypeScript, Supabase (Postgres, Auth com código por e-mail, RLS), Vercel, Vitest, pgTAP, `qrcode` (gerar QR), `@zxing/browser` (ler QR pela câmera), Resend por SMTP (e-mail).

**Spec:** `docs/superpowers/specs/2026-12-06-granel-saas-design.md` (design aprovado) e `docs/superpowers/specs/2026-12-06-granelado-regras-de-negocio.md` (regras R1 a R21, que prevalecem em caso de dúvida).

## Restrições globais

- Idioma da interface e das mensagens: **português do Brasil**, simples, para leigos. Código e comentários explicativos em português claro (o dono é leigo).
- Quantidades: `numeric(14,3)` no banco e **string decimal** no TypeScript (nunca `float`). Toda quantidade é múltiplo da `min_fraction` do produto.
- Nenhum preço, valor ou pagamento do cliente final em lugar nenhum (R2).
- Toda tabela de loja tem `store_id` e RLS ligada. Uma loja **nunca** vê dados de outra (anti-objetivo).
- O projeto Supabase foi criado com a Data API ligada, **RLS automática ligada** e **exposição automática de tabelas e funções desligada**: toda migração dá `grant` explícito (`select` nas tabelas lidas pelo cliente e `execute` só nas funções públicas, para o papel `authenticated`) e `revoke` do papel `anon` onde não couber.
- Exclusões são **lógicas**; usuários e produtos são inativados, nunca apagados. Contadores (código do grupo, código do usuário, número do pedido do dia) só crescem e nunca reaproveitam número.
- CNPJ: 14 caracteres sem pontuação (12 primeiros números ou letras maiúsculas, 2 últimos dígitos verificadores), com verificadores válidos, único, sem consulta à Receita (R5).
- Código da loja (SKU): obrigatório, único por loja ignorando maiúsculas e espaços nas pontas (R3).
- Acesso: teste de 21 dias, tolerância de 3 dias, depois bloqueio; guarda de dados de 30 dias (R15).
- Plano único R$ 197,00 por mês; cobrança manual na v1, camada de pagamento trocável.
- Câmera exige https (Vercel já fornece). Sem modo offline.
- Migrações versionadas em `supabase/migrations/`. Trabalho em ramo curto por função, com pré-visualização da Vercel antes de entrar na principal.
- Mensagem de commit termina com a linha de coautoria exigida pela sessão.

## Foco da revisão (entradas que a spec não cobre mas podem quebrar)

1. **Dois vendedores lançando pedido do mesmo grupo ao mesmo tempo:** o saldo nunca pode ficar negativo (teste de concorrência na Tarefa 10).
2. **CNPJ digitado com pontos, barra ou espaços, ou com todos os dígitos iguais** (`11111111111111`): normalizar ou rejeitar com mensagem clara (Tarefa 4).
3. **Pedido lançado perto da meia-noite:** o número reinicia pelo dia no fuso da loja, não do servidor (Tarefa 10).
4. **Ler o QR de outra loja ou código inexistente/digitado errado:** mensagem de erro, sem vazar que o código existe em outra loja (Tarefas 9 e 12).
5. **Quantidade que não é múltiplo da fração mínima, zero, negativa ou com casas demais** (Tarefas 7 e 10).

---

## Fase 0 — Fundação

### Tarefa 1: Projeto, repositório e ambiente

**Arquivos:**
- Criar: projeto Next.js (TypeScript, App Router) na raiz `d:\_PROJETO_GRANEL`, `supabase/` (via `supabase init`), `vitest.config.ts`, `README.md`, `.env.example`, `.gitignore`.

**Interfaces:**
- Produz: scripts `npm run test` (Vitest), `npm run test:db` (`supabase test db`), `npm run dev`; módulos `src/lib/supabase/server.ts` (`createServerClient(): SupabaseClient`) e `src/lib/supabase/browser.ts` (`createBrowserClient(): SupabaseClient`).

- [ ] **Passo 1:** `git init`, criar repositório **privado** no GitHub e ligar o remoto (o dono confirma a conta). Ramo principal `main`; todo trabalho em ramo `feat/<nome>`.
- [ ] **Passo 2:** gerar o projeto Next.js + TS, instalar Vitest, `@supabase/ssr`, `@supabase/supabase-js`; `supabase init` e `supabase start` (banco local em Docker).
- [ ] **Passo 3:** escrever `src/lib/smoke.test.ts` com `expect(1+1).toBe(2)`; rodar `npm run test` e ver passar. Criar um teste pgTAP vazio `supabase/tests/00_smoke.sql` (`select plan(1); select ok(true); select * from finish();`) e rodar `npm run test:db`.
- [ ] **Passo 4:** criar projeto Supabase de nuvem (plano gratuito, só desenvolvimento) e projeto Vercel ligado ao GitHub; registrar variáveis em `.env.example` (sem segredos). Commit.

### Tarefa 2: Lojas, perfis, contadores e RLS (isolamento)

**Arquivos:**
- Criar: `supabase/migrations/0001_base.sql`, `supabase/tests/10_isolation.sql`.

**Interfaces:**
- Produz (SQL): tabelas `stores(id, cnpj unique, name, status, timezone default 'America/Sao_Paulo', access_until timestamptz, is_partner bool, partner_label text, created_at)`; `profiles(user_id pk → auth.users, store_id, name, phone, role user_role, user_code int, active bool, permissions jsonb default '{}')` com `unique(store_id, user_code)`; `platform_owners(user_id pk)`; `counters(store_id, name text, scope date not null default 1970-01-01, value int, primary key(store_id, name, scope))` (sem escopo = `1970-01-01`); `audit_log(id, store_id, user_id, action text, entity text, entity_id text, before jsonb, after jsonb, created_at)`; enum `user_role('manager','supervisor','seller','cashier')`; funções `current_store() returns uuid`, `is_owner() returns boolean`, `next_counter(p_store uuid, p_name text, p_scope date default null) returns int` (atômica, via `insert … on conflict do update … returning`), `write_log(p_action text, p_entity text, p_entity_id text, p_before jsonb, p_after jsonb) returns void`.
- Regra de RLS padrão para toda tabela de loja: `store_id = current_store()` para leitura; escrita só pelas funções (security definer), nunca direta pelo cliente.

- [ ] **Passo 1: Escrever teste pgTAP** `10_isolation.sql`: cria 2 lojas e 1 usuário em cada; como usuário da loja A, `select count(*) from stores` retorna 1; consulta a `profiles`, `audit_log`, `counters` só retorna linhas da loja A; `insert` direto em `counters` falha; teste `next_counter` chamado 3 vezes devolve 1, 2, 3, e com `p_scope` de outro dia recomeça em 1.
- [ ] **Passo 2:** rodar `npm run test:db` e ver **falhar** (tabelas inexistentes).
- [ ] **Passo 3:** implementar a migração com as tabelas, RLS e funções acima.
- [ ] **Passo 4:** rodar `npm run test:db`; todos passam.
- [ ] **Passo 5:** commit `feat: base multiloja com RLS e contadores`.

### Tarefa 3: Permissões

**Arquivos:**
- Criar: `supabase/migrations/0002_permissions.sql`, `src/lib/permissions.ts`, `src/lib/permissions.test.ts`, `supabase/tests/20_permissions.sql`.

**Interfaces:**
- Consome: `profiles`, `write_log`.
- Produz: chaves de permissão (constante `PERMISSION_KEYS`): `place_order`, `release_order`, `include_stock`, `adjust_stock` (baixa, excluir grupo, substituir etiqueta), `cancel_refund_order`, `reports`, `audit`, `manage_products`, `manage_users`, `store_settings`. SQL: `has_permission(p_key text) returns boolean` (padrão do nível, sobrescrito por `profiles.permissions`); `set_permission(p_user uuid, p_key text, p_value boolean) returns void`. TS: `defaultPermissions(role): Record<PermissionKey, boolean>` e `PERMISSION_KEYS`.
- Padrões por nível exatamente como na tabela da seção 4 do design (gestor tudo; supervisor tudo exceto `manage_products` e `manage_users` e `store_settings`, que são "liberáveis"; vendedor só `place_order`; caixa só `release_order`).

- [ ] **Passo 1: Testes.** Vitest: `defaultPermissions('seller').place_order === true`, `defaultPermissions('cashier').place_order === false`, supervisor tem `manage_products === false`. pgTAP: usuário não altera as próprias permissões (erro); supervisor sem `manage_users` não consegue `set_permission`; ninguém concede permissão que não tem; gestor concede `manage_products` ao supervisor e `has_permission` do supervisor vira verdadeiro; cada mudança grava linha em `audit_log`; ninguém promove alguém a `manager` (função `set_role` rejeita).
- [ ] **Passo 2:** rodar e ver falhar. **Passo 3:** implementar. **Passo 4:** rodar e ver passar.
- [ ] **Passo 5:** commit `feat: permissões por pessoa com padrões por nível`.

### Tarefa 4: Cadastro da loja com validação de e-mail por código (R14)

**Arquivos:**
- Criar: `src/lib/cnpj.ts`, `src/lib/cnpj.test.ts`, `supabase/migrations/0003_register_store.sql`, `supabase/tests/30_register_store.sql`, `src/app/cadastro/page.tsx`, `src/app/cadastro/actions.ts`.

**Interfaces:**
- Produz (TS): `normalizeCnpj(input: string): string` (remove pontuação e espaços e põe em maiúsculas); `validateCnpj(input: string): boolean` (14 caracteres: 12 primeiros `[0-9A-Z]`, 2 últimos dígitos; verificadores calculados com valor = código ASCII − 48 e pesos 5,4,3,2,9,8,7,6,5,4,3,2 / 6,5,…,2; rejeita todos iguais). A migração 0003 troca a restrição da coluna `stores.cnpj` para `^[0-9A-Z]{12}[0-9]{2}$`. SQL: `register_store(p_cnpj text, p_company text, p_responsible text, p_phone text) returns uuid` — roda com a sessão do usuário recém-verificado; cria a loja (`access_until = now() + interval '21 days'`), o perfil `manager` com `user_code = next_counter(store,'user')`; recusa CNPJ inválido ou repetido; grava log. Também valida o CNPJ em SQL (função `is_valid_cnpj(text) returns boolean`).
- Fluxo da página: e-mail → `signInWithOtp({email})` → digitar código de 6 dígitos → `verifyOtp` → formulário (CNPJ, nome da empresa, nome do responsável, celular, senha, aceite dos termos) → `updateUser({password})` + `register_store`. A loja só existe depois do formulário.

- [ ] **Passo 1: Testes.** Vitest `validateCnpj`: `'11.222.333/0001-81'` normaliza para `11222333000181` e é válido; `'12.abc.345/01de-35'` (alfanumérico, exemplo oficial da Receita) é válido; `'12ABC34501DE36'` é inválido (verificador errado); `'11111111111111'` é inválido; 13 caracteres é inválido. pgTAP: `register_store` com CNPJ válido cria loja + gestor com `user_code = 1`; segundo cadastro com o mesmo CNPJ falha; `access_until` fica ~21 dias à frente.
- [ ] **Passo 2:** ver falhar. **Passo 3:** implementar funções e a página (o aceite dos termos é obrigatório no formulário; reenvio de código com limite de tentativas). **Passo 4:** ver passar.
- [ ] **Passo 5:** no Supabase de nuvem: aplicar as migrações (`supabase link` + `supabase db push`), configurar SMTP (Resend), colar o texto de `supabase/templates/codigo.html` nos modelos **Confirm signup** e **Magic link** (Authentication → Emails; o modelo padrão manda link, não código) e definir a validade do código em 600 s; testar um cadastro real de ponta a ponta; commit `feat: cadastro de loja com código por e-mail`. (O ambiente local já foi verificado de ponta a ponta com um script: código errado recusado, código certo aceito, loja criada, segunda loja recusada, login por senha.)

### Tarefa 5: Usuários da loja e login

**Arquivos:**
- Criar: `supabase/migrations/0004_users.sql`, `supabase/tests/40_users.sql`, `src/app/(app)/usuarios/page.tsx`, `src/app/(app)/usuarios/actions.ts`, `src/app/login/page.tsx`, `src/proxy.ts` (nesta versão do Next o "middleware" se chama "proxy"), `src/app/primeiro-acesso/`, `src/lib/supabase/admin.ts`.

**Interfaces:**
- Consome: `has_permission`, `next_counter`, `write_log`.
- Produz: SQL `create_profile(p_user uuid, p_store uuid, p_name text, p_role user_role, p_phone text) returns int` (executável só pela service role; devolve `user_code`); `set_user_active(p_user uuid, p_active bool) returns void` (exige `manage_users`); TS `formatUser(code: number, name: string): string` → `"0007 - Maria Souza"` (4 dígitos com zeros à esquerda). Login por e-mail e senha; `proxy.ts` redireciona para `/login` sem sessão.

- [ ] **Passo 1: Testes.** Vitest: `formatUser(7,'Maria Souza') === '0007 - Maria Souza'`. pgTAP: dois usuários na mesma loja recebem códigos 2 e 3 (o 1 é do gestor); inativar usuário não libera o código; usuário inativo não consegue chamar nenhuma função de estoque.
- **Login do dono da plataforma:** o dono entra pela **mesma tela de login** (e-mail e senha) e não tem loja nem perfil. Criação da conta: o dono se cadastra uma vez no Supabase Auth e o construtor roda **uma vez**, no editor SQL do Supabase, `insert into platform_owners (user_id) select id from auth.users where email = '<e-mail do dono>'` (roteiro em `docs/publicacao.md`, Tarefa 19). Depois do login, a própria tela de login envia o dono para `/dono` (Tarefa 17) e quem tem perfil para `/`; o dono **nunca** é bloqueado por fim de acesso (Tarefa 16) e não recebe permissões de loja. Teste pgTAP: `is_owner()` é verdadeiro para o dono e falso para usuários de loja, e um usuário de loja não consegue se inserir em `platform_owners`.
- [ ] **Passo 2–4:** falhar, implementar, passar. O gestor cadastra a pessoa por server action com a service role (`auth.admin.createUser` com e-mail já confirmado, seguida de `create_profile`); a pessoa define a senha em `/primeiro-acesso` (e-mail → código de 6 dígitos → senha), a mesma página serve para "esqueci a senha". Escolha tomada para reaproveitar o código já testado do cadastro em vez do link de convite do Supabase.
- [ ] **Passo 5:** commit `feat: usuários da loja e login`.

---

## Fase 1 — Catálogo

### Tarefa 6: Produtos e código da loja (R3, R10, R13)

**Arquivos:**
- Criar: `supabase/migrations/0005_products.sql`, `supabase/tests/50_products.sql`, `src/lib/sku.ts`, `src/lib/sku.test.ts`, `src/app/(app)/produtos/page.tsx`, `src/app/(app)/produtos/actions.ts`.

**Interfaces:**
- Produz (SQL): tabela `products(id, store_id, sku, sku_norm generated always as lower(btrim(sku)) stored, name, sale_unit, purchase_unit, conversion numeric(14,3), min_fraction numeric(14,3), max_qty numeric(14,3) not null, reversible bool default false, active bool default true)` com `unique(store_id, sku_norm)`; trigger que grava `audit_log` em toda mudança de `sku`; função `save_product(p_id uuid, p_sku text, p_name text, p_sale_unit text, p_purchase_unit text, p_conversion numeric, p_min_fraction numeric, p_max_qty numeric, p_reversible bool) returns uuid` (exige `manage_products`; se o SKU já existe, erra com `sku_duplicado` e devolve no detalhe o id do produto original). TS: `normalizeSku(s: string): string` (`trim` + minúsculas), `generateSku(): string` (UUID v4).
- A tela mostra, no erro de duplicidade, o produto original; botão "Gerar código" preenche o campo e só então libera "CONFIRMAR". Reduzir `max_qty` abaixo do saldo atual **não remove nada**.

- [ ] **Passo 1: Testes.** Vitest: `normalizeSku(' ABC-1 ') === 'abc-1'`; `generateSku()` casa com `/^[0-9a-f-]{36}$/`. pgTAP: `abc-1` e `ABC-1 ` colidem; produto inativo continua reservando o SKU; editar o SKU grava linha em `audit_log` com valor anterior; seller sem permissão não consegue salvar; produto novo nasce `reversible = false`.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: cadastro de produtos com código da loja`.

---

## Fase 2 — Estoque fracionado

### Tarefa 7: Grupos, movimentações e inclusão (R4, R6, R13)

**Arquivos:**
- Criar: `supabase/migrations/0006_groups.sql`, `supabase/tests/60_include.sql`.

**Interfaces:**
- Consome: `products`, `next_counter`, `has_permission`.
- Produz (SQL): enums `group_status('active','exhausted','excluded')` e `movement_type('sale','inclusion','write_off','refund','group_exclusion','label_replacement')`; tabela `groups(id, store_id, product_id, code int, initial_qty, balance, status, entered_at, replaced_from uuid null)` com `unique(store_id, code)`; tabela `movements(id, store_id, group_id, order_id null, user_id, type, qty numeric(14,3) /* com sinal */, reason text null, created_at)` — **única fonte** dos relatórios; função `product_balance(p_product uuid) returns numeric` (soma dos grupos ativos); `include_group(p_product uuid, p_qty numeric, p_copies int, p_reason text) returns table(group_id uuid, code int)` — exige `include_stock`, motivo não vazio, `p_qty` múltiplo de `min_fraction`, `product_balance + p_qty <= max_qty`, produto ativo; cria grupo com `code = next_counter(store,'group')`, grava movimento `inclusion` (+qty) e log.

- [ ] **Passo 1: Testes pgTAP.** inclusão válida cria grupo com código 1 e saldo igual à quantidade; segunda inclusão cria **outro** grupo (código 2) e nunca altera o primeiro; passar do máximo falha; motivo vazio falha; quantidade `0`, negativa ou fora da fração mínima falha; vendedor não consegue; tentativa de `update groups set balance` direto pelo cliente é negada.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: inclusão de estoque fracionado em grupos`.

### Tarefa 8: Etiquetas (QR + código numérico) (R19)

**Arquivos:**
- Criar: `supabase/migrations/0007_reprint.sql` (`log_reprint(p_group uuid)`, exige `include_stock`), `supabase/tests/65_reprint.sql`, `src/lib/label.ts`, `src/lib/label.test.ts`, `src/app/(app)/etiquetas/[groupId]/page.tsx`, `src/app/(app)/etiquetas/print.css`.

**Interfaces:**
- Consome: `groups.code`.
- Produz (TS): `labelPayload(code: number): string` (conteúdo do QR: só o código numérico, sem CNPJ nem URL de loja); `renderLabelSvg(code: number): Promise<string>` (SVG com QR e o número abaixo). Página imprimível com N cópias (parâmetro `copies`), CSS de impressão para folha comum e para térmica, opção "traço de corte" desligada por padrão. Na folha comum, o topo da página impressa mostra o nome do produto (fora da etiqueta); na térmica não sai nome. Reimpressão chama `write_log('reprint', …)` e exige `include_stock`.

- [ ] **Passo 1: Testes Vitest.** `labelPayload(412) === '412'`; `renderLabelSvg(412)` contém o texto `412`; a SVG não contém o CNPJ nem o nome do produto.
- [ ] **Passo 2–4:** falhar, implementar, passar; conferir a impressão visualmente no navegador (comum e térmica). **Passo 5:** commit `feat: etiquetas com QR e código numérico`.

### Tarefa 9: Leitura de código, baixa, exclusão e substituição de etiqueta (R9, R12)

**Arquivos:**
- Criar: `supabase/migrations/0008_group_ops.sql`, `supabase/tests/70_group_ops.sql`.

**Interfaces:**
- Consome: `groups`, `movements`, `has_permission('adjust_stock')`.
- Produz (SQL): `resolve_group(p_code int) returns setof groups` (só grupos da loja do usuário e **ativos**; grupo esgotado, excluído, inexistente ou de outra loja → **devolve vazio** e **grava a tentativa em `audit_log`**, sem revelar qual dos casos é; não levanta erro porque o erro desfaria o registro no log, e a tela mostra `etiqueta_invalida` quando vier vazio). `write_off` também exige quantidade múltipla da menor fração e `exclude_group` zera o saldo do grupo (para que o saldo seja sempre a soma dos movimentos); `write_off(p_group uuid, p_qty numeric, p_reason text) returns void` (reduz saldo, movimento `write_off` negativo; saldo zero → `exhausted`); `exclude_group(p_group uuid, p_reason text) returns void` (status `excluded`, movimento `group_exclusion` com `-saldo`); `replace_label(p_group uuid, p_reason text) returns int` (exclui o antigo com movimento `label_replacement` negativo, cria grupo novo com **mesmo saldo**, `entered_at` herdado, `replaced_from` preenchido, movimento `label_replacement` positivo; devolve o código novo). Códigos nunca reaproveitados.

- [ ] **Passo 1: Testes pgTAP.** `resolve_group` de grupo esgotado e de grupo excluído devolve vazio e grava log; código de outra loja falha com a mesma mensagem de código inexistente; `write_off` maior que o saldo falha; motivo obrigatório nas três; `replace_label` mantém o saldo total do produto e o código antigo continua rejeitado; vendedor não consegue nenhuma das três.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: baixa, exclusão de grupo e substituição de etiqueta`.

---

## Fase 3 — Venda

### Tarefa 10: Pedido (R7, R8, R11, R13)

**Arquivos:**
- Criar: `supabase/migrations/0009_orders.sql`, `supabase/tests/80_orders.sql`.

**Interfaces:**
- Consome: `groups`, `movements`, `next_counter`, `stores.timezone`.
- Produz (SQL): enum `order_status('awaiting_payment','released','cancelled')`; tabela `orders(id, store_id, order_date date, number int, product_id, seller_id, note, status, cancel_reason, created_at)` com `unique(store_id, order_date, number)`; função `place_order(p_product uuid, p_note text, p_lines jsonb, p_ignored_open_warning boolean default false) returns table(order_id uuid, number int)` onde `p_lines` é `[{"group_id": "...", "qty": "2.000"}]`. Exige `place_order`; cada linha: grupo ativo da loja e do produto, `qty` múltiplo de `min_fraction` e `<= balance` (travando a linha com `select … for update`); total `> 0`; `order_date` = data atual **no fuso da loja**; `number = next_counter(store,'order',order_date)`; para cada linha baixa o saldo (esgotando se zero) e grava movimento `sale` negativo com `order_id`; se `p_ignored_open_warning` e houver grupo aberto não usado, grava `audit_log` `aviso_grupo_aberto_ignorado`. Função auxiliar `open_group(p_product uuid) returns setof groups` (0 ou 1 linha: o grupo ativo com `balance < initial_qty` mais antigo). `orders` não tem leitura direta pelo navegador (as listas vêm das funções da Tarefa 11). Erros: `pedido_vazio`, `linhas_invalidas`, `produto_inativo`, `saldo_insuficiente`, `etiqueta_invalida`. Linhas repetidas do mesmo grupo são somadas.

- [ ] **Passo 1: Testes pgTAP.** pedido de 2,000 de um grupo com 6,000 deixa 4,000 e cria movimento `sale` de −2,000 com número 1; segundo pedido do mesmo dia é número 2 e no dia seguinte volta a 1; **pedido às 23:30 no fuso da loja** conta no dia local, mesmo com data UTC já no dia seguinte (usar `set local timezone` e `stores.timezone`); pedido que passa do saldo do grupo falha; complemento com duas linhas debita cada grupo e gera dois movimentos com o mesmo `order_id`; quantidade fora da fração mínima ou ≤ 0 falha; **concorrência:** não cabe no pgTAP (uma transação só); foi provada com um script de dois a seis clientes simultâneos (4 + 4 contra 5: só um aceito, saldo 1,000; seis de 1 contra 5: exatamente 5 aceitos, saldo 0, números sem repetição). **Fuso:** o relógio do banco não pode ser simulado dentro da transação; o teste usa duas zonas 25 h distantes (Kiritimati e Pago Pago) e confere que a data do pedido é a local da loja e não a UTC.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: lançamento de pedido com baixa imediata de saldo`.

### Tarefa 11: Caixa, cancelamento e estorno (R8, R13)

**Arquivos:**
- Criar: `supabase/migrations/0010_order_flow.sql`, `supabase/tests/90_order_flow.sql`.

**Interfaces:**
- Consome: `orders`, `movements`, `groups`, `products.reversible`, `products.max_qty`.
- Produz (SQL): `release_order(p_order uuid) returns void` (exige `release_order`, só `awaiting_payment`); `cancel_order(p_order uuid, p_reason text) returns void` (exige `cancel_refund_order`, motivo obrigatório, **não altera saldo**); `refund_order(p_order uuid, p_reason text) returns void` (exige `cancel_refund_order`; só produto `reversible`; grupo original não pode estar `excluded`; `product_balance + qty <= max_qty`; devolve o saldo ao grupo original, reativando-o se estiver `exhausted`; movimento `refund` positivo; motivo e log). `orders_of_day(p_date date) returns setof orders` (qualquer pessoa da loja; `null` = hoje no fuso da loja) e `pending_orders() returns setof orders` (exige `cancel_refund_order`; pedidos `awaiting_payment` de dias anteriores). Decisões: cancelar só vale para pedido `awaiting_payment`; o estorno vale para pedido não cancelado e deixa o pedido `cancelled` com motivo "Estorno: …" (impede estornar duas vezes); erros novos `pedido_nao_encontrado`, `pedido_nao_pendente`, `produto_irreversivel`, `grupo_excluido`.

- [ ] **Passo 1: Testes pgTAP.** cancelar não muda saldo; estorno em produto irreversível falha; estorno em reversível devolve o saldo e reativa grupo esgotado; estorno com grupo excluído falha; estorno que estouraria o máximo falha; caixa consegue `release_order` mas não `cancel_order`; `orders_of_day` só traz a loja do usuário.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: liberação, cancelamento e estorno de pedidos`.

### Tarefa 12: Telas do vendedor e do caixa (R7, R11)

**Arquivos:**
- Criar (além do que está abaixo, feito junto): `supabase/migrations/0011_orders_overview.sql` (`orders_overview(p_date, p_pending)`: lista do caixa com produto, quantidade e vendedor, pois o navegador não lê `movements`), `supabase/tests/95_orders_overview.sql`, `src/lib/allocation.ts` (+ teste: distribui a quantidade pelos grupos escolhidos), `src/app/(app)/estoque/` (inclusão, baixa, exclusão, substituição e reimpressão), `src/app/(app)/layout.tsx` (menu); `tsconfig` passou para ES2020 (BigInt nas contas de quantidade); o login leva vendedor a `/pedido` e caixa a `/caixa`. Criar: `src/components/QrScanner.tsx`, `src/lib/quantity.ts`, `src/lib/quantity.test.ts`, `src/app/(app)/pedido/page.tsx`, `src/app/(app)/pedido/actions.ts`, `src/app/(app)/caixa/page.tsx`, `src/app/(app)/caixa/actions.ts`.

**Interfaces:**
- Consome: `resolve_group`, `open_group`, `place_order`, `release_order`, `cancel_order`, `refund_order`, `orders_of_day`.
- Produz (TS): `QrScanner({ onCode: (code: number) => void })` usando `@zxing/browser` e `getUserMedia`, com campo alternativo para digitar o código ou buscar produto por nome/SKU; `addFraction(current: string, step: string, maxTotal: string): string` e `subFraction(current: string, step: string): string` (aritmética decimal exata, nunca abaixo de 0, nunca acima do saldo total).
- Tela do vendedor: mostra nome, saldo total, saldo do grupo aberto, "…" com os demais grupos e saldos; botão **+** desabilitado ao chegar no saldo total; aviso da R7 ao ler grupo diferente do aberto (continuar é permitido); no complemento, lista os grupos com saldo para o vendedor escolher; sem preço; campo de observação; ao confirmar mostra o número do pedido em destaque. Tela do caixa: lista do dia (número, produto, quantidade, vendedor, observação, situação) e botão **Confirmar** (confirma o pagamento; o pedido passa a "liberado").

- [ ] **Passo 1: Testes Vitest.** `addFraction('0.000','1.000','3.000') === '1.000'`; `addFraction('3.000','1.000','3.000') === '3.000'` (não passa); `subFraction('0.000','1.000') === '0.000'`; `addFraction('0.100','0.200','1.000') === '0.300'` (sem erro de ponto flutuante).
- [ ] **Passo 2–4:** falhar, implementar, passar; testar a câmera num celular real em https (pré-visualização da Vercel). **Passo 5:** commit `feat: telas do vendedor e do caixa`.

---

## Fase 4 — Relatórios e auditoria

### Tarefa 13: Relatório de movimentações e exportação (R17, R20)

**Arquivos:**
- Criar: `supabase/migrations/0012_reports.sql`, `supabase/tests/100_reports.sql`, `src/lib/csv.ts`, `src/lib/csv.test.ts`, `src/app/(app)/relatorios/movimentacoes/page.tsx`.

**Interfaces:**
- Consome: `movements`, `groups`, `products`, `orders`, `profiles`.
- Produz (SQL): `movement_report(p_from date, p_to date, p_user int default null, p_product uuid default null, p_group int default null, p_type movement_type default null) returns table(order_number int, group_code int, sku text, product_name text, moved_at timestamptz, reason text, user_label text, qty numeric)` — exige `reports`; datas no fuso da loja; `user_label` = `lpad(user_code::text,4,'0') || ' - ' || name`; ordenado por `moved_at`; índices em `movements(store_id, created_at)`, `(store_id, user_id, created_at)`, `(store_id, group_id)`. TS: `toCsv(rows: Record<string, string|number|null>[], headers: string[]): string` (separador `;`, aspas e quebras de linha escapadas, UTF-8 com BOM para o Excel).

- [ ] **Passo 1: Testes.** pgTAP: um pedido que consumiu dois grupos gera duas linhas com o mesmo número de pedido; venda tem `reason` nulo e pedido preenchido; inclusão tem pedido nulo e quantidade positiva; filtros por usuário, produto, grupo e tipo são combináveis; período é obrigatório (nulo → erro); grupo excluído continua aparecendo; seller não consegue. Vitest: `toCsv` escapa `;`, aspas e `\n` em motivo e nome. O CSV também neutraliza textos que começam com `=`, `+`, `-` ou `@` (fórmulas de planilha). A tela mostra as 500 primeiras linhas com aviso; a planilha baixa tudo em lotes de 1.000 (provado com 1.100 linhas extras). Erros: `periodo_obrigatorio`, `periodo_invalido`.
- [ ] **Passo 2–4:** falhar, implementar, passar. A página exige período e oferece filtros e botão "Baixar planilha". **Passo 5:** commit `feat: relatório de movimentações com filtros e CSV`.

### Tarefa 14: Relatório de fim de expediente (R8)

**Arquivos:**
- Criar: `supabase/migrations/0013_eod.sql`, `supabase/tests/110_eod.sql`, `src/app/(app)/relatorios/fim-de-expediente/page.tsx`.

**Interfaces:**
- Consome: `orders`, `movements`, `audit_log`, `pending_orders`.
- Produz: `end_of_day_report(p_date date) returns jsonb` com `{pending_orders, inclusions, exceptions}` (exceções = avisos de grupo aberto ignorado e tentativas de etiqueta inválida); exige `reports`. `p_date` nulo = hoje no fuso da loja; o dia é o dia local da loja; `pending_orders` traz os pedidos **do dia** ainda aguardando pagamento (os de dias anteriores seguem no caixa); cada exceção tem `kind` (`aviso_grupo_aberto_ignorado` ou `etiqueta_invalida`), hora, usuário e detalhe. Existe também `src/app/(app)/relatorios/layout.tsx` com atalhos entre os dois relatórios.

- [ ] **Passo 1: Teste pgTAP:** pedido não liberado do dia aparece em `pending_orders`; inclusão do dia aparece; aviso ignorado aparece em `exceptions`; dia sem eventos devolve listas vazias. **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: relatório de fim de expediente`.

### Tarefa 15: Auditoria por leitura de etiquetas (R21)

**Arquivos:**
- Criar: `supabase/migrations/0014_audit.sql`, `supabase/tests/120_audit.sql`, `src/app/(app)/auditoria/page.tsx`, `src/app/(app)/auditoria/[id]/page.tsx`.

**Interfaces:**
- Consome: `groups`, `resolve_group`, `movements`.
- Produz (SQL): tabelas `audits(id, store_id, product_id null, opened_by, opened_at, closed_at null)` e `audit_items(audit_id, group_id, counted numeric, system_balance numeric, read_at timestamptz)`; funções `open_audit(p_product uuid default null) returns uuid`, `record_count(p_audit uuid, p_group_code int, p_counted numeric) returns table(difference numeric, moved_since_read boolean)` (usa a mesma validação da `resolve_group`; `moved_since_read` é calculado na leitura seguinte comparando `movements` posteriores a `read_at`), `close_audit(p_audit uuid) returns void`, `audit_report(p_audit uuid) returns table(group_code int, sku text, product_name text, system_balance numeric, counted numeric, difference numeric, status text /* 'conferido' | 'nao_conferido' */, moved_since_read boolean)` (inclui os grupos ativos do escopo não lidos como `nao_conferido`). Exige `audit`. **Nenhuma função da auditoria altera `groups.balance`.**
- Tela: leitura do QR, digitar a quantidade encontrada, mostrar diferença e aviso "houve movimentação depois da leitura"; ao encerrar, mostra e exporta o relatório.
- **Feito (2026-12-08):** além das funções acima, a migração criou list_audits() (lista as auditorias da loja, para a tela) e udit_report também funciona depois do encerramento. Etiqueta inválida em 
ecord_count devolve vazio e registra no log (como 
esolve_group); grupo de outro produto numa auditoria por produto dá grupo_fora_do_escopo. A tela inclui o link "Auditoria" no menu e a planilha do relatório em /auditoria/[id]/csv.
- **Verificação de consistência (pedido do dono, 2026-12-08):** SQL `check_consistency() returns table(group_id uuid, code int, product_name text, balance numeric, movements_sum numeric, difference numeric)` — exige `audit`; compara, para cada grupo da loja de quem chama, o saldo guardado com a soma dos seus `movements` e devolve **só os grupos que não batem** (vazio = tudo certo). Só lê: **nunca corrige nada**; a correção, se necessária, é decisão do gestor/supervisor com as ferramentas já existentes (baixa, exclusão, substituição). Tela: botão "Verificar consistência" em `/auditoria` que mostra "Tudo certo" ou a lista das diferenças, e registra a execução em `audit_log` (`consistencia_verificada`, com o número de diferenças).

- [ ] **Passo 1: Testes pgTAP.** contagem menor que o saldo mostra diferença negativa e **não muda o saldo**; grupo não lido aparece como `nao_conferido`; vender do grupo depois da leitura marca `moved_since_read`; ler grupo excluído falha; vendedor não abre auditoria; auditoria de um produto não lista grupos de outro. `check_consistency`: devolve vazio quando tudo bate (depois de inclusão, venda, baixa, exclusão e substituição); devolve o grupo e a diferença quando um saldo é alterado por fora (simulado no teste como superusuário); não lista grupos de outra loja; vendedor não executa; não altera nenhum saldo; grava `consistencia_verificada` no log.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: auditoria por leitura de etiquetas`.

---

## Fase 5 — Plataforma

### Tarefa 16: Estado de acesso, tolerância e bloqueio (R15)

**Arquivos:**
- Criar: `src/lib/access.ts`, `src/lib/access.test.ts`, `supabase/migrations/0015_access.sql`, `supabase/tests/130_access.sql`, `src/components/GraceBanner.tsx`; modificar `src/proxy.ts` (nesta versão do Next o "middleware" se chama "proxy"), `src/app/primeiro-acesso/`, `src/lib/supabase/admin.ts`.

**Interfaces:**
- Produz (TS): `accessState(accessUntil: Date, now: Date): { state: 'active' | 'grace' | 'blocked'; daysLeft: number }` — `active` até `accessUntil`; `grace` pelos 3 dias seguintes; depois `blocked`. SQL: `store_access_state(p_store uuid) returns text` com a mesma regra; toda função de estoque e de pedido recusa loja `blocked` (exceto consulta e relatórios). O `GraceBanner` mostra "seu acesso será bloqueado em X dias" durante a tolerância; o middleware leva loja bloqueada para uma tela de aviso com os dados de contato do dono.

- **Feito (2026-12-08):** o bloqueio é uma trava única no banco (gatilho nas tabelas products, groups, movements, orders, audits e audit_items), em vez de editar cada função; recusa com `loja_bloqueada`. `my_access()` alimenta o aviso e o proxy, que leva loja bloqueada para `/bloqueado` (contato do dono vem da variável `CONTATO_DONO`; o painel do dono, na Tarefa 17, pode substituí-la). Sem prazo (`access_until` nulo) = sempre ativo. `primeiro-acesso` e `admin.ts` não precisaram de mudança.
- [ ] **Passo 1: Testes.** Vitest: exatamente em `accessUntil` ainda `active`; 1 segundo depois `grace` com `daysLeft = 3`; 3 dias e 1 segundo depois `blocked`. pgTAP: `place_order` de loja bloqueada falha, relatório continua funcionando.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: tolerância e bloqueio por fim de acesso`.

### Tarefa 17: Painel do dono, pagamentos manuais e convites de parceiros (R15, R16)

**Arquivos:**
- Criar: `supabase/migrations/0016_owner.sql`, `supabase/tests/140_owner.sql`, `src/app/(owner)/dono/page.tsx`, `src/app/(owner)/dono/actions.ts`, `src/app/convite/[token]/page.tsx`.

**Interfaces:**
- Consome: `stores`, `profiles`, `audit_log`, `register_store`.
- Produz (SQL): tabela `invites(token uuid pk, email, access_until timestamptz null /* null = sem prazo */, partner_label text, expires_at, used_at null, store_id null)`; funções apenas do dono (`is_owner()`): `owner_list_stores() returns table(…, responsible_name, email, phone, state text, is_partner, partner_label, access_until)`, `owner_set_access(p_store uuid, p_access_until timestamptz) returns void` (prorrogar/reativar, com log), `owner_mark_paid(p_store uuid, p_paid_until timestamptz) returns void` (atualiza `access_until`), `owner_block(p_store uuid)`, `owner_invite_partner(p_email text, p_access_until timestamptz, p_label text) returns uuid` (expira em 7 dias, envia e-mail com link `/convite/<token>`), `owner_change_cnpj(p_store uuid, p_cnpj text)`, `owner_change_manager(p_store uuid, p_user uuid)`. `accept_invite(p_token uuid, …)` reaproveita `register_store` mas define `is_partner = true`, o rótulo e o `access_until` do convite (**sem** os 21 dias; nulo vira data muito distante marcada como "sem prazo"). Painel: lista com estado, contatos, filtro de vencidas/em atraso, lista própria de parceiras "sem prazo"; indicadores só de saídas de estoque, sem dinheiro; acesso de suporte a uma loja grava log.

- **Feito (2026-12-08):** `access_until` nulo já significa "sem prazo" desde a Tarefa 16, então o convite sem data grava nulo (não uma data distante). Funções extras: `owner_indicators()` (lojas por estado, parceiras sem prazo e nº de saídas de estoque em 30 dias, sem dinheiro), `owner_list_invites()`, `owner_store_detail()` (pessoas, com bolinha verde/cinza de presença, e últimos 20 registros; por decisão do dono, **abrir o detalhe não grava log de suporte**) e `invite_info()` (página do convite, sem login). O convite só vale para o e-mail convidado. **Não há envio automático de e-mail:** o painel mostra o link `/convite/<token>` para o dono enviar ao parceiro (o envio automático depende do SMTP da Tarefa 19). O painel está em `src/app/(owner)/dono` e o cadastro por convite reaproveita `CadastroForm`.
- **Ajustes pedidos pelo dono (2026-12-08, migração 0017):** (1) o gestor da loja pode **nomear outro gestor** pela tela de Usuários, **sem troca** (o gestor que nomeia continua gestor; só ele, não um supervisor com "gerenciar usuários", nomeia; um gestor não rebaixa outro; log `gestor_nomeado`); a troca de gestor do dono (`owner_change_manager`) continua como estava. (2) **Presença:** `profiles.last_seen_at` é gravado pelo `proxy` (no máximo 1 vez por minuto, `touch_presence()`); "online" = visto há menos de 5 minutos. (3) O mesmo e-mail pode ser convidado quantas vezes o dono quiser (cada convite tem o seu código e vale até usar ou vencer; depois que a pessoa cria uma loja, os outros convites dela falham com `usuario_ja_tem_loja`).
- **Hierarquia de gestores (decisão do dono, 2026-12-08, migração 0018; substitui a "troca de gestor" do dono):** o gestor que cadastrou a loja é o **gestor principal** (`profiles.nominated_by` nulo) e tem ascendência sobre todos. Quem é nomeado guarda quem o nomeou. Um gestor exclui (logicamente: fica inativo) os gestores que ele nomeou (`remove_manager`); o principal exclui qualquer gestor, mas **ele só sai por pedido próprio** (`leave_management`), indicando o sucessor, que vira o principal; gestor não principal sai sem sucessor. O **dono do sistema** também exclui gestores (`owner_remove_manager`; ao excluir o principal indica o sucessor). "Dono" = o dono da plataforma (quem criou o Granelado); "gestor" = quem administra uma loja.
- [ ] **Passo 1: Testes pgTAP.** usuário comum não executa nenhuma função `owner_*`; convite usado ou expirado é recusado; cadastro por convite cria loja `is_partner` com o prazo e o rótulo do convite e sem 21 dias; `owner_set_access` grava log; alterar CNPJ para um repetido ou inválido falha; `owner_list_stores` mostra e-mail e celular do responsável.
- [ ] **Passo 2–4:** falhar, implementar, passar. **Passo 5:** commit `feat: painel do dono, parceiros e cobrança manual`.

### Tarefa 18: Landing page

**Arquivos:**
- Criar: `src/app/(public)/page.tsx`, `src/app/(public)/termos/page.tsx`, `src/app/(public)/privacidade/page.tsx`.

**Interfaces:**
- Produz: página inicial com apresentação, plano único de R$ 197,00 por mês, 21 dias grátis sem cartão e botão para `/cadastro`; as páginas de termos e de privacidade existem com **texto provisório marcado como tal** (o dono decide o texto depois, ponto em aberto do design).

- **Feito (2026-12-08):** texto escrito pelo dono (exemplos com tubos de PVC; "sem fidelidade, cancela a qualquer momento"). O botão do caixa passou a se chamar **Finalizar** (era "Confirmar"). O contato do rodapé vem da variável `CONTATO_EMAIL` (e-mail por enquanto; sem a variável, o rodapé mostra "Contato: em breve"). Termos e privacidade são texto provisório marcado na página. Páginas públicas em `src/app/(public)`; `/privacidade` entrou na lista de rotas públicas do `proxy`.
- [ ] **Passo 1:** escrever o texto da página em português simples e aprovar com o dono. **Passo 2:** implementar e verificar no celular e no computador. **Passo 3:** commit `feat: landing page`.

### Tarefa 19: Isolamento final, painéis e publicação

**Arquivos:**
- Criar: `supabase/tests/200_isolation_full.sql`, `docs/publicacao.md`.

**Interfaces:**
- Consome: todas as tabelas e funções anteriores.

- **Feito (2026-12-08), parte local:** `200_isolation_full.sql` (21 verificações) passa e foi validado com duas falhas plantadas; suíte inteira 395 + 45; `docs/publicacao.md` escrito. A publicação na nuvem (link/db push, SMTP, variáveis, conta do dono, teste no celular) depende do dono e segue o roteiro. Achado: `95_orders_overview.sql` usava a data UTC do banco e quebrava depois das 21h de Brasília; corrigido para a data do fuso da loja.
- [ ] **Passo 1: Teste pgTAP de isolamento completo.** Com duas lojas povoadas (produtos, grupos, pedidos, movimentos, auditorias), um usuário da loja A tenta ler, e chamar cada função com ids e códigos da loja B: todas devem falhar ou devolver vazio, nunca dados da outra loja; usuário da loja A não vê convites nem contadores de B. Rodar e corrigir qualquer vazamento.
- [ ] **Passo 2:** rodar toda a suíte (`npm run test`, `npm run test:db`) e o build (`npm run build`).
- [ ] **Passo 3:** escrever `docs/publicacao.md` com o roteiro de lançamento: planos pagos de Vercel e Supabase, domínio e SMTP com SPF/DKIM, Pix em conta separada, termos de uso e privacidade definitivos, conversa com o contador.
- [ ] **Passo 4:** commit `test: isolamento completo entre lojas e roteiro de publicação`; **nenhuma loja real entra antes deste passo passar.**

---

## Conferência do plano contra o design

- Seções 4 e 5 → Tarefas 3, 5, 6, 7, 8, 9. Seção 6 → Tarefas 10, 11, 12. Seção 7 → Tarefas 13, 14. Seção 7b → Tarefa 15. Seção 8 → Tarefas 4, 16, 17. Seção 9 → Tarefa 17. Seção 10 → Tarefa 17 (cobrança manual). Seção 11 → Tarefa 18. Seção 12 → Tarefas 1, 2 e 19.
- Pontos em aberto do design (termos de uso, conteúdo extra do painel do dono, domínio, contador, tamanho exato da etiqueta) **não bloqueiam** nenhuma tarefa; ficam no roteiro da Tarefa 19.

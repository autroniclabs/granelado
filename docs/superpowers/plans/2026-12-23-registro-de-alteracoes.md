# Registro de alterações: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aba "Registro de alterações" na tela Auditoria (resumo de hoje, filtros, tabela paginada, planilha), com visibilidade por nível no banco e motivo obrigatório na reimpressão.

**Architecture:** Duas funções SQL de leitura (`change_log`, `change_log_summary`) aplicam permissão e visibilidade; função pura `src/lib/registro.ts` traduz ação e detalhe; página `/auditoria/registro` e rota CSV só consomem. `log_reprint` ganha `p_reason`.

**Tech Stack:** Next.js 16.5 (cacheComponents), React 19, Supabase (pgTAP), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-registro-de-alteracoes-design.md` (a tabela de categorias dele é a fonte de verdade).

## Global Constraints
- Ler `node_modules/next/dist/docs/` antes de codar (AGENTS.md). Seguir o padrão de `src/app/(app)/relatorios/movimentacoes/` (`consulta.ts`, `page.tsx`, `csv/route.ts`) e de `src/lib/csv.ts`.
- Sem preço de mercadoria (R2); só tema claro; texto sobre laranja `#1F2225`; links `#B3470B`; fuso da loja em toda data.
- Não mudar `print.css`, o QR/etiqueta, o CSV de movimentações nem `actions.ts` do estoque.
- Permissão conferida no banco (`has_permission('audit')`); `audit_log` segue só com SELECT para `authenticated`.
- Testes de banco só no Supabase **local** (`npx supabase db reset --local`, `npx supabase test db`); nunca contra a nuvem nem `--remote`.
- Commits: `git -c user.name="Granelado" -c user.email="noreply@users.noreply.github.com" commit ...` terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Ramo `feat/registro-alteracoes`. Textos em português do Brasil, simples.

## Review Focus
- Supervisor nunca recebe linhas de Pessoas, Produtos/configuração ou "Outras"; nem ação de acesso de gestor/supervisor (Task 1).
- Outra loja nunca aparece; sem permissão `audit` dá `sem_permissao` (Task 1).
- Período invertido, vazio ou gigante; página além do fim; usuário inexistente (Tasks 1 e 3).
- Texto com `=`, `+`, `-`, `@` no início do motivo não vira fórmula na planilha (Task 4).
- Reimpressão com motivo vazio ou só espaços é recusada, e nada é gravado (Tasks 2 e 5).

---

### Task 1: Funções de leitura do registro (migração 0030, parte 1)

**Files:**
- Create: `supabase/migrations/0030_registro_de_alteracoes.sql`
- Create: `supabase/tests/203_registro_alteracoes.sql`

**Interfaces:**
- Produces: `public.change_log(p_from date, p_to date, p_user int default null, p_category text default null, p_routine boolean default false) returns table (id bigint, created_at timestamptz, user_label text, action text, category text, weight text, entity text, entity_id text, before jsonb, after jsonb, reason text)`; ordenação fixa `created_at desc, id desc`; paginável por `.range()`. Datas no fuso da loja, `p_from` e `p_to` inclusivos.
- Produces: `public.change_log_summary(p_date date default null) returns table (action text, total bigint)` com só ações de peso `attention` do dia (`null` = hoje na loja), na mesma visibilidade.
- Produces: `category` ∈ `estoque|pedidos|acessos|pessoas|configuracao|auditoria|outras`; `weight` ∈ `attention|routine`; `p_category` aceita esses valores.
- Consumes: `audit_log`, `profiles` (role, user_code, name), `user_devices`, `has_permission`, `current_store`.

- [ ] **Step 1: Teste pgTAP primeiro** (`203_registro_alteracoes.sql`, loja A com gestor, supervisor, vendedor; loja B com gestor; linhas de `audit_log` inseridas como superusuário para cada categoria; ação `aparelho_aprovado` com entity `user_devices` de um aparelho do vendedor e outra de um aparelho do gestor). Casos: gestor vê todas as categorias da loja A e nenhuma da B; supervisor não vê `permissao_alterada`, `fuso_alterado`, ação desconhecida nem o aparelho do gestor, mas vê estoque, pedidos e o aparelho do vendedor; vendedor (sem `audit`) recebe `sem_permissao` nas duas funções; `p_routine=false` esconde `grupo_incluido` e `true` mostra; `p_category='estoque'` filtra; `p_user` filtra por código; `reason` vem de `after->>'reason'` ou `after->>'motivo'` e é `null` quando não há; `change_log_summary` conta só peso `attention` do dia; `update`/`delete` em `audit_log` como `authenticated` falham com `throws_ok(..., '42501')`. Ajuste o `plan(N)`.
- [ ] **Step 2:** `npx supabase db reset --local` e `npx supabase test db`; esperado: o 203 falha (funções não existem).
- [ ] **Step 3:** Escrever a migração 0030 (parte 1) com as duas funções (`language plpgsql stable security definer set search_path = public`, `revoke all ... from public, anon, authenticated` e `grant execute ... to authenticated`). Um mapa ação→(categoria, peso) em uma função auxiliar `public.log_action_info(p_action text)` (retorna category, weight; ação fora do mapa = `outras`/`attention`) copiado **da tabela do spec**. Visibilidade: `has_permission('audit')` senão `sem_permissao`; gestor vê tudo da loja; supervisor vê só categorias `estoque|pedidos|auditoria` e `acessos` quando a pessoa afetada (`profiles` do `entity_id` se entity = `profiles`, ou `user_devices.user_id` se entity = `user_devices`) tem papel `seller` ou `cashier`; `store_id` nulo nunca. Usuário (`user_label`) no formato `lpad(user_code::text,4,'0') || ' - ' || name`.
- [ ] **Step 4:** `npx supabase db reset --local` e `npx supabase test db`; esperado: tudo passa.
- [ ] **Step 5:** Commit `feat: funções de leitura do registro de alterações (0030)`.

### Task 2: Motivo obrigatório na reimpressão (migração 0030, parte 2)

**Files:**
- Modify: `supabase/migrations/0030_registro_de_alteracoes.sql` (acrescentar ao fim)
- Modify: `supabase/tests/65_reprint.sql` (ajustar às novas assinaturas), criar casos novos em `supabase/tests/204_reimpressao_motivo.sql`

**Interfaces:**
- Produces: `public.log_reprint(p_group uuid, p_reason text) returns void`; recusa `p_reason` nulo, vazio ou só espaços com exceção `motivo_obrigatorio`; grava `after = {code, reason}` em `reimpressao`. A versão de 1 argumento é removida (`drop function public.log_reprint(uuid)`).

- [ ] **Step 1:** Escrever o teste 204 (motivo vazio, só espaços e nulo levantam `motivo_obrigatorio` e não gravam nada; motivo válido grava `reason` e `code`; sem `include_stock` continua `sem_permissao`; grupo de outra loja continua `etiqueta_invalida`) e ajustar o `65_reprint.sql` à nova assinatura.
- [ ] **Step 2:** `npx supabase db reset --local` e `npx supabase test db`; esperado: 204 falha.
- [ ] **Step 3:** Implementar a função nova e remover a antiga, mantendo `revoke`/`grant` como na original (migração 0008).
- [ ] **Step 4:** Rodar de novo `db reset --local` e `test db`; esperado: tudo passa.
- [ ] **Step 5:** Commit `feat: reimpressão exige motivo (0030)`.

### Task 3: Tradução das ações e página do registro

**Files:**
- Create: `src/lib/registro.ts`, `src/lib/registro.test.ts`
- Create: `src/app/(app)/auditoria/registro/consulta.ts`, `src/app/(app)/auditoria/registro/page.tsx`, `src/app/(app)/auditoria/registro/FiltrosRegistro.tsx` (se precisar de cliente)
- Modify: `src/app/(app)/auditoria/page.tsx` (abas "Contagens" e "Registro de alterações" no topo)

**Interfaces:**
- Produces: `type LinhaRegistro = { id: number; created_at: string; user_label: string | null; action: string; category: string; weight: string; entity: string | null; entity_id: string | null; before: Record<string, unknown> | null; after: Record<string, unknown> | null; reason: string | null }`.
- Produces: `rotuloDaAcao(action: string): string` (rótulo em português; desconhecida devolve o nome técnico), `detalheDaAcao(l: LinhaRegistro): string` (texto curto: ex. reimpressão → "Código K7MQ3XB9T-12", baixa → "Saldo 18 → 15", estorno → "Pedido 42"; sem preço; vazio quando nada útil), `ROTULO_CATEGORIA: Record<string, string>` ("Estoque", "Pedidos", "Acessos e aparelhos", "Pessoas e permissões", "Produtos e configuração", "Auditoria", "Outras").
- Produces (consulta.ts): `type FiltrosRegistro = { de: string; ate: string; usuario: number | null; categoria: string | null; rotina: boolean; pagina: number }`; `lerFiltrosRegistro(params): FiltrosRegistro` (período padrão: últimos 7 dias no fuso da loja, passado como argumento `hoje: string`; `ate < de` troca os dois; `pagina` mínimo 1); `buscarRegistro(supabase, f, de, ate)` chama `change_log` com `.range()`; `POR_PAGINA = 50`.
- Consumes: `change_log`, `change_log_summary` (Task 1); `formatarDataHora` de `relatorios/movimentacoes/consulta.ts`.

- [ ] **Step 1:** Testes de `registro.ts`: rótulo conhecido e desconhecido; detalhe de reimpressão (`code`), baixa (`before.balance` → `after.balance`), estorno e cancelamento (`number`), troca de etiqueta (`old_code` → `new_code`), entrada (`code` e `qty`); detalhe vazio para ação sem dado; nenhum texto contém "R$". Testes de `lerFiltrosRegistro`: padrão de 7 dias, período invertido, página inválida vira 1, categoria fora da lista vira `null`.
- [ ] **Step 2:** `npx vitest run src/lib/registro.test.ts`; esperado: falha (módulo não existe). Depois implementar `registro.ts` e `consulta.ts`.
- [ ] **Step 3:** Página `registro/page.tsx` (Server Component sob `Suspense`, `searchParams` como Promise): confere `has_permission('audit')` (sem permissão: mesma mensagem da página de contagens), lê o fuso da loja, mostra cartões "Hoje" via `change_log_summary` (omitidos se vazios, com "Nada de atenção hoje."), formulário de filtros (GET) com período, usuário, categoria e "incluir rotina", tabela com as colunas Data e hora, Usuário, O que foi feito, Detalhe, Motivo ("—" quando vazio), paginação anterior/próxima (busca 51 linhas para saber se há próxima) e o botão/link **Baixar planilha** montado com os mesmos filtros apontando para `/auditoria/registro/csv`. Sem resultado: "Nenhuma alteração neste período.".
- [ ] **Step 4:** Acrescentar as abas na `auditoria/page.tsx` e conferir que o link ativo é distinguível.
- [ ] **Step 5:** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`, `npm run build` e depois `git checkout next-env.d.ts`; esperado: limpos.
- [ ] **Step 6:** Commit `feat: aba Registro de alterações na Auditoria`.

### Task 4: Planilha do registro

**Files:**
- Create: `src/app/(app)/auditoria/registro/csv/route.ts`, `src/app/(app)/auditoria/registro/csv/route.test.ts` (se o padrão do projeto testar rotas; senão testar a montagem em função pura em `consulta.ts`)

**Interfaces:**
- Consumes: `lerFiltrosRegistro`, `buscarRegistro`, `rotuloDaAcao`, `detalheDaAcao` (Task 3); `toCsv` de `src/lib/csv.ts`; `formatarDataHora`.
- Produces: `GET /auditoria/registro/csv?de&ate&usuario&categoria&rotina` → arquivo `registro-de-alteracoes-<de>-a-<ate>.csv`; colunas `["Data e hora", "Usuário", "O que foi feito", "Detalhe", "Motivo"]`; busca em lotes de 1.000 até 200.000 (como `movimentacoes/csv/route.ts`); erro `sem_permissao` → 403.

- [ ] **Step 1:** Teste da montagem das linhas (função pura `linhasDoCsv(linhas, fuso)`): motivo começando com `=`, `+`, `-` ou `@` sai neutralizado como já faz `toCsv`; data no fuso da loja; ação desconhecida sai com o nome técnico.
- [ ] **Step 2:** Rodar o teste e ver falhar; implementar a rota reaproveitando o padrão de `movimentacoes/csv/route.ts` (mesmos cabeçalhos de resposta e BOM, se houver).
- [ ] **Step 3:** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`; esperado: limpos.
- [ ] **Step 4:** Commit `feat: planilha do registro de alterações`.

### Task 5: Motivo na tela de reimpressão e documentação

**Files:**
- Modify: `src/app/(impressao)/etiquetas/actions.ts`, `src/app/(impressao)/etiquetas/ImprimirBotao.tsx`
- Test: `src/app/(impressao)/etiquetas/ImprimirBotao.test.ts`
- Modify: `docs/retomada.md`, `docs/manual-do-usuario/notas-para-o-manual.md`

**Interfaces:**
- Produces: `registrarReimpressao(groupId: string, motivo: string): Promise<{ ok: boolean; mensagem: string }>` chamando `log_reprint` com `p_group` e `p_reason`; `motivo_obrigatorio` tem mensagem em `src/lib/mensagens.ts` ("Informe o motivo da reimpressão.").
- `ImprimirBotao` com `reimpressao=true` mostra o campo **Motivo da reimpressão** (obrigatório, `maxLength` 200) acima do botão Imprimir; sem motivo preenchido mostra o erro e não chama `window.print()`. Sem `reimpressao`, nada muda (primeira impressão continua só imprimindo).

- [ ] **Step 1:** Teste com `createElement` + `renderToStaticMarkup`: com `reimpressao` o HTML tem o campo de motivo; sem `reimpressao` não tem. Rodar e ver falhar; implementar.
- [ ] **Step 2:** `print.css` não é tocado; conferir com `git diff --stat` que ele não aparece.
- [ ] **Step 3:** Atualizar `docs/retomada.md` (migrações 0029 e 0030 a aplicar na nuvem, passo a passo do dono, nova aba, regras de visibilidade, pendência da reimpressão testada na auditoria) e o manual (como ler o registro, quem vê o quê, baixar a planilha, motivo na reimpressão).
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`, `npm run build` (depois `git checkout next-env.d.ts`), `npx supabase test db`; esperado: tudo limpo.
- [ ] **Step 5:** Commit `feat: motivo na reimpressão e documentação do registro`.

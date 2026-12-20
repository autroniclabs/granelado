# Busca de produto no estoque: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/estoque` abre só com um campo de busca (combobox); escolhido o produto, a página mostra apenas ele, com saldo, formulário de entrada e grupos.

**Architecture:** Função pura de filtro (`src/lib/busca-produto.ts`), componente cliente `BuscaProduto` que grava `?produto=<id>` na URL, e `page.tsx` que lê o parâmetro e carrega os grupos só desse produto. Migração 0029 cria o índice de `products`.

**Tech Stack:** Next.js 16.5 (App Router, `cacheComponents`), React 19, Supabase, Vitest, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-20-estoque-busca-produto-design.md`

## Global Constraints
- Ler `node_modules/next/dist/docs/` sobre `searchParams` e `useRouter` antes de codar (AGENTS.md).
- Sem preço de mercadoria em tela (R2); só tema claro; texto sobre laranja é `#1F2225`; links `#B3470B`.
- Permissões continuam conferidas no banco (`has_permission`); não alterar `actions.ts`, etiquetas nem `print.css`.
- Commits: `git -c user.name="Granelado" -c user.email="noreply@users.noreply.github.com" commit ...` terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Ramo `feat/estoque-busca-produto`.
- Nunca rodar testes contra `.env.local` (nuvem); pgTAP usa o banco local.
- Textos exatos: orientação sem produto: "Digite no campo o nome do produto que você quer pesquisar e escolha-o na lista."; com produto: "Para trocar de produto, use o botão Trocar produto."; sem resultado: "Nenhum produto encontrado."; excesso: "Há mais produtos. Digite mais letras para refinar."; id inexistente: "Produto não encontrado."

## Review Focus
- Texto com acento/maiúscula ("FLEXIVEL" acha "Cabo flexível"): teste na Task 2.
- Texto vazio ou só espaços: não lista nada (Task 2).
- Mais de 8 resultados: corta em 8 e informa que há mais (Task 2).
- `?produto=` com id de outra loja ou lixo: "Produto não encontrado", sem erro 500 (Task 3).
- Loja sem produtos: mantém "Cadastre um produto primeiro" (Task 3).

---

### Task 1: Índice de products (migração 0029)

**Files:**
- Create: `supabase/migrations/0029_indice_produtos_busca.sql`
- Create: `supabase/tests/202_indice_produtos.sql`

- [ ] **Step 1:** Escrever `202_indice_produtos.sql` (`begin; select plan(1);`) com `select has_index('public', 'products', 'products_store_active_name_idx', ARRAY['store_id','active','name'], 'índice de busca de produtos existe');` e `select * from finish(); rollback;`.
- [ ] **Step 2:** `npx supabase db reset --local` e `npx supabase test db`; esperado: o teste 202 falha (índice inexistente).
- [ ] **Step 3:** Criar a migração com `create index products_store_active_name_idx on public.products (store_id, active, name);` e um comentário de uma linha em português.
- [ ] **Step 4:** `npx supabase db reset --local` e `npx supabase test db`; esperado: todos passam (596 pgTAP).
- [ ] **Step 5:** Commit `feat: índice de busca de produtos (0029)`.

### Task 2: Filtro puro de produtos

**Files:**
- Create: `src/lib/busca-produto.ts`
- Test: `src/lib/busca-produto.test.ts`

**Interfaces:**
- Produces: `type ProdutoBusca = { id: string; name: string; sale_unit: string }`; `const LIMITE_BUSCA = 8`; `function filtrarProdutos(produtos: ProdutoBusca[], texto: string): { itens: ProdutoBusca[]; total: number }` (`total` = quantos combinaram, `itens` = até `LIMITE_BUSCA`).

- [ ] **Step 1:** Escrever testes: `"FLEXIVEL"` acha "Cabo flexível"; `"abo"` acha "Cabo" (meio do nome); nome que começa com o texto vem antes de quem só contém ("Cabo" antes de "Fio de cabo"); `""` e `"   "` devolvem `{ itens: [], total: 0 }`; com 12 combinações devolve `itens.length === 8` e `total === 12`.
- [ ] **Step 2:** `npx vitest run src/lib/busca-produto.test.ts`; esperado: falha (módulo não existe).
- [ ] **Step 3:** Implementar normalizando com `normalize("NFD")`, removendo marcas combinantes, `toLowerCase()` e `trim()`; começa-com antes de contém, depois ordem alfabética.
- [ ] **Step 4:** Rodar o teste; esperado: passa.
- [ ] **Step 5:** Commit `feat: filtro de produtos sem acento`.

### Task 3: Componente BuscaProduto e página

**Files:**
- Create: `src/app/(app)/estoque/BuscaProduto.tsx`
- Test: `src/app/(app)/estoque/BuscaProduto.test.ts`
- Modify: `src/app/(app)/estoque/page.tsx`

**Interfaces:**
- Consumes: `filtrarProdutos`, `ProdutoBusca` (Task 2); `FormIncluir`, `AcoesDoGrupo` (já existem).
- Produces: `function BuscaProduto(props: { produtos: ProdutoBusca[]; escolhido: string | null }): JSX.Element` (`"use client"`). Campo `role="combobox"` com `aria-expanded`, `aria-controls`, lista `role="listbox"`; setas movem, Enter escolhe, Esc fecha; escolher faz `router.replace(`/estoque?produto=${id}`)`; botão "Trocar produto" (visível só com `escolhido`) faz `router.replace("/estoque")`. Frase de orientação num `<p id>` ligado ao campo por `aria-describedby`.

- [ ] **Step 1:** Escrever testes com `createElement` + `renderToStaticMarkup`: sem `escolhido`, o HTML contém o texto de orientação sem produto, `role="combobox"` e não contém "Trocar produto"; com `escolhido`, contém o nome do produto no campo, "Trocar produto" e o texto de orientação com produto.
- [ ] **Step 2:** `npx vitest run "src/app/(app)/estoque/BuscaProduto.test.ts"`; esperado: falha.
- [ ] **Step 3:** Implementar o componente (estado local do texto e do item ativo; resultados via `filtrarProdutos`; mensagens "Nenhum produto encontrado." e "Há mais produtos. Digite mais letras para refinar." conforme `total`). Uma loja com 1 produto já abre escolhido: isso é feito na página (redirecionar com `redirect("/estoque?produto=<id>")` quando só há um produto e nada escolhido).
- [ ] **Step 4:** Reescrever `page.tsx`: `searchParams: Promise<{ produto?: string }>`; carregar só `id, name, sale_unit` de `products` ativos; se `produto` informado, buscar esse produto completo (`id, name, sale_unit, max_qty`) e só os grupos ativos dele; renderizar `BuscaProduto`, depois a seção do produto (saldo, `FormIncluir`, tabela de grupos como hoje). Sem produtos: "Cadastre um produto primeiro (menu Produtos)."; id sem retorno do banco: "Produto não encontrado.". Manter `Suspense` e as consultas de permissão.
- [ ] **Step 5:** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`, `npm run build` e depois `git checkout next-env.d.ts`; esperado: tudo limpo.
- [ ] **Step 6:** Conferir no navegador contra o **banco local** (variáveis de `npx supabase status -o env`): página vazia só com a busca; digitar "cab" lista; escolher mostra só o produto; incluir estoque mantém o produto escolhido; `?produto=lixo` mostra "Produto não encontrado.".
- [ ] **Step 7:** Commit `feat: busca de produto na página de estoque`.

### Task 4: Documentação
**Files:** Modify `docs/retomada.md`, `docs/manual-do-usuario/notas-para-o-manual.md`.
- [ ] **Step 1:** Registrar em `retomada.md` a migração 0029 (a aplicar na nuvem pelo dono), o novo comportamento do estoque e que a 0028 foi aplicada; no manual, uma nota curta de como pesquisar o produto.
- [ ] **Step 2:** Commit `docs: retomada e manual (busca de produto)`.

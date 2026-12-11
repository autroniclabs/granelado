# Visual do Granelado, etapa 1: base visual, menu por perfil e login

> **Para quem executa (agentes):** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa a tarefa. Os passos usam caixas `- [ ]`.

**Objetivo:** instalar a identidade industrial (paleta, fontes, logo, componentes básicos), trocar o menu do app por um menu que mostra a cada pessoa só o que ela pode usar, e refazer a tela de login.

**Arquitetura:** Tailwind CSS v4 com a paleta e as fontes definidas como *tokens* em um único `globals.css`; estilos-base para elementos HTML "pelados" (para as telas ainda não refeitas não ficarem piores com o reset do Tailwind); componentes pequenos em `src/components/ui/`; a lógica do menu em funções puras testadas (`effectivePermissions`, `menuFor`), e o menu lê uma única linha do perfil da pessoa.

**Tecnologias:** Next.js 16.5 (App Router, `cacheComponents`), React 19, Tailwind CSS v4 com `@tailwindcss/turbopack`, `next/font`, Vitest (só `*.test.ts`), Supabase (sem mudança).

**Spec:** `docs/superpowers/specs/2026-12-10-visual-design.md` (aprovado em 2026-12-10). Este plano cobre só a **etapa 1**; as etapas 2 (Pedido e Caixa), 3 (Gestão) e 4 (Site público) terão plano próprio, escrito com os componentes desta etapa já prontos.

## Global Constraints

- Ramo `feat/visual` (já existe, a partir de `feat/controle-de-acesso`). Nada vai para produção sem aprovação do dono; cada etapa vai para uma pré-visualização da Vercel.
- **Next.js 16.5:** ler `node_modules/next/dist/docs/` antes de codar. Tailwind v4 por `app/getting-started/css.md`: pacotes `tailwindcss` e `@tailwindcss/turbopack`, entrada `'*.css': { loaders: ['@tailwindcss/turbopack'] }` em `turbopack.rules` no `next.config.ts` (mantendo `cacheComponents` e `partialPrefetching`), e `@import "tailwindcss";` no CSS global.
- **Só aparência:** nenhuma regra de negócio, função do banco, migração ou teste de banco muda. Nenhum teste de Vitest muda de resultado (hoje 55).
- **Paleta:** chumbo `#2D3134` (escuro `#1F2225`, claro `#3E4347`); concreto `#F4F5F7`; laranja `#F37021` (hover `#D95E14`, suave `#FFF3EB`, **texto de link `#B3470B`**); **texto sobre botão laranja é chumbo escuro `#1F2225`, nunca branco** (contraste de 5,4:1 contra 2,9:1); amarelo `#FFB800` (hover `#E5A600`, suave `#FFF8E1`).
- **Fontes:** títulos Barlow (pesos 600, 700, 800, 900); textos Inter (400 a 700); por `next/font/google`, não pelo CDN; a Geist sai. **Só tema claro:** remover todo `prefers-color-scheme: dark`.
- **Logo:** caixa chumbo `#2D3134` de 44 px, cantos de 8 px, com SVG 32×32 de três quadrados de cantos 2: branco `#FFFFFF` em `x=3 y=17 w=12 h=12`, laranja `#F37021` em `x=17 y=17 w=12 h=12`, amarelo `#FFB800` em `x=10 y=3 w=12 h=12`; ao lado o nome **Granelado** em Barlow 900, **sem frase embaixo**. Não pode aparecer "BASE", "&" nem "GRANEL" separado.
- **Fica de fora, sem exceção:** qualquer texto, imagem, preço, carrinho, calculadora, drive-thru, WhatsApp, endereço ou rodapé do protótipo de referência.
- **Acessibilidade:** contraste de texto de 4,5:1 ou mais (amarelo só sobre chumbo, ou como fundo com texto chumbo escuro); foco de teclado visível; alvos de toque de 48 px (`min-h-12`) nos botões grandes; botões com rótulo em texto.
- **Não mexer:** `src/app/(app)/etiquetas/print.css`, a página de etiquetas, o CSV, o `QrScanner`.
- Commits em português, no padrão do projeto, terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; autor repetido do histórico: `git -c user.name="Granelado" -c user.email="noreply@users.noreply.github.com" commit ...`.
- Rodar sempre: `npx tsc --noEmit`, `npx eslint src`, `npx vitest run`, e `npm run build` ao fim de cada tarefa que mexe em CSS ou layout.

## Review Focus

1. **Perfil ausente ou inativo** (dono da plataforma sem loja, pessoa desativada, linha não legível): o menu mostra só "Sair", sem erro. Teste em Tarefa 4 (`menuFor` com tudo falso devolve lista vazia) e conferência na Tarefa 5.
2. **Ajuste individual de permissão:** caixa com "lançar pedido" ligado passa a ver Pedido; supervisor com "relatórios" desligado deixa de ver Relatórios. Teste na Tarefa 4.
3. **Valor inválido em `profiles.permissions`** (texto, número ou chave desconhecida): ignorar e usar o padrão do nível, sem quebrar. Teste na Tarefa 4.
4. **Impressão de etiquetas e CSV:** o reset do Tailwind não pode mudar o tamanho (30 mm) nem as margens da etiqueta impressa. Conferência manual na Tarefa 7.
5. **Tela estreita (360 px) e teclado:** cabeçalho e menu sem rolagem horizontal da página, login utilizável com uma mão, foco visível. Conferência nas Tarefas 5, 6 e 7.

---

## Mapa de arquivos

- Criar: `src/components/ui/Logo.tsx`, `Logo.test.ts`, `classes.ts`, `classes.test.ts`, `Button.tsx`, `Field.tsx`, `Card.tsx`, `Alert.tsx`, `MenuDoApp.tsx`, `MenuLinks.tsx`; `src/lib/menu.ts`, `menu.test.ts`; `src/lib/tema.test.ts`.
- Modificar: `package.json` (dependências), `next.config.ts`, `src/app/layout.tsx`, `src/app/globals.css`, `src/lib/permissions.ts` e `permissions.test.ts`, `src/app/(app)/layout.tsx`, `src/components/GraceBanner.tsx`, `src/components/AvisosDeAcesso.tsx`, `src/app/login/LoginForm.tsx`.

---

### Tarefa 1: Tailwind, tema, fontes e estilos-base

**Arquivos:** modificar `package.json`, `next.config.ts`, `src/app/layout.tsx`, `src/app/globals.css`; criar `src/lib/tema.test.ts`.

**Interfaces:**
- Produz (tokens no `@theme`): cores `chumbo`, `chumbo-escuro`, `chumbo-claro`, `concreto`, `laranja`, `laranja-escuro`, `laranja-suave`, `laranja-texto`, `amarelo`, `amarelo-escuro`, `amarelo-suave` (usáveis como `bg-laranja`, `text-chumbo` etc.); fontes `font-display` (Barlow) e `font-sans` (Inter).
- Produz (utilitários próprios): `.fundo-grade` (fundo `#1F2225` com grade de linhas brancas 3% a cada 32 px) e `.faixa-aviso` (listras diagonais amarelo `#FFB800` e `#1F2225` de 10 px).

- [ ] **Passo 1: teste que fixa os valores da identidade.** Em `src/lib/tema.test.ts`, ler `src/app/globals.css` com `node:fs` e afirmar que contém, em maiúsculas ou minúsculas, cada cor da paleta acima, os nomes `--font-display`, `--font-sans`, `.fundo-grade` e `.faixa-aviso`, e que **não** contém `prefers-color-scheme`.
- [ ] **Passo 2: rodar e ver falhar** (`npx vitest run src/lib/tema.test.ts`; falha porque os tokens não existem).
- [ ] **Passo 3: instalar e configurar.** `npm install -D tailwindcss @tailwindcss/turbopack`; acrescentar `turbopack.rules` no `next.config.ts` como na documentação, sem remover as opções que já existem.
- [ ] **Passo 4: fontes.** Em `src/app/layout.tsx`, trocar Geist por `Barlow` (pesos `["600","700","800","900"]`, `variable: "--font-barlow"`, subsets `["latin"]`) e `Inter` (`variable: "--font-inter"`), aplicando as duas variáveis na `<html>`; manter `lang="pt-BR"` e os metadados.
- [ ] **Passo 5: `globals.css`.** Substituir todo o conteúdo: `@import "tailwindcss";`, um bloco `@theme` com as cores e com `--font-display: var(--font-barlow), sans-serif` e `--font-sans: var(--font-inter), sans-serif`, os dois utilitários próprios e uma camada `@layer base` com os estilos de elementos sem classe: `body` fundo concreto, texto chumbo, fonte sans; `h1` a `h3` em `font-display` com pesos e tamanhos decrescentes (h1 `text-3xl font-black`); `a` com sublinhado só no hover e cor `laranja-texto` (`#B3470B`) nos links de texto; `label` em bloco, `font-semibold text-sm`; `input`, `select`, `textarea` com borda cinza, cantos `rounded-lg`, `px-3 py-2`, largura máxima 100%, anel laranja no foco; `button` com fundo chumbo, texto branco, `rounded-lg px-4 py-2 font-bold`, hover chumbo-escuro, `disabled:opacity-50`, e `button[type="submit"]` em laranja com texto `text-chumbo-escuro`; `table` com `border-collapse`, `th` alinhado à esquerda e `td/th` com `px-3 py-2` e linha inferior cinza clara; `:focus-visible` com contorno laranja de 2 px. Não usar `prefers-color-scheme`.
- [ ] **Passo 6: verificar.** `npx vitest run` (o novo teste passa e os 55 antigos seguem), `npx tsc --noEmit`, `npx eslint src`, `npm run build` sem erro.
- [ ] **Passo 7: commit** `feat: Tailwind, tema industrial e fontes Barlow e Inter`.

---

### Tarefa 2: Logo do Granelado

**Arquivos:** criar `src/components/ui/Logo.tsx`, `src/components/ui/Logo.test.ts`.

**Interfaces:**
- Produz: `Logo(props: { tom?: "claro" | "escuro"; tamanho?: "md" | "lg" }): JSX.Element` (padrão `"claro"` e `"md"`). `"claro"` usa nome em `text-chumbo-escuro` (para fundo claro); `"escuro"` usa nome branco (para fundo chumbo). `"lg"` aumenta a caixa para 56 px e o nome para `text-3xl`.

- [ ] **Passo 1: teste.** `Logo.test.ts` usa `createElement` e `renderToStaticMarkup` (de `react-dom/server`), sem JSX, e afirma: o HTML contém `Granelado`, `#F37021`, `#FFB800`, `#FFFFFF`, `#2D3134`; **não** contém `BASE`, `GRANEL ` (com espaço) nem `Estoque fracionado`; com `tom: "escuro"` o nome tem a classe `text-white`; com `tamanho: "lg"` a caixa tem a classe `w-14`.
- [ ] **Passo 2: rodar e ver falhar.**
- [ ] **Passo 3: implementar `Logo`** com a caixa e o SVG exatos de Global Constraints; o nome em `font-display font-black tracking-tight`; o SVG com `aria-hidden` e o conjunto com `aria-label="Granelado"`.
- [ ] **Passo 4: rodar e ver passar; `tsc` e `eslint`.**
- [ ] **Passo 5: commit** `feat: logomarca do Granelado`.

---

### Tarefa 3: Componentes básicos de interface

**Arquivos:** criar `src/components/ui/classes.ts`, `classes.test.ts`, `Button.tsx`, `Field.tsx`, `Card.tsx`, `Alert.tsx`.

**Interfaces:**
- Produz (`classes.ts`, funções puras que devolvem texto de classes):
  - `buttonClasses(o?: { variante?: "primario" | "escuro" | "contorno" | "perigo"; tamanho?: "md" | "lg"; cheio?: boolean }): string` (padrão `primario`, `md`).
  - `alertClasses(tom: "aviso" | "erro" | "info" | "ok"): string`.
- Produz (componentes): `Button(props: ButtonHTMLAttributes & { variante?, tamanho?, cheio? })`; `Field(props: { rotulo: string; dica?: string } & InputHTMLAttributes)` (rótulo ligado ao campo por `htmlFor`/`id` gerado com `useId`); `Card(props: { children; className? })` (fundo branco, borda cinza clara, `rounded-2xl`, `p-5`, sombra leve); `Alert(props: { tom: ...; children })` com `role="alert"` para `erro` e `role="status"` nos demais.

- [ ] **Passo 1: testes em `classes.test.ts`.** `buttonClasses()` contém `bg-laranja` e `text-chumbo-escuro` (e **não** `text-white`); `variante: "escuro"` contém `bg-chumbo`; `variante: "perigo"` contém `bg-red-700`; `tamanho: "lg"` contém `min-h-12` e `text-lg`; `tamanho: "md"` contém `min-h-10`; `cheio: true` contém `w-full`; todas contêm `rounded-lg` e `font-display`. `alertClasses("aviso")` contém `bg-amarelo-suave`; `"erro"` contém `text-red-800`; `"ok"` contém `bg-green-50`.
- [ ] **Passo 2: rodar e ver falhar.**
- [ ] **Passo 3: implementar `classes.ts`** (classes escritas por extenso, nunca montadas por pedaços, para o Tailwind enxergar) e os quatro componentes, sem regra de negócio.
- [ ] **Passo 4: rodar e ver passar; `tsc` e `eslint`.**
- [ ] **Passo 5: commit** `feat: componentes básicos de interface (botão, campo, cartão, aviso)`.

---

### Tarefa 4: Permissões efetivas e itens do menu

**Arquivos:** modificar `src/lib/permissions.ts`, `src/lib/permissions.test.ts`; criar `src/lib/menu.ts`, `src/lib/menu.test.ts`.

**Interfaces:**
- Consome: `PERMISSION_KEYS`, `PermissionKey`, `UserRole`, `defaultPermissions(role)` de `permissions.ts`.
- Produz: `effectivePermissions(role: UserRole, ajustes: unknown): Record<PermissionKey, boolean>`: gestor sempre tudo `true`; para os demais, o padrão do nível, sobrescrito apenas por chaves **conhecidas** cujo valor seja **booleano** (qualquer outra coisa é ignorada); `ajustes` que não seja objeto é ignorado. Mesma regra da função `has_permission` do banco.
- Produz (`menu.ts`): `type ItemDoMenu = { href: string; rotulo: string }` e `menuFor(p: Record<PermissionKey, boolean>): ItemDoMenu[]`, na ordem e com as regras: Pedido `/pedido` (`place_order`); Caixa `/caixa` (`release_order`); Estoque `/estoque` (`include_stock` ou `adjust_stock`); Produtos `/produtos` (`manage_products`); Relatórios `/relatorios/movimentacoes` (`reports`); Auditoria `/auditoria` (`audit`); Usuários `/usuarios` (`manage_users`, `manage_access` ou `store_settings`); Aparelhos `/aparelhos` (`manage_access`); Configurações `/configuracoes` (`store_settings`).

- [ ] **Passo 1: testes.** `permissions.test.ts`: `effectivePermissions("manager", {})` tudo `true`; `("cashier", {})` só `release_order`; `("cashier", { place_order: true })` liga também `place_order`; `("supervisor", { reports: false })` desliga `reports` e mantém `audit`; `("seller", { place_order: "sim", chave_inventada: true, reports: 1 })` fica igual ao padrão do vendedor; `("seller", null)` e `("seller", "texto")` iguais ao padrão. `menu.test.ts` (rótulos devolvidos): vendedor `["Pedido"]`; caixa `["Caixa"]`; supervisor `["Pedido","Caixa","Estoque","Relatórios","Auditoria","Usuários","Aparelhos"]`; gestor os 9 na ordem acima; caixa com `place_order` ligado `["Pedido","Caixa"]`; supervisor com `reports` desligado sem "Relatórios"; todas as permissões `false` devolve `[]`.
- [ ] **Passo 2: rodar e ver falhar.**
- [ ] **Passo 3: implementar** as duas funções; reaproveitar `defaultPermissions` (sem duplicar os padrões).
- [ ] **Passo 4: rodar e ver passar; `tsc` e `eslint`.**
- [ ] **Passo 5: commit** `feat: permissões efetivas e itens do menu por perfil`.

---

### Tarefa 5: Cabeçalho e menu do app

**Arquivos:** criar `src/components/ui/MenuDoApp.tsx`, `src/components/ui/MenuLinks.tsx`; modificar `src/app/(app)/layout.tsx`, `src/components/GraceBanner.tsx`, `src/components/AvisosDeAcesso.tsx`.

**Interfaces:**
- Consome: `effectivePermissions`, `menuFor`, `ItemDoMenu`, `Logo`, `Alert`/`alertClasses`, `SairBotao` (existente, em `src/app/(app)/SairBotao.tsx`).
- Produz: `MenuDoApp()` (componente de servidor assíncrono): lê o usuário (`supabase.auth.getUser()`) e **uma única linha** de `profiles` (`name, role, permissions, active`) dessa pessoa; se não houver linha ou `active` for falso, devolve só o botão Sair; senão calcula `menuFor(effectivePermissions(role, permissions))` e renderiza o cabeçalho. `MenuLinks(props: { itens: ItemDoMenu[] })` (componente de cliente): lista de links com `usePathname()` para destacar o item atual (fundo chumbo e texto branco no ativo).

- [ ] **Passo 1: implementar o cabeçalho** em `layout.tsx`: faixa branca fixa no topo com borda inferior cinza clara; à esquerda a `Logo` (link para o primeiro item do menu, ou `/` se não houver); no centro o menu; à direita o nome da pessoa (oculto abaixo de `sm`) e o `SairBotao`. O menu rola na horizontal dentro do próprio cabeçalho em telas estreitas (sem rolagem da página); cada link com `min-h-10`, `px-3` e `font-display font-bold`. O `MenuDoApp` fica dentro de `Suspense` (exigência do `cacheComponents`), com um cabeçalho vazio de mesma altura como `fallback`.
- [ ] **Passo 2: banners.** `GraceBanner` e `AvisosDeAcesso` passam a usar `Alert` (tom `aviso` e `info`) mantendo textos, links e lógica exatamente como estão.
- [ ] **Passo 3: verificar.** `tsc`, `eslint`, `npm run build`. Com o banco local no ar (`npx supabase start`) e `next dev` apontado a ele por variáveis de ambiente (NUNCA contra a nuvem), entrar como vendedor, caixa, supervisor e gestor (usuários criados com a chave de serviço local, como na Fase 6) e conferir no HTML de `/pedido` ou `/caixa` que os links do menu são exatamente os da Tarefa 4; conferir também um usuário sem linha de perfil (só Sair) e a largura de 360 px sem rolagem horizontal da página.
- [ ] **Passo 4: commit** `feat: cabeçalho industrial e menu por perfil`.

---

### Tarefa 6: Tela de login

**Arquivos:** modificar `src/app/login/LoginForm.tsx` (a página `page.tsx` não muda).

**Interfaces:**
- Consome: `Logo`, `Card`, `Field`, `Button`, `Alert`, classes `.fundo-grade` e `.faixa-aviso`.

- [ ] **Passo 1: refazer só o visual** do JSX: tela cheia com fundo concreto; faixa superior escura (`.fundo-grade`) com a `Logo` em tom `escuro` e a `.faixa-aviso` como borda inferior de 8 px; abaixo, um `Card` centralizado (largura máxima 28 rem) que sobe sobre a faixa, com título "Entrar", `Alert` de erro (`tom="erro"`) quando houver erro, os dois `Field` (e-mail, senha) e `Button` `primario` `lg` `cheio` "Entrar"; os dois links de baixo ("Primeiro acesso ou esqueci a senha" e "Ainda não tem loja? Cadastre-se") em `text-laranja-texto`. **Nenhuma linha da lógica muda** (`entrar`, `registrarAparelho`, destinos por perfil, mensagens): conferir com `git diff` que só `className`, imports e a estrutura do JSX mudaram.
- [ ] **Passo 2: verificar.** `tsc`, `eslint`, `npm run build`; entrar de verdade no banco local com os quatro perfis e conferir o destino de cada um (dono → `/dono`, vendedor → `/pedido`, caixa → `/caixa`, gestor e supervisor → `/usuarios`); testar erro de senha; conferir 360 px.
- [ ] **Passo 3: commit** `feat: tela de login no novo visual`.

---

### Tarefa 7: Fechamento da etapa 1 e pré-visualização

**Arquivos:** modificar `docs/superpowers/specs/2026-12-10-visual-design.md` (marcar a etapa 1 como entregue).

- [ ] **Passo 1: suíte completa.** `npx vitest run` (os 55 antigos mais os novos, todos passando), `npx tsc --noEmit`, `npx eslint src`, `npm run build`; `npx supabase test db` sem alteração (nenhuma migração nova).
- [ ] **Passo 2: impressão de etiquetas.** Com o banco local, abrir a página de etiquetas de um grupo e comparar a impressão (pré-visualização do navegador, folha comum) com o ramo `feat/controle-de-acesso`: etiqueta de 30 mm, o mesmo número por linha, sem margens novas. Registrar o resultado aqui. O CSV de movimentações abre igual.
- [ ] **Passo 3: aparência das telas ainda não refeitas.** Abrir Pedido, Caixa, Estoque, Produtos, Relatórios, Auditoria, Usuários, Aparelhos, Configurações, Painel do dono, Cadastro, Primeiro acesso e o site público: nenhuma pode ficar ilegível, com texto sobreposto ou sem botão visível (os estilos-base da Tarefa 1 devem segurar até as etapas 2 a 4). Anotar o que ficou feio, para as próximas etapas.
- [ ] **Passo 4: enviar o ramo** (`git push -u origin feat/visual`) e pedir ao dono para abrir a pré-visualização da Vercel desse ramo e conferir login e menu no celular e no computador. **Não** alterar o ramo de produção.
- [ ] **Passo 5: marcar a etapa 1** como entregue no documento de design e commitar `docs: etapa 1 do visual entregue`, depois de o dono aprovar.

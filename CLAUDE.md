# Granelado — instruções para o Claude

Leia também `AGENTS.md` (este Next.js tem mudanças: consulte `node_modules/next/dist/docs/` antes de codar) e `docs/retomada.md` (estado atual e pendências).

## O projeto
SaaS brasileiro, multi-loja, de controle de estoque de produtos vendidos em pedaços (tubos, cabos, correntes, parafusos). Next.js 16.5 (App Router, `cacheComponents`), React 19, Supabase (RLS, funções SECURITY DEFINER, testes pgTAP), Tailwind v4, Vitest. Quatro níveis: gestor, supervisor, vendedor (celular) e caixa (computador); mais o dono da plataforma (`/dono`).

## Como falar com o dono do projeto
É leigo em programação e escreve em português do Brasil. Responda em português simples, com passo a passo claro, e explique como fazer tudo o que ele precisar fazer sozinho (painéis da Vercel, Supabase, Resend). Antes de ações que mudam produção, pergunte.

## Segurança (não negociável)
- Nunca peça nem manuseie senhas, chaves de API ou a chave de serviço do Supabase. O dono digita isso só no terminal ou nos painéis dele.
- `.env.local` aponta para o Supabase da **nuvem**. Nunca rode testes nem scripts de escrita contra ele. Para testar, use o banco local (`npx supabase start`) com variáveis de ambiente locais (`http://127.0.0.1:54321` e as chaves de `npx supabase status -o env`).
- O CLI do Supabase usa o banco local por padrão; para a nuvem é preciso `--remote` (só com o OK do dono).
- Não publique, não troque o ramo de produção da Vercel e não apague ramos sem o OK explícito do dono. A produção publica o ramo `main`.
- Dados pessoais do dono e do projeto não vão para serviços externos nem para arquivos versionados.

## Regras de produto
- Nenhum preço de mercadoria em nenhuma tela (R2). O preço do plano na página pública é permitido.
- Só tema claro. Paleta: chumbo `#2D3134`/`#1F2225`, laranja `#F37021`, amarelo `#FFB800`, fundo `#F4F5F7`. Texto sobre laranja é chumbo-escuro (branco falha no contraste); links usam `#B3470B`.
- Fontes: Barlow (títulos) e Inter (texto). Logomarca "Granelado" sem frase.
- Menu por perfil vem de `src/lib/menu.ts`; componentes de interface em `src/components/ui/`.
- A impressão de etiquetas (30 mm, `src/app/(app)/etiquetas/print.css`) e o CSV de movimentações não podem mudar sem conferência.
- Cada página confere a permissão no banco; o menu só esconde links, não protege.

## Comandos
- Testes: `npx vitest run` (só `src/**/*.test.ts`, sem jsdom; testes de componente usam `createElement` + `renderToStaticMarkup`).
- Banco: `npx supabase test db` (pgTAP, local). Tipos: `npx tsc --noEmit`. Lint: `npx eslint src`. Build: `npm run build`.
- Se o Vitest falhar com `Cannot read properties of undefined (reading 'config')`, apague `node_modules/.vitest-cache`, `node_modules/.vite-temp` e `node_modules/.vite`.
- Depois de `npm run build`, rode `git checkout next-env.d.ts`.

## Git
- A identidade git não está configurada; não altere o config. Commite com `git -c user.name="Granelado" -c user.email="noreply@users.noreply.github.com" commit ...`.
- Toda mensagem de commit termina com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Trabalho novo em ramo próprio; `main` só recebe o que o dono aprovou.

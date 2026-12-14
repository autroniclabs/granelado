# Retomada do trabalho (atualizado em 13/12/2026)

Use este arquivo para continuar depois de uma queda de energia. O texto bruto da conversa fica em
`C:\Users\jr\.claude\projects\d---PROJETO-GRANEL\79c1ca7c-d382-49d4-a786-47e1eefcdf11.jsonl` (no computador do dono).

## Onde estamos
- Granelado: SaaS de controle de estoque de produtos vendidos em pedaços (Next.js 16.5, React 19, Supabase, Vitest). Dono é leigo e fala português: responder em português simples, com passo a passo.
- **Produção:** www.granelado.com.br publica o ramo **main** (Vercel). O `main` contém a Fase 6 (controle de acesso, tarefas 20–24) e o redesenho visual (etapas 1 a 4), aprovado pelo dono em 11/12/2026.
- Banco da nuvem com migrações 0001–0027. Resend e SMTP configurados. DNS na Vercel.
- A conta do dono é também gestor (mesma conta em `platform_owners`).

## Visual (feito)
- Tailwind v4, tema industrial (chumbo, laranja, amarelo), fontes Barlow + Inter, logomarca "Granelado" sem frase, só tema claro.
- Componentes em `src/components/ui/` (Logo, Button, Field, Card, Alert, Badge, MenuDoApp, MenuLinks, classes.ts).
- Menu por perfil: `src/lib/menu.ts` (`menuFor`, `destinoInicial`) e `effectivePermissions` em `src/lib/permissions.ts`.
- Entrada: gestor e supervisor vão para `/gestao`; vendedor para `/pedido`; caixa para `/caixa`; dono para `/dono`.
- Contraste: texto sobre laranja é chumbo-escuro `#1F2225` (branco falha); links usam `#B3470B`.
- Documentos: `docs/superpowers/specs/2026-12-10-visual-design.md`, `...-visual-stitch.md` e o plano em `docs/superpowers/plans/`.

## Feito depois do visual (12/12/2026)
- Cabeçalhos de segurança simples em `next.config.ts` (câmera liberada só para o próprio site). O CSP ainda não foi feito: seria em modo de teste (`Report-Only`) primeiro.
- Cadastro público **fechado** (migração 0023, tabela `platform_settings`, chave `signup_open`; função `signup_open()`). Convites do dono continuam. Para reabrir: `update public.platform_settings set value = 'true'::jsonb where key = 'signup_open';` no editor SQL do Supabase.
- Vários donos (migração 0025; seção "Donos da plataforma" em `/dono`). Página **Conta** (`/conta`) para todos trocarem a própria senha; "Sair da gestão" agora fica nela.
- Sem limite de aparelhos para dono, gestor e supervisor (migrações 0024, 0026, 0027); vendedor e caixa seguem com 2 aprovados e 5 pendentes.
- **Ajuda "?" nos campos** (componente `src/components/ui/Ajuda.tsx`, aparece ao passar o mouse, tocar ou focar): Unidade de venda, Menor fração vendida, Aceita estorno, botão Gerar código e "Total de unidades a incluir" na entrada de estoque.
- **Simplificação de unidades:** o sistema **não converte** unidades. Saíram do cadastro de produto os campos "Unidade de compra" e "conversão" (o app grava `null` e `1`; as colunas ainda existem no banco). Tudo é na unidade de venda (m, cm, kg, g, un, L, ml ou outra digitada). Quem vende em gramas usa `g` e digita as quantidades em gramas.
- Migrações 0001 a 0027 aplicadas na nuvem; a 0028 (quantidades inteiras) está no `main` e ainda NÃO foi aplicada na nuvem (o dono roda o `db push`). Todos os ramos antigos foram apagados; só existe o `main`.
- Suítes: 100 Vitest, 595 pgTAP.

## Passo a passo de publicação (o que o dono faz)
Quando há migração nova: `git checkout <ramo>`, `npx supabase db push --remote --dry-run` (deve listar só as migrações novas), depois `npx supabase db push --remote`, depois `git checkout main` e avisar o Claude, que junta no `main` (a Vercel publica o `main` sozinha). Sem migração, basta o Claude juntar no `main`.

## Pendências (ordem sugerida)
1. **Testes guiados com o dono** (em andamento; o cadastro do primeiro produto foi o Teste 1, falta o **Teste 2: entrada de estoque**): cadastro de produto, estoque e etiquetas, criação de usuários, pedido pelo vendedor e finalização no caixa, relatórios, fim de expediente, auditoria, aparelhos, configurações. A câmera já foi testada e abre; a **leitura de etiquetas** e a **impressão (30 mm)** ficam para depois.
2. **CSP** (política de conteúdo) em modo de teste primeiro.
3. Limite de tentativas de login e backups do Supabase (verificar).
4. **Termos e Privacidade** definitivos (hoje provisórios).
5. Refinar telas de gestão; aviso de desenvolvimento `Date.now()` nas telas da loja (o build passa).
6. Conversa com contador; Vercel Hobby é uso não comercial (migrar para Pro antes de cobrar).
7. A conta do dono ainda é também gestor da loja de teste; vale ter uma conta de dono sem loja. (O login manda quem é dono para `/dono`; a loja se abre digitando `/gestao` na barra de endereço.)
8. Corrigir uma palavra errada no template de e-mail do Supabase (painel: Authentication, Emails; modelos Confirm sign up e Magic Link). O dono já foi orientado; a cópia local é `supabase/templates/codigo.html`.

## Regras que não podem ser quebradas
- Nunca pedir ou manusear senhas, chaves de API ou a chave de serviço; o dono digita só no terminal ou nos painéis dele.
- `.env.local` aponta para a nuvem: **nunca** rodar testes ou scripts de escrita contra ele. Para testar, usar o banco local (`npx supabase start`) e variáveis de ambiente locais (`http://127.0.0.1:54321` e as chaves de `npx supabase status -o env`).
- O CLI do Supabase usa o banco local por padrão; para a nuvem é preciso `--remote`.
- Sem preços de mercadoria em nenhuma tela (regra R2). O preço do plano na página pública é permitido.
- Ler `node_modules/next/dist/docs/` antes de codar (AGENTS.md: este Next.js tem mudanças).
- Commits: `git -c user.name="Granelado" -c user.email="noreply@users.noreply.github.com" commit ...`, terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Não alterar o git config.
- Não mudar o ramo de produção da Vercel nem publicar sem o OK do dono.

## Dicas práticas
- Vitest falha com `Cannot read properties of undefined (reading 'config')` quando o cache corrompe: apagar `node_modules/.vitest-cache`, `node_modules/.vite-temp` e `node_modules/.vite`.
- Depois de `npm run build`, rodar `git checkout next-env.d.ts`.
- Docker Desktop: `C:\Users\jr\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe`.

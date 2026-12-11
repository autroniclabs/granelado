# Retomada do trabalho (ponto de salvamento de 11/12/2026)

Use este arquivo para continuar depois de uma queda de energia. O texto bruto da conversa fica em
`C:\Users\jr\.claude\projects\d---PROJETO-GRANEL\79c1ca7c-d382-49d4-a786-47e1eefcdf11.jsonl` (no computador do dono).

## Onde estamos
- Granelado: SaaS de controle de estoque de produtos vendidos em pedaços (Next.js 16.5, React 19, Supabase, Vitest). Dono é leigo e fala português: responder em português simples, com passo a passo.
- **Produção:** www.granelado.com.br publica o ramo **main** (Vercel). O `main` contém a Fase 6 (controle de acesso, tarefas 20–24) e o redesenho visual (etapas 1 a 4), aprovado pelo dono em 11/12/2026.
- Banco da nuvem (Supabase `zggsgiivqxhoftmnhrya`) com migrações 0001–0022. Resend e SMTP configurados. DNS na Vercel.
- A conta do dono é também gestor (mesma conta em `platform_owners`).
- Suítes: 85 testes Vitest, 557 pgTAP.

## Visual (feito)
- Tailwind v4, tema industrial (chumbo, laranja, amarelo), fontes Barlow + Inter, logomarca "Granelado" sem frase, só tema claro.
- Componentes em `src/components/ui/` (Logo, Button, Field, Card, Alert, Badge, MenuDoApp, MenuLinks, classes.ts).
- Menu por perfil: `src/lib/menu.ts` (`menuFor`, `destinoInicial`) e `effectivePermissions` em `src/lib/permissions.ts`.
- Entrada: gestor e supervisor vão para `/gestao`; vendedor para `/pedido`; caixa para `/caixa`; dono para `/dono`.
- Contraste: texto sobre laranja é chumbo-escuro `#1F2225` (branco falha); links usam `#B3470B`.
- Documentos: `docs/superpowers/specs/2026-12-10-visual-design.md`, `...-visual-stitch.md` e o plano em `docs/superpowers/plans/`.

## Pendências (ordem sugerida)
1. **Impressão de etiquetas (30 mm):** conferir com o visual novo, de preferência no celular real. O reset do Tailwind pode ter mexido em margens. Arquivo: `src/app/(app)/etiquetas/print.css` (não foi alterado).
2. **Conta de dono separada** da de gestor (hoje o proxy não aplica o portão de aparelho em `/dono`).
3. **Termos e Privacidade** definitivos (hoje provisórios).
4. Refinar telas de gestão (cartões de resumo, filtros); ajustes finos que o dono pedir.
5. Aviso de desenvolvimento `Date.now()` nas telas da loja (layout do app); o build de produção passa. Origem não confirmada.
6. Apagar os ramos `feat/controle-de-acesso` e `feat/visual` (já estão no `main`), só com o OK do dono.
7. Teste real da câmera/etiquetas no celular; conversa com contador; Vercel Hobby é uso não comercial (migrar para Pro antes de cobrar).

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

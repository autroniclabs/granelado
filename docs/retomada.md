# Retomada do trabalho (atualizado em 25/12/2026)

Use este arquivo para continuar depois de uma queda de energia. O texto bruto da conversa fica em
`C:\Users\jr\.claude\projects\d---PROJETO-GRANEL\20d5b93a-dc12-4578-9804-a4fc42132798.jsonl` (no computador do dono).

## Parei aqui (29/12/2026)
- **Visual verde**, etapas 1 a 3 prontas no ramo `feat/visual-verde` (só neste computador, **não publicado**): cores, fonte, logo, menu lateral, formulários, início da gestão e Estoque com a trena. Sem migração no banco. 179 testes Vitest.
- Falta: o dono conferir as fotos (`D:\\Downloads\\granelado-etapas2e3`) e autorizar juntar no `main`. Depois, etapas 4 a 6 do desenho em `docs/superpowers/specs/2026-12-29-visual-verde-design.md`.
- Já no ar: registro de alterações, planilhas com acentos (Windows-1252), traço de corte, repetir a senha. Teste guiado de usuários aprovado.

## Onde estamos
- Granelado: SaaS de controle de estoque de produtos vendidos em pedaços (Next.js 16.5, React 19, Supabase, Vitest). Dono é leigo e fala português: responder em português simples, com passo a passo.
- **Produção:** www.granelado.com.br publica o ramo **main** (Vercel). O `main` contém a Fase 6 (controle de acesso, tarefas 20–24) e o redesenho visual (etapas 1 a 4), aprovado pelo dono em 11/12/2026.
- Banco da nuvem com migrações 0001–0029 (a 0028 foi aplicada em 20/12/2026 e a 0029 confirmada em 24/12/2026). Resend e SMTP configurados. DNS na Vercel.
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
- (Em 12/12:) migrações 0001 a 0027 aplicadas na nuvem; todos os ramos antigos foram apagados e só existia o `main`.
- Suítes: 111 Vitest, 596 pgTAP (tsc, eslint e build limpos).

## Feito em 13 a 18/12/2026 (tudo no `main`, enviado ao GitHub)
- **Cadastro de produto:** ao salvar um produto novo, o campo Código é limpo; o formulário fica no topo e a lista de produtos abaixo, separada por linha.
- **Quantidades sempre inteiras** (entrada, baixa, pedido do vendedor, contagem da auditoria, menor fração e máximo do produto). Quem vende menos de 1 kg ou 1 litro cadastra o produto em `g` ou `ml`. Regra no app (`src/lib/inteiro.ts`) **e no banco** (migração `0028_quantidades_inteiras.sql`, restrições `..._inteira`, só para linhas novas ou alteradas). Teste pgTAP `201_quantidades_inteiras.sql`.
- **Entrada de estoque:** saiu o campo "Cópias da etiqueta"; sai **uma etiqueta por unidade incluída** (máximo 60). A página de impressão abre em **nova aba**; se o navegador bloquear, a mensagem tem o link "Abrir etiquetas".
- **Tela de impressão** (`src/app/(impressao)/etiquetas/`): fica fora do layout da loja, sem menu e sem o aviso de acesso; título "Impressão de Etiquetas". O `print.css` (30 mm) não mudou, só de pasta.
- **Gerar código:** 9 caracteres (letras maiúsculas e números, sem 0, O, 1, I). A etiqueta imprime **código-grupo** (ex.: `K7MQ3XB9T-12`); código digitado longo é cortado em 12 caracteres e a letra encolhe. O QR segue só com o número do grupo.
- **Aparelhos:** na linha do aparelho do próprio gestor "Aguardando" há o link "Confirmar com o código do e-mail" (a regra do banco, que impede o gestor de aprovar o próprio aparelho, foi mantida de propósito).
- Manual do usuário (`docs/manual-do-usuario/notas-para-o-manual.md`) atualizado com o código de 9 caracteres e o limite de 12 na etiqueta.

## Feito em 20/12/2026 (já no `main` e no GitHub)
- **Estoque com busca de produto:** `/estoque` agora abre vazia, só com um campo de pesquisa (combobox). Escolhido o produto, a URL ganha `?produto=<id>` e a página mostra só ele (saldo, formulário de entrada e grupos). Loja com um único produto: ele vem escolhido sozinho. `?produto=` com lixo ou de outra loja mostra "Produto não encontrado".
- **Migração 0029** (índice `products_store_active_name_idx`) **já aplicada na nuvem** (conferido pelo dono em 24/12/2026 com `npx supabase migration list --remote`: 0029 aparece nas colunas Local e Remote).
- **Supabase CLI atualizado para 3.7.0** (commit já no `main` e enviado ao GitHub).
- **Teste 2 (entrada de estoque e etiquetas), parte feita pelo dono:** entrada de 3 unidades e impressão física funcionaram; as recusas (0, negativo, fração, acima do máximo) também funcionaram. Spinner de carregamento na busca de produto: anel grosso laranja, meio segundo por volta (`src/components/ui/Spinner.tsx`).
- Suítes: 111 Vitest, 596 pgTAP.

## Pronto no ramo, falta publicar (24/12/2026): Registro de alterações
- Ramo `feat/registro-alteracoes` (**não está no `main`, ou seja, ainda não está no site**). Desenho em `docs/superpowers/specs/2026-12-23-registro-de-alteracoes-design.md`, plano em `docs/superpowers/plans/2026-12-23-registro-de-alteracoes.md`. As 5 tarefas estão feitas.
- **Aba nova:** Auditoria → **Registro de alterações** (`/auditoria/registro`): resumo de hoje, filtros (período, usuário, categoria, incluir rotina), tabela de 50 em 50 e botão **Baixar planilha**.
- **Quem vê o quê** (conferido no banco): é preciso ter a permissão **Auditoria**. O gestor vê tudo da loja. O supervisor (e qualquer outro que não seja gestor) **não vê** "Pessoas e permissões", "Produtos e configuração" nem "Outras", e não vê ações de acesso e aparelhos de gestores e supervisores.
- **Leitura direta fechada** (dentro da 0030, decisão do dono em 25/12): pela API, só o gestor da loja e o dono da plataforma leem o registro bruto; os demais só pelas telas.
- **Reimpressão de etiqueta agora exige motivo** (até 200 letras). O registro é gravado antes de abrir a janela de impressão.
- Melhorias que ficaram para depois: a baixa não diz de qual grupo foi ("Saldo 10 → 8"); planilha muito grande (milhares de linhas) demora e, se alguém mexer na loja durante o download, pode repetir uma linha.
- Suítes: 164 Vitest, 643 pgTAP (tsc, eslint e build limpos). Testes automáticos apenas: **ninguém testou as telas novas à mão ainda**.
- Banco da nuvem: a 0029 **já está aplicada**; **falta só a 0030**.

### O que o dono faz para publicar
**Atenção:** faça os passos 3 e 4 um logo depois do outro, num horário sem movimento, e deixe o Claude aberto e avisado **antes** do passo 3. Do passo 3 até a Vercel terminar de publicar (alguns minutos depois do passo 4), a **reimpressão de etiqueta não funciona** no site (a 0030 muda o banco e o site ainda é o antigo).
1. No terminal, na pasta do projeto: `git checkout feat/registro-alteracoes`.
2. `npx supabase db push --remote --dry-run` (só mostra o que faria). Deve listar **apenas** a `0030_registro_de_alteracoes.sql`. Se listar outra coisa, pare e avise o Claude.
3. `npx supabase db push --remote` (aplica de verdade). Se o terminal pedir senha, digite só no terminal; não mande para ninguém.
4. Na mesma hora: `git checkout main` e avisar o Claude para juntar o ramo no `main` e enviar (a Vercel publica sozinha em alguns minutos).
5. Conferir no site: em **Estoque**, clicar em **Reimprimir etiqueta** num grupo, tentar imprimir sem motivo (deve recusar), preencher o motivo e imprimir; depois abrir **Auditoria → Registro de alterações** e ver se a linha aparece com o motivo. **Esta conferência ainda está pendente.**

### Para corrigir depois
- **Outras telas e a conta dono + gestor:** Movimentações, Usuários, Aparelhos e outras parecem não filtrar pela loja atual; a conta que é dono da plataforma e gestor pode ver nomes de outras lojas nelas. No Registro de alterações isso já foi corrigido (`lerLojaAtual` em `auditoria/registro/consulta.ts`).

### Perguntas em aberto para o dono
- A divisão do supervisor usa o nível **atual** da pessoa: quem deixou de ser supervisor passa a aparecer no histórico de acessos que o supervisor vê. Está bom assim?

## Passo a passo de publicação (o que o dono faz)
Quando há migração nova: `git checkout <ramo>`, `npx supabase db push --remote --dry-run` (deve listar só as migrações novas), depois `npx supabase db push --remote`, depois `git checkout main` e avisar o Claude, que junta no `main` (a Vercel publica o `main` sozinha). Sem migração, basta o Claude juntar no `main`.

## Pendências (ordem sugerida)
2. **Testes guiados com o dono** (em andamento): o Teste 1 (cadastro de produto) está feito. **Teste 2: entrada de estoque** com **impressão de etiquetas**: entrada de 3 unidades e impressão física e as recusas (0, negativo, fração, acima do máximo) já funcionaram (20/12/2026); falta conferir só a reimpressão registrada na auditoria (depois de publicar o Registro de alterações; passo 5 acima). Depois: criação de usuários, pedido pelo vendedor e finalização no caixa, relatórios, fim de expediente, auditoria, aparelhos, configurações. A câmera já abre; a **leitura de etiquetas** ainda não foi testada.
3. **CSP** (política de conteúdo) em modo de teste primeiro.
4. Limite de tentativas de login e backups do Supabase (verificar).
5. **Termos e Privacidade** definitivos (hoje provisórios).
5b. Decidido não fazer (dono, 20/12): restaurar o nome do produto com Esc ou clique fora, e aviso de status para leitor de tela.
6. Refinar telas de gestão; aviso de desenvolvimento `Date.now()` nas telas da loja (o build passa).
7. Conversa com contador; Vercel Hobby é uso não comercial (migrar para Pro antes de cobrar).
8. A conta do dono ainda é também gestor da loja de teste; vale ter uma conta de dono sem loja. (O login manda quem é dono para `/dono`; a loja se abre digitando `/gestao` na barra de endereço.)
9. Corrigir uma palavra errada no template de e-mail do Supabase (painel: Authentication, Emails; modelos Confirm sign up e Magic Link). O dono já foi orientado; a cópia local é `supabase/templates/codigo.html`.

## Regras que não podem ser quebradas
- Nunca pedir ou manusear senhas, chaves de API ou a chave de serviço; o dono digita só no terminal ou nos painéis dele.
- `.env.local` aponta para a nuvem: **nunca** rodar testes ou scripts de escrita contra ele. Para testar, usar o banco local (`npx supabase start`) e variáveis de ambiente locais (`http://127.0.0.1:54321` e as chaves de `npx supabase status -o env`).
- O CLI do Supabase usa o banco local por padrão; para a nuvem é preciso `--remote`.
- Sem preços de mercadoria em nenhuma tela (regra R2). O preço do plano na página pública é permitido.
- Ler `node_modules/next/dist/docs/` antes de codar (AGENTS.md: este Next.js tem mudanças).
- Commits: `git -c user.name="Granelado" -c user.email="noreply@users.noreply.github.com" commit ...`, terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Não alterar o git config.
- Não mudar o ramo de produção da Vercel nem publicar sem o OK do dono.

## Dicas práticas
- No Git Bash o Vitest às vezes falha mesmo limpando o cache; no **PowerShell** funciona (apagar as três pastas e rodar `npx vitest run`).
- Vitest falha com `Cannot read properties of undefined (reading 'config')` quando o cache corrompe: apagar `node_modules/.vitest-cache`, `node_modules/.vite-temp` e `node_modules/.vite`.
- Depois de `npm run build`, rodar `git checkout next-env.d.ts`.
- `npx supabase db reset --local` antes de rodar `npx supabase test db` se houver sobra de testes manuais.
- Docker Desktop: `C:\Users\jr\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe`.

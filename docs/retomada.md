# Retomada do trabalho (atualizado em 29/12/2026)

Use este arquivo para continuar depois de uma queda de energia. O texto bruto da conversa fica em
`C:\Users\jr\.claude\projects\d---PROJETO-GRANEL\20d5b93a-dc12-4578-9804-a4fc42132798.jsonl` (no computador do dono).

## Parei aqui (29/12/2026)
- **Visual verde, etapas 1 a 4: publicadas** (no `main` e enviadas ao GitHub). Falta o dono conferir no site as cores e telas da etapa 4 (Produtos, Usuários, Aparelhos, Relatórios, Auditoria, Configurações).
- **Próximo:** etapa 5 (Pedido e Caixa, **sem toques a mais no celular**) e etapa 6 (página pública, login e avisos). Desenho em `docs/superpowers/specs/2026-12-29-visual-verde-design.md`.
- Banco da nuvem em dia: migrações 0001 a 0031 aplicadas. Nada para rodar no banco.
- Suítes: 182 Vitest, 651 pgTAP (o banco não mudou depois da 0031).

## Onde estamos
- Granelado: SaaS de controle de estoque de produtos vendidos em pedaços (Next.js 16.5, React 19, Supabase, Vitest). Dono é leigo e fala português: responder em português simples, com passo a passo.
- **Produção:** www.granelado.com.br publica o ramo **main** (Vercel). O `gh` não está instalado: o Claude não vê o painel da Vercel.
- Resend e SMTP configurados. DNS na Vercel.
- A conta do dono é também gestor (mesma conta em `platform_owners`).

## Visual atual (verde)
- Tailwind v4, só tema claro. Ação `#0F6B55`, menu `#0C3B31`, claro `#E3F5EE`, fundo `#F7F9F9`, texto `#17332C`. Fonte DM Sans. Logomarca: cubo verde e "Granelado", sem frase.
- Menu lateral (`src/components/ui/MenuLateral.tsx`), ícones em dois tons (`Icone.tsx`), Estoque com a trena (`Trena.tsx`).
- **Uma cor por assunto** (etapa 4): verde (pedido, auditoria, aparelhos), azul (caixa, relatórios), âmbar (estoque, usuários), roxo (produtos, configurações). Ver `src/components/ui/cores.ts`, `Pagina.tsx` e `main[data-assunto]` em `globals.css`.
- Registro de alterações: uma cor por categoria (`auditoria/registro/coresDaCategoria.ts`). A lista ação → categoria de `src/lib/registro.ts` espelha a da migração 0030, e há teste que compara as duas.
- Menu por perfil: `src/lib/menu.ts` (`menuFor`, `destinoInicial`) e `effectivePermissions` em `src/lib/permissions.ts`.
- Entrada: gestor e supervisor vão para `/gestao`; vendedor para `/pedido`; caixa para `/caixa`; dono para `/dono`.
- O tema antigo (chumbo e laranja) foi substituído; os documentos de 10/12 em `docs/superpowers/` são só histórico.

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

## Feito em 24 a 29/12/2026 (tudo publicado)
- **Registro de alterações** (migração 0030): aba em Auditoria (`/auditoria/registro`) com resumo de hoje, filtros, tabela e **Baixar planilha**. Precisa da permissão Auditoria; o supervisor não vê pessoas, permissões, configuração nem os acessos de gestores e supervisores. Reimpressão de etiqueta agora **exige motivo**. Conferido pelo dono.
- **Planilhas** em Windows-1252, para o Excel antigo mostrar os acentos (`src/lib/csv.ts`).
- **Etiqueta:** linha de corte cheia à esquerda (`print.css`), conferida pelo dono.
- **Repetir a senha** no primeiro acesso e no cadastro da loja.
- **Produto com peça em estoque não pode ser editado** (migração 0031, teste `205_produto_em_estoque.sql`), e botão **Novo** na tela de produtos.
- **Visual verde**, etapas 1 a 4.

### Para corrigir depois
- **Outras telas e a conta dono + gestor:** Movimentações, Usuários, Aparelhos e outras parecem não filtrar pela loja atual; a conta que é dono da plataforma e gestor pode ver nomes de outras lojas nelas. No Registro de alterações isso já foi corrigido (`lerLojaAtual` em `auditoria/registro/consulta.ts`).
- Registro de alterações: a baixa não diz de qual grupo foi ("Saldo 10 → 8"); planilha muito grande demora e pode repetir uma linha se alguém mexer na loja durante o download.

### Perguntas em aberto para o dono
- A divisão do supervisor usa o nível **atual** da pessoa: quem deixou de ser supervisor passa a aparecer no histórico de acessos que o supervisor vê. Está bom assim?

## Passo a passo de publicação (o que o dono faz)
Quando há migração nova: `git checkout <ramo>`, `npx supabase db push --remote --dry-run` (deve listar só as migrações novas), depois `npx supabase db push --remote`, depois `git checkout main` e avisar o Claude, que junta no `main` (a Vercel publica o `main` sozinha). Sem migração, basta o Claude juntar no `main`.

## Pendências (ordem sugerida)
2. **Testes guiados com o dono:** feitos cadastro de produto, entrada de estoque com impressão, reimpressão registrada na auditoria, criação de usuários e aprovação de aparelhos. Faltam: pedido pelo vendedor e finalização no caixa, relatórios, fim de expediente, contagem da auditoria e configurações. A câmera já abre; a **leitura de etiquetas** ainda não foi testada.
3. **CSP** (política de conteúdo) em modo de teste primeiro.
4. Limite de tentativas de login e backups do Supabase (verificar).
5. **Termos e Privacidade** definitivos (hoje provisórios).
5b. Decidido não fazer (dono, 20/12): restaurar o nome do produto com Esc ou clique fora, e aviso de status para leitor de tela.
6. Ramos já juntados no `main` continuam neste computador (apagar só com o OK do dono). Aviso de desenvolvimento `Date.now()` nas telas da loja (o build passa).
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

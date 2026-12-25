# Registro de alterações (design)

## Intenção
O gestor da loja precisa saber, como dono, o que mexeu em estoque, pedidos, pessoas, acessos e configuração: **quem, quando, o quê e por quê**. O supervisor vê só o que cabe a ele. Hoje o banco já grava tudo em `audit_log` (mais de 30 tipos de ação), mas nenhuma tela mostra, e a reimpressão de etiqueta não guarda motivo.

## Objetivos
- Aba **Registro de alterações** na tela Auditoria, com resumo de hoje, filtros, tabela paginada e botão **Baixar planilha** (mesmos filtros).
- Colunas: Data e hora (fuso da loja), Usuário ("0001 - Nome"), O que foi feito, Detalhe, Motivo.
- Visibilidade por nível aplicada **no banco**, não só na tela.
- Reimpressão de etiqueta passa a **exigir motivo**.

## Não objetivos
- Nenhum relatório paralelo a Movimentações e Fim de expediente (continuam como estão).
- Nenhuma tela de edição: o registro é só leitura e ninguém o altera ou apaga.
- Nenhum preço de mercadoria (R2). Nenhuma mudança em `print.css` (30 mm), na etiqueta nem no CSV de movimentações.
- Nada de CSV com "antes e depois" bruto.

## Decisões do dono (23/12/2026)
- Agrupamento e peso (atenção x rotina) conforme a tabela abaixo: aprovado.
- Supervisor não vê "Pessoas e permissões" nem "Produtos e configuração": aprovado.
- Reimpressão com motivo obrigatório: sim.

## Categorias e peso
| Categoria (filtro) | Ações | Peso | Supervisor |
|---|---|---|---|
| Estoque | baixa, grupo_excluido, etiqueta_substituida, reimpressao, etiqueta_invalida, aviso_grupo_aberto_ignorado | atenção | vê |
| Estoque | grupo_incluido | rotina | vê |
| Pedidos | pedido_cancelado, pedido_estornado | atenção | vê |
| Pedidos | pedido_lancado, pedido_liberado | rotina | vê |
| Acessos e aparelhos | aparelho_novo, aparelho_aprovado, aparelho_recusado, aparelho_revogado, sessao_derrubada, acesso_negado, acesso_pausado, acesso_liberado, liberacao_temporaria, liberacao_cancelada | atenção | só quando a pessoa afetada é vendedor ou caixa |
| Acessos e aparelhos | aparelho_registrado | rotina | idem |
| Pessoas e permissões | usuario_criado, permissao_alterada, nivel_alterado, convite_aceito, usuario_ativado, usuario_inativado, gestor_nomeado, gestor_excluido, gestor_saiu | atenção | não vê |
| Produtos e configuração | produto_criado, produto_alterado, sku_alterado, expediente_alterado, escala_alterada, fuso_alterado | atenção | não vê |
| Auditoria | auditoria_aberta, auditoria_encerrada, consistencia_verificada | rotina | vê |
Ação desconhecida (nova no futuro): categoria "Outras", peso atenção, só o gestor vê. Ações sem loja (`store_id` nulo, da plataforma) nunca aparecem.

## Abordagem escolhida
Duas funções no banco (leitura, `security definer`, exigem a permissão `audit`): uma entrega as linhas já filtradas pelo nível de quem pergunta; outra entrega a contagem do dia para os cartões. A tela e a planilha só formatam. Rótulos em português e texto do "Detalhe" ficam em uma função pura no app (`src/lib/registro.ts`), testada; ação sem rótulo conhecido aparece com o nome técnico. Alternativas descartadas: ler `audit_log` direto pelo navegador (a regra por nível ficaria só no app) e uma view por loja (sem RLS e difícil de manter).

## Comportamento
- Rota `/auditoria/registro` (abas "Contagens" = `/auditoria`, "Registro de alterações"). Planilha em `/auditoria/registro/csv`.
- Filtros: período (padrão últimos 7 dias, obrigatório), usuário (código), categoria, caixa "incluir rotina" (desligada por padrão). Paginação de 50 em 50 (`?pagina=`), ordem fixa: mais recente primeiro, desempate por id.
- Cartões "Hoje" (dia no fuso da loja): contagem por ação de atenção que aconteceu hoje (no máximo os tipos presentes), respeitando a visibilidade.
- Motivo: `after->>'reason'` ou `after->>'motivo'`; sem motivo mostra "—".
- Planilha: mesmas linhas e filtros, em lotes de 1.000 e limite de 200.000 como Movimentações, via `src/lib/csv.ts`; erro de permissão devolve 403.
- Reimpressão: na tela de impressão (só no modo reimpressão) aparece o campo **Motivo** obrigatório; o botão Imprimir só registra e imprime com motivo preenchido. `log_reprint(p_group, p_reason)` recusa motivo vazio com `motivo_obrigatorio` e grava `reason` e `code`.
- Linhas antigas de reimpressão ficam com "—" no motivo.

## Segurança
- `audit_log` continua só com SELECT para `authenticated`; teste garante que UPDATE e DELETE são negados.
- Leitura direta da tabela (decisão do dono, 25/12/2026): a política da 0030 libera linhas só para o gestor da própria loja e para o dono da plataforma.
- Sem a permissão `audit`, as duas funções levantam `sem_permissao`. Nunca devolvem linhas de outra loja.
- Supervisor: o banco filtra por categoria e, nas ações de acesso, pela função (papel) da pessoa afetada.

## Restrições
- Cada página confere a permissão no banco; menu só esconde link. Tema claro e componentes de `src/components/ui/`.
- Quantidades já são inteiras; nada a ver aqui.
- Migração nova `0030` (o dono aplica na nuvem, junto com a 0029).

## Fica a critério de quem constrói
Texto exato de cada rótulo e do Detalhe (em português simples), desde que cubra todas as ações da tabela.

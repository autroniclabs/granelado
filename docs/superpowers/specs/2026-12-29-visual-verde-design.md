# Visual verde do Granelado

Data: 2026-12-29. Estado: **aprovado pelo dono em 2026-12-29**. Substitui a identidade de `2026-12-10-visual-design.md`.

## Intenção
Dar ao Granelado cara de produto profissional antes de apresentar às lojas. Referência: a tela "Essencial" trazida pelo dono (cores e ícones) e a maquete "2 Prioridades".

## Abordagens
1. **Claro:** menu branco e grade de cartões. Fácil, mas os cartões repetem o menu.
2. **Prioridades (escolhida pelo dono):** menu verde-escuro, atalhos pequenos e o que espera pelo gestor em destaque.
3. **Trena:** menu estreito. Da 3 fica só a **trena**, na tela de Estoque.

## Decisões do dono
- Menu na lateral esquerda; cores e ícones da referência; logo nova (`2026-12-29-logo.svg`), no lugar dos três quadrados.

## Decisões minhas (o dono pode corrigir)
- **Cores:** verde `#0F6B55` (ação, texto branco), verde-escuro `#0C3B31` (menu), verde-claro `#E3F5EE`, fundo `#F7F9F9`, texto `#17332C`. Laranja e amarelo saem de **todas** as telas. Só tema claro.
- **Fonte:** DM Sans em títulos e textos (a das maquetes), no lugar de Barlow e Inter.
- **Ícones:** SVG próprios, de traço, sem biblioteca.
- **Menu:** agrupado em Vender, Mercadoria, Conferir e Loja, só com o que a pessoa pode usar (`src/lib/menu.ts`). No celular vira menu recolhido no topo.
- **Início da gestão (`/gestao`):** atalhos; "Precisa de você" (pedidos aguardando no caixa, aparelhos para aprovar, auditoria em andamento); "Hoje na loja" (pedidos lançados, liberados, baixas). Cada número só aparece para quem tem a permissão, conta só a loja atual e usa o dia no fuso da loja.
- **Trena (Estoque):** uma barra por peça, saldo sobre quantidade inicial. O número continua escrito.

## Etapas (cada uma só vai ao ar depois de o dono conferir)
1. Cores, fonte, logo, ícone da aba, menu lateral e ícones. **Formulários de todas as telas:** nome do campo em cima, campos alinhados, mesma largura e espaçamento regular, botões no fim.
2. Início da gestão.
3. Estoque com a trena.
4. Demais telas de gestão: cada uma reorganizada (colunas, blocos, tabelas, ações).
5. Pedido e Caixa, sem toques a mais no celular.
6. Site público, entrada e avisos.

As cores mudam em todas as telas já na etapa 1. **Publicar depois das etapas 1 a 3 juntas**, para o site não ficar pela metade.

## Fora
Preços (R2), cliente, estoque mínimo, busca geral, seletor de loja, ilustrações.

## Não muda
Regras de negócio, etiqueta impressa (30 mm), planilhas e a leitura pela câmera. Preferir consultas com o que o banco já oferece; se alguma exigir migração, avisar o dono antes.

## Depois de aprovado
Atualizar a paleta e as fontes em `CLAUDE.md`.

# Estoque fracionado: busca de produto (design curto)

## Intenção
O gestor com 100 produtos ou mais não consegue achar um produto na página `/estoque`, que hoje lista todos, cada um com formulário e tabela de grupos. Ele quer digitar parte do nome e chegar ao produto em segundos.

## Objetivos
- Campo de busca com lista suspensa pesquisável (combobox) no topo de `/estoque`.
- Página abre **vazia**, só com a busca e uma frase de orientação abaixo do campo.
- Só o produto escolhido mostra saldo, formulário de entrada e tabela de grupos.
- Os grupos (parte pesada) são lidos só do produto escolhido.
- Índice novo em `products` (migração 0029).

## Não objetivos
- Nenhuma view ou materialized view por loja (sem RLS, uma por loja explode a manutenção; decisão de 20/12/2026).
- Nenhuma mudança nas regras de permissão, no banco de entrada/baixa, nas etiquetas ou na impressão.
- Nenhum preço em tela (R2).

## Abordagem escolhida (Opção 2 de 3)
Opções consideradas: (1) filtrar a lista inteira, (2) lista suspensa pesquisável mostrando só o produto escolhido, (3) cartões compactos com formulário sob demanda. Escolhida a 2: tela limpa, escala para milhares de produtos, é o que o dono pediu.

## Comportamento
- A página carrega `id`, `name`, `sale_unit` de todos os produtos ativos (leve) e passa ao componente cliente `BuscaProduto`.
- Filtro no navegador, sem ir ao banco: ignora acento e maiúscula, acha o texto em qualquer parte do nome; nomes que **começam** com o texto vêm primeiro; mostra até 8 resultados e, se houver mais, a linha "Há mais produtos. Digite mais letras para refinar."; sem resultado: "Nenhum produto encontrado."
- Teclado: setas, Enter escolhe, Esc fecha; marcação ARIA de combobox.
- Escolher um produto coloca `?produto=<id>` no endereço (a página lê e carrega só os grupos dele). Após incluir/baixar, a página continua no mesmo produto.
- Há um botão "Trocar produto" que limpa a escolha.
- Frase de orientação (melhor alternativa, escolha minha): sem produto escolhido, "Digite no campo o nome do produto que você quer pesquisar e escolha-o na lista."; com produto escolhido, "Para trocar de produto, use o botão Trocar produto."
- Produto único: já vem escolhido. Produto inexistente ou de outra loja em `?produto=`: mostra "Produto não encontrado" (o banco só entrega produtos da própria loja).

## Restrições
- Cada página confere permissão no banco; nada muda nisso.
- Tema claro, paleta e componentes de `src/components/ui/`. Texto sobre laranja é chumbo-escuro.
- Testes de componente com `createElement` + `renderToStaticMarkup`; função de filtro pura testada à parte.

## Migração 0029
`create index products_store_active_name_idx on public.products (store_id, active, name);` Teste pgTAP confere que o índice existe. O dono aplica na nuvem depois (`db push --remote`).

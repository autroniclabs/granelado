# Redesenho visual do Granelado (identidade industrial, em etapas)

Data: 2026-12-10. Estado: **aprovado pelo dono em 2026-12-10**. Não muda nenhuma regra de negócio (R1 a R24), banco de dados ou teste de banco: é só aparência e organização das telas.

## 1. Intenção e por quê
Hoje o sistema não tem visual: é HTML puro (o `globals.css` tem 49 linhas, 42 dos 53 arquivos de tela usam `style={{…}}` solto para largura e margem; só o site público tem um CSS próprio, em verde). O dono quer um frontend **profissional e bonito**, com dois usos distintos:

- **Vendedor e caixa** (dia a dia): visual agradável, mas **o mais prático possível**, pensado para a agilidade.
- **Gestor e supervisor**: visual **mais elaborado**, seguindo o padrão do site.

Dispositivos confirmados pelo dono: **vendedor no celular** (de pé, lê a etiqueta com a câmera, usa com uma mão); **caixa no computador** (balcão, libera pedidos com o cliente na frente); **gestor e supervisor no computador**.

## 2. A referência do dono (o que entra e o que não entra)
O dono enviou um protótipo de outra loja (arquivo `base_granel_material_b_sico_e_fracionados.html`, fora do repositório). **Entra apenas:**
- o **nome Granelado** (no lugar de "BASE & GRANEL") e a **logomarca** (três quadrados arredondados, branco, laranja e amarelo, sobre fundo chumbo, em caixa de cantos arredondados);
- a **paleta** e as **fontes** (decisão do dono, "opção A") e o **jeito de organizar** (UI/UX): cabeçalho fixo, cartões arredondados, botões laranja de peso, faixa de destaque, grade sutil de fundo.

**Fica de fora, sem exceção:** qualquer texto, título, imagem, ícone de produto, preço, carrinho, calculadora, drive-thru, WhatsApp, endereço, CNPJ, formas de pagamento e rodapé do protótipo. O Granelado não trabalha com preços (R2).

### Identidade (valores tirados da referência)
| Papel | Valor |
|---|---|
| Chumbo (principal escuro) | `#2D3134`; escuro `#1F2225`; claro `#3E4347` |
| Concreto (fundo claro) | `#F4F5F7` |
| Laranja (ação principal) | `#F37021`; hover `#D95E14`; suave `#FFF3EB`; **texto sobre o laranja é chumbo escuro `#1F2225` (5,4:1), nunca branco (2,9:1, não passa)**; texto de link sobre fundo claro `#B3470B` (5,5:1) |
| Amarelo (destaque, aviso) | `#FFB800`; hover `#E5A600`; suave `#FFF8E1` |
| Fonte de títulos | Barlow (600 a 900) |
| Fonte de textos | Inter (400 a 700) |
| Logo | nome **Granelado** em Barlow 900, ao lado de caixa chumbo `#2D3134` 44 px, cantos 8 px, com o SVG de 3 quadrados: branco `#FFFFFF` embaixo à esquerda, laranja `#F37021` embaixo à direita, amarelo `#FFB800` em cima ao centro |

Decisões do projetista (o dono pode corrigir): o nome na logo é **Granelado**, em Barlow 900, **sem frase embaixo** (decisão do dono); **só tema claro** (some o modo escuro automático de hoje); o verde atual do site público (`#1f6f43`) sai.

## 3. Metas, não metas e anti-metas
- **Metas:** um sistema visual único (cores, fontes, botões, campos, tabelas, cartões, avisos, a logo e o menu) aplicado em todas as telas; telas de vendedor e caixa rápidas e legíveis; telas de gestão ricas; o menu mostra a cada pessoa só o que ela pode usar.
- **Não metas:** mudar qualquer regra, texto de negócio, fluxo ou função do banco; novas funcionalidades; ilustrações ou fotos de produto; modo escuro; animações pesadas.
- **Anti-metas (seria falha mesmo que pareça bonito):** a tela do vendedor ficar mais lenta ou com mais toques que hoje; algum texto ou dado sumir; a impressão de etiquetas ou o CSV quebrar; contraste ruim para ler no depósito com luz forte; o menu esconder uma tela e ser tomado como segurança (a segurança continua no banco).

## 4. Abordagens consideradas (como construir)
O dono delegou o "como". Decisão do projetista:

| Abordagem | Vantagem | Custo | Resultado |
|---|---|---|---|
| **Tailwind CSS v4** + tokens da marca (escolhida) | A referência já é escrita em Tailwind, então a tradução é direta e rápida; as cores e fontes ficam em um só lugar | Uma dependência nova (`tailwindcss` e `@tailwindcss/turbopack`, o jeito que a documentação do Next 16 deste projeto indica) | **Escolhida** |
| CSS escrito à mão (variáveis CSS + CSS Modules, como o site público já faz) | Sem dependência nova | Bem mais código e repetição, e leva mais tempo | Descartada |
| Biblioteca pronta de componentes | Muita coisa pronta | Visual genérico, que briga com a identidade industrial e com o desenho "dois modos" | Descartada |

## 5. Como fica (decisões)
- **Tokens e componentes:** as cores e fontes ficam em um único arquivo de tema (`globals.css`). Componentes compartilhados em `src/components/ui/` (botão, campo, cartão, tabela, aviso, emblema, logo), pequenos e sem regra de negócio.
- **Fontes:** Barlow e Inter por `next/font` (não pelo CDN do Google). A Geist some.
- **Dois modos de tela:**
  - **Operacional (vendedor e caixa):** fundo concreto, poucos elementos, texto grande, alvos de toque de pelo menos 48 px, ação principal laranja e sempre no mesmo lugar; no celular, a ação principal fica fixa na parte de baixo da tela. O caixa, no computador, usa uma lista larga e a ação "liberar" sempre alinhada.
  - **Gestão (gestor e supervisor):** a versão completa: cabeçalho chumbo, cartões, tabelas acabadas, painéis de resumo, a faixa diagonal amarela e preta como detalhe.
- **Menu por perfil:** cada pessoa vê só os links das telas que pode usar (com base nas mesmas permissões do banco; o link escondido **não** é segurança). Preferir uma única consulta de permissões, e não uma por link, para não deixar a tela mais lenta. No celular o menu do vendedor é compacto.
- **Telas de aviso** (acesso negado, bloqueado, fora do horário, aparelho pendente) seguem o mesmo visual, com linguagem simples.

## 6. Etapas (cada uma vai para uma pré-visualização da Vercel e só entra em produção depois de aprovada pelo dono)
Ramo de trabalho: `feat/visual`, a partir de `feat/controle-de-acesso`.

1. **Base visual + login.** Instalar o Tailwind; tema, fontes, logo, componentes de interface; menu por perfil; tela de login. *Pronto quando:* o login e o menu estão no novo visual e o resto do sistema continua funcionando (mesmo que ainda simples).
2. **Pedido e Caixa.** Tela do vendedor no celular (leitura de etiqueta, código, busca, itens, confirmação) e tela do caixa no computador. *Pronto quando:* o fluxo vendedor → caixa funciona igual a hoje, com o mesmo número de toques ou menos, conferido em tela de celular real.
3. **Gestão.** Estoque, produtos, etiquetas, relatórios, fim de expediente, auditoria, usuários, aparelhos, configurações, expediente e painel do dono.
4. **Site público.** Início, cadastro, primeiro acesso, convite, termos e privacidade, e as telas de aviso.

**Situação (11/12/2026):** etapas 1 a 4 entregues no ramo `feat/visual` e aprovadas pelo dono na pré-visualização da Vercel, com ajustes finos a combinar depois. Gestor e supervisor entram em `/gestao`; o dono em `/dono`. Pendentes: conferir a impressão de etiquetas (caso à parte, a tratar depois), redesenho mais fundo das telas de gestão e o aviso de desenvolvimento sobre `Date.now()` no layout.

## 7. Restrições
- **Next.js 16.5:** ler `node_modules/next/dist/docs/` antes de codar (o `AGENTS.md` do projeto exige). A instalação do Tailwind v4 segue `app/getting-started/css.md` (loader no `next.config`, `@import "tailwindcss"` no CSS global).
- **Impressão:** a página de etiquetas (`/etiquetas/[groupId]`) e o CSV de movimentações **não podem mudar** no resultado impresso ou baixado; conferir antes e depois (o reset do Tailwind mexe em margens e tamanhos).
- **Câmera de QR:** `QrScanner` continua funcionando no celular; o visual não pode esconder ou encolher a área de leitura.
- **Sem regressão de comportamento:** nenhum teste de Vitest ou de banco muda de resultado; `npm run build`, `tsc` e `eslint` limpos em cada etapa.
- **Acessibilidade mínima:** contraste de texto de pelo menos 4,5:1 (cuidado com amarelo sobre branco: usar amarelo só sobre chumbo ou como preenchimento com texto escuro); foco de teclado visível; botões com rótulo, nunca só ícone.
- **Mensagens e textos de negócio** (`mensagens.ts`, regras, termos) não são reescritos. O texto de marketing do site público pode ser reorganizado na etapa 4 sem mudar o conteúdo, a menos que o dono peça.

## 8. Fica a critério do construtor
Escala de espaçamento e tamanhos, desenho exato de cada componente, ícones simples (SVG próprio, sem biblioteca, se precisar de algum), desenho da tabela e dos cartões de cada tela de gestão, forma de implementar o menu por perfil (desde que seja uma consulta só).

## 9. Pontos em aberto (não bloqueiam)
- Favicon e imagem de compartilhamento com a logo (pode ser feito na etapa 4).
- Se o dono quiser o modo escuro no futuro, será uma etapa à parte.

# Visual verde — plano (etapas 1 a 3)

**Desenho:** `docs/superpowers/specs/2026-12-29-visual-verde-design.md`. Execução direta na sessão, no ramo `feat/visual-verde`. As etapas 4 a 6 ganham plano próprio.

## Restrições
- Verde `#0F6B55` com texto branco; menu `#0C3B31`; claro `#E3F5EE`; fundo `#F7F9F9`; texto `#17332C`; DM Sans.
- Não mudam: regras, etiqueta impressa (`print.css`), planilhas, câmera. Sem preços. Sem biblioteca nova.

## Etapa 1: base
- [x] Testes primeiro: `classes.test.ts` (marca com texto branco), `Logo.test.ts` (cubo), `menu.test.ts` (grupo e ícone por item).
- [x] Nomes das cores: laranja→marca, chumbo→tinta, concreto→fundo, amarelo→realce/aviso, em `globals.css` e telas.
- [x] DM Sans, logo nova, `src/app/icon.svg` no lugar de `favicon.ico`.
- [x] `menuFor` devolve `{href, rotulo, grupo, icone}`; `Icone`; menu lateral (recolhido abaixo de 1024 px).
- [x] Formulários: rótulo em cima do campo (`label:has(campo)`), largura até 24rem.

## Etapa 2: início da gestão
- [ ] Atalhos, "Precisa de você" e "Hoje na loja", filtrados pela loja atual, por permissão e pelo dia no fuso da loja.

## Etapa 3: Estoque
- [ ] Componente `Trena({saldo, inicial, unidade})` com teste (saldo 0, igual ao inicial, maior que o inicial, inicial 0).

## Conferir (o que mais pode quebrar)
Impressão de etiquetas; câmera com o menu novo; texto branco em todo botão verde; "?" de ajuda ao lado do rótulo; vendedor no celular sem toque a mais.

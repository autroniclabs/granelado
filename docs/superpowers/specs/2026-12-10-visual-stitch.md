# Granelado — descrição do visual para o Google Stitch

Arquivo para colar no Stitch (ou usar como base de um `DESIGN.md`). Complementa o design `2026-12-10-visual-design.md`. Os prompts estão em inglês (o Stitch responde melhor), mas **todo texto que aparece na tela está em português do Brasil, entre aspas, e deve ser mantido exatamente**.

## 1. Contexto do produto (cole primeiro)

Granelado is a Brazilian SaaS to control inventory of products sold in pieces (PVC pipes, cables, chains, loose screws, paint) in hardware and building-material stores. Each pipe, box or sack gets a label with a QR code and a number; the seller scans it on a phone, enters the quantity, and the cashier confirms the order on a computer, which decrements the balance. There are four roles: manager (gestor), supervisor, seller (vendedor) and cashier (caixa).

Hard rules for every screen:
- Language: Brazilian Portuguese (pt-BR). Keep the quoted UI copy exactly.
- The product never shows prices, money, payment methods, carts, delivery or marketing banners. It only handles quantities and balances.
- Light theme only. No dark mode. No stock photos, no illustrations of products, no emoji.
- Two modes: **operational** (seller on a phone, cashier on a desktop): minimal, big, fast; **management** (manager and supervisor on a desktop): richer, with panels, cards and tables.

## 2. Design system (identidade industrial)

**Colors**
| Token | Hex | Use |
|---|---|---|
| chumbo (charcoal) | `#2D3134` | main dark, active menu item, logo box |
| chumbo escuro | `#1F2225` | headings, dark bands, text on orange/yellow |
| chumbo claro | `#3E4347` | hover on dark |
| concreto (concrete) | `#F4F5F7` | page background |
| laranja (orange) | `#F37021` | primary action button (text on it is `#1F2225`, never white: white fails contrast at 2.9:1) |
| laranja hover | `#D95E14` | hover of primary |
| laranja suave | `#FFF3EB` | soft highlight |
| laranja texto | `#B3470B` | text links on light backgrounds (5.5:1) |
| amarelo (yellow) | `#FFB800` | accents, warnings, hazard stripe; only on dark or as fill with dark text |
| amarelo suave | `#FFF8E1` | warning banners and "waiting" badges |
| borda | `#E1E3E6` | card and table borders |
| texto secundário | `#4A4F54` | secondary text (never lighter) |
| sucesso | `#E8F5EC` fill, `#14532D` text | "Liberado" badge |

**Typography:** headings and numbers in **Barlow** (700, 800, 900), body in **Inter** (400 to 700). Page title 40 to 44 px Barlow 900; section title 22 to 24 px Barlow 800; body 16 px; table header 13 px uppercase with letter spacing.

**Shape and depth:** cards `16px` radius, buttons and fields `10 to 14px` radius, badges fully rounded, 1 px `#E1E3E6` borders, soft shadow only on floating cards. Fields 48 to 52 px high. Mobile touch targets at least 48 px.

**Signature details:** dark band with a very subtle 32 px grid of 4% white lines; an 8 px diagonal yellow/charcoal "hazard stripe" under dark bands; orange primary buttons with bold Barlow text.

**Logo (keep exactly):** a charcoal `#2D3134` rounded square (8 px radius, 44 px) containing three rounded squares (2 px radius): white bottom-left, orange `#F37021` bottom-right, yellow `#FFB800` top-center; next to it the word **"Granelado"** in Barlow 900. No tagline.

**Components:** primary button (orange, charcoal text), dark button (charcoal, white text), outline button (white, grey border), danger button (dark red), text field with label above, card, status badge (waiting = yellow soft, released = green soft, canceled = grey), alert banner (warning, error, info, success), data table with sticky light-grey header and 14 px cell padding, stat card with a 4 px colored top border.

## 3. Prompts por tela (um por vez no Stitch)

### 3.1 Login (all roles, desktop and mobile)
> Design a login screen for "Granelado". Top: a charcoal `#1F2225` band with a subtle 32 px grid texture, centered logo (rounded charcoal square with three small squares white/orange/yellow + the word "Granelado" in white Barlow 900), and an 8 px diagonal yellow/charcoal hazard stripe below it. A white card overlaps the band, centered, max width 448 px, 16 px radius, soft shadow, containing: title "Entrar" (Barlow 900, 32 px), field "E-mail" (placeholder "voce@loja.com.br"), field "Senha" (focused, 2 px orange border), a full-width orange `#F37021` button "Entrar" with charcoal `#1F2225` bold Barlow text, and two links in `#B3470B`: "Primeiro acesso ou esqueci a senha" and "Ainda não tem loja? Cadastre-se". Page background `#F4F5F7`. Light theme only.

### 3.2 Pedido do vendedor (mobile, 390 × 844)
> Mobile screen for the seller, "Novo pedido". Top app bar (white): small logo with "Granelado", active tab pill "Pedido" (charcoal, white text), small outline button "Sair". Title "Novo pedido" (Barlow 900, 32 px). A huge primary orange button, 64 px high, with a QR-scan icon and the text "Ler etiqueta com a câmera". Below: label "Ou digite o código da etiqueta", a large numeric field with a charcoal button "Usar código". A text link "Etiqueta ilegível? Busque o produto por nome ou código da loja". A white card "Itens do pedido" with a yellow-soft badge "2 itens", and two rows: "Tubo PVC 50 mm" with caption "Grupo 412 · saldo 3,5 m" and a stepper (− button, "1,5", + button, 44 px buttons), and "Cabo flexível 2,5 mm" with caption "Grupo 377 · saldo 42 m" and stepper with "10". A fixed bottom bar with an outline button "Descartar" and a wide orange button "Confirmar pedido". No prices anywhere.

### 3.3 Caixa (desktop, 1280 wide)
> Desktop screen for the cashier, "Caixa". White top bar with logo, a single menu pill "Caixa" (active) and "0004 - Marta (caixa)" plus "Sair". Page title "Caixa" with two small stat cards: "Aguardando 3" and "Liberados hoje 12". A white card "Pedidos de hoje" with a wide table, columns: "Nº" (big Barlow number), "Produto", "Quantidade", "Vendedor", "Observação", "Situação", and an actions column. Rows: 41 Tubo PVC 50 mm 1,5 m 0003 - Rafael "Cliente aguarda" badge "Aguardando pagamento" with buttons "Cancelar" (outline) and "Finalizar" (orange, always the rightmost, same place on every row); 42 Cabo flexível 2,5 mm 10 m 0003 - Rafael badge "Aguardando pagamento"; 40 Corrente galvanizada 4 mm 2 m 0005 - Joana badge "Liberado" (green); 39 Corda trançada 8 mm 5 m 0005 - Joana "Duplicado" badge "Cancelado" (grey). The first waiting row has a very light orange highlight. Large rows (about 64 px) for speed.

### 3.4 Estoque do gestor e do supervisor (desktop, 1280 wide)
> Desktop management screen, "Estoque fracionado". White top bar with logo and the full menu: "Pedido, Caixa, Estoque (active), Produtos, Relatórios, Auditoria, Usuários, Aparelhos, Configurações", user "0001 - Carlos (gestor)" and "Sair". Under it a yellow-soft banner: "1 aparelho espera a sua aprovação. 1 aviso novo de acesso." with link "Ver aparelhos". Then a charcoal `#1F2225` hero band with the 32 px grid texture, small yellow uppercase label "Gestão" and the title "Estoque fracionado" in white Barlow 900 (44 px), ending in an 8 px hazard stripe. Four stat cards with a colored 4 px top border: "Produtos ativos 24", "Pedidos aguardando 3", "Aparelhos pendentes 1", "Grupos com saldo baixo 2". A white card for the product "Tubo PVC 50 mm" (caption "Código da loja 1001 · metro · saldo total 18 m") with buttons "Imprimir etiquetas" (outline) and "Incluir estoque" (orange); below it a table with columns "Etiqueta, Saldo, Inicial, Entrada" and row actions "Baixa" and "Excluir grupo" (outline small buttons). Rows: 412 / 3,5 m / 6 m / 10/12/2026 09:12; 398 / 6,0 m / 6 m / 08/12/2026 14:40; 377 / 8,5 m / 12 m / 05/12/2026 10:05.

### 3.5 Telas de aviso (opcional, mesmo visual)
> Full-page notice with the logo on top, a white card with a large title and one short paragraph, and one outline button "Sair". Variants (titles): "Fora do seu horário", "Acesso pausado", "Este aparelho aguarda aprovação", "A sua sessão foi encerrada". The "aparelho pendente" variant also shows a link "confirmar por código". Warm, calm tone, no alarming red.

## 4. Anti-padrões (diga ao Stitch para evitar)
- Prices, currency symbols, shopping carts, delivery, WhatsApp buttons, payment badges, store hours or address footers.
- Dark mode, gradients washes, glassmorphism, emoji, stock photography, illustrated product icons.
- White text on the orange button; yellow text on white; grey text lighter than `#4A4F54`.
- Tiny touch targets on the mobile seller screen.

## 5. Tokens em JSON (para importar ou conferir)

```json
{
  "name": "Granelado",
  "mode": "light",
  "colors": {
    "chumbo": "#2D3134",
    "chumboEscuro": "#1F2225",
    "chumboClaro": "#3E4347",
    "concreto": "#F4F5F7",
    "laranja": "#F37021",
    "laranjaHover": "#D95E14",
    "laranjaSuave": "#FFF3EB",
    "laranjaTexto": "#B3470B",
    "amarelo": "#FFB800",
    "amareloHover": "#E5A600",
    "amareloSuave": "#FFF8E1",
    "borda": "#E1E3E6",
    "textoSecundario": "#4A4F54",
    "sucessoFundo": "#E8F5EC",
    "sucessoTexto": "#14532D"
  },
  "typography": {
    "display": { "family": "Barlow", "weights": [600, 700, 800, 900] },
    "body": { "family": "Inter", "weights": [400, 500, 600, 700] }
  },
  "radius": { "card": 16, "field": 12, "button": 10, "badge": 999 },
  "sizes": { "fieldHeight": 48, "touchTarget": 48, "logoBox": 44 },
  "buttons": {
    "primary": { "bg": "#F37021", "text": "#1F2225", "font": "Barlow 800" },
    "dark": { "bg": "#2D3134", "text": "#FFFFFF" },
    "outline": { "bg": "#FFFFFF", "border": "#AEB3B8", "text": "#2D3134" },
    "danger": { "bg": "#B91C1C", "text": "#FFFFFF" }
  },
  "signature": {
    "gridBand": { "bg": "#1F2225", "line": "rgba(255,255,255,0.04)", "size": 32 },
    "hazardStripe": { "colors": ["#FFB800", "#1F2225"], "angle": -45, "step": 10, "height": 8 }
  },
  "roles": {
    "operational": ["vendedor (celular)", "caixa (computador)"],
    "management": ["gestor (computador)", "supervisor (computador)"]
  }
}
```

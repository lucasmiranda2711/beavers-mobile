# Beaver Sheet - Guia de Estilo

Linguagem visual unificada para as fichas do Beaver's Mobile (e qualquer UI do módulo: barra de acesso, picker de personagem, quick actions). Objetivo: **coerente com o Foundry, mas própria** - reconhecível como "nosso" sem parecer um tema genérico.

Aplica-se a **mobile e desktop**, a **botões de acesso** e a **fichas**. Toda regra de estilo nova deve derivar destes tokens; não inventar hex, raio ou tamanho fora daqui.

## 1. Princípios

1. **Carvão e ouro.** Fundo escuro de pergaminho (quase preto quente) + acento dourado tirado do ouro do dnd5e. É a assinatura: o Foundry é azulado/teal; nós somos quentes.
2. **Superfícies translúcidas sobre o canvas.** Botões, barras e modais flutuam com `rgba` escuro + `backdrop-filter`. Janelas de ficha são opacas.
3. **Alvo de toque antes de estética.** 44px mínimo em qualquer coisa tocável; o desktop herda o mesmo alvo, nunca fica menor.
4. **Densidade por contexto.** Celular = uma coluna, alvos grandes, tipografia generosa. Tablet/desktop = mais colunas, escala compacta (tokens `--bs-*` redefinidos).
5. **Estado visível.** Todo controle tem `hover` (desktop), `active` (toque) e `aria-pressed` (ligado). HP tem cor por estado. Nada depende de cor sozinha.
6. **Movimento é opcional.** Toda animação some sob `prefers-reduced-motion`.

## 2. Tokens

Definir em um único bloco e nunca repetir hex. Nomes prefixados `--bs-` (Beaver Sheet).

### Cor

| Token | Valor | Uso |
|---|---|---|
| `--bs-ground` | `#1b1812` | fundo de ficha, painel, modal |
| `--bs-ground-translucent` | `rgba(27, 24, 18, 0.94)` | barra de abas, chrome flutuante |
| `--bs-surface` | `rgba(255, 255, 255, 0.05)` | cartão, item, linha de lista |
| `--bs-surface-hover` | `rgba(216, 167, 61, 0.15)` | hover/pressed em superfície |
| `--bs-accent` | `#d8a73d` | ouro: borda de destaque, ativo, acentos |
| `--bs-accent-soft` | `rgba(216, 167, 61, 0.14)` | fundo de item ativo, pílula |
| `--bs-accent-border` | `rgba(216, 167, 61, 0.55)` | borda de botão de acesso |
| `--bs-text` | `#f3e6c7` | texto principal |
| `--bs-text-muted` | `#c9b896` | texto secundário, placeholder, meta |
| `--bs-hp-healthy` | `#7cc47c` | HP saudável |
| `--bs-hp-wounded` | `#e0b34d` | HP ferido |
| `--bs-hp-critical` | `#e06060` | HP crítico |
| `--bs-backdrop` | `rgba(10, 8, 6, 0.82)` | fundo de modal sobre o canvas |

### Forma e profundidade

| Token | Valor | Uso |
|---|---|---|
| `--bs-radius-sm` | `8px` | botões, campos, abas |
| `--bs-radius-md` | `10px` | cartões, linhas de lista, quick strip |
| `--bs-radius-lg` | `14px` | painel/modal |
| `--bs-radius-pill` | `999px` | badges, pílulas |
| `--bs-shadow-sm` | `0 2px 10px rgba(0, 0, 0, 0.45)` | chrome flutuante |
| `--bs-shadow-lg` | `0 12px 40px rgba(0, 0, 0, 0.6)` | modal/picker |

### Alvo, espaçamento, tipografia

| Token | Valor | Uso |
|---|---|---|
| `--bs-target` | `44px` | mínimo de toque (botão, aba, linha) |
| `--bs-target-lg` | `56px` | linha de lista tocável (picker) |
| `--bs-gap` | `8px` | espaçamento entre controles |
| `--bs-pad` | `12px` | padding interno de cartão/barra |
| `--bs-radius-focus` | `2px` | underline/indicador de ativo |

Tipografia: herdar `font-family: inherit` (Foundry define a fonte do mundo). Escala via `--font-size-*` do Foundry. `letter-spacing: 0.5px` em controles de UI; `1px` em títulos de seção e nome do documento.

## 3. Botões

Quatro variantes. Todas `min-height: 44px`, `border-radius: 8px`, `touch-action: manipulation`, `cursor: pointer`.

| Variante | Borda | Fundo | Texto | Quando |
|---|---|---|---|---|
| **Contornado** (padrão) | `1px solid var(--bs-accent-border)` | `rgba(255,255,255,0.06)` | `--bs-text` | ação normal (quick actions, picker item) |
| **Sólido** | `1px solid var(--bs-accent)` | `var(--bs-accent)` | `--bs-ground` | ativo/ligado (`aria-pressed=true`), CTA |
| **Fantasma** | `1px solid rgba(216,167,61,0.4)` | `transparent` | `--bs-accent` | secundário, limpar, cancelar |
| **Ícone** | como contornado, quadrado 44x44 | `rgba(27,24,18,0.88)` | `--bs-text` | fechar, voltar ao topo, handle |

Estados:
- `:hover` (desktop, `@media (hover: hover)`): fundo `--bs-surface-hover`, borda `--bs-accent`.
- `:active`: `transform: scale(0.95)`; em lista, `scale(0.98)` + fundo `--bs-accent-soft`.
- `[aria-pressed="true"]`: variante Sólido.
- `:focus-visible`: `outline: 2px solid var(--bs-accent); outline-offset: 2px`.
- `:disabled`: `opacity: 0.5; cursor: default`.

Regras:
- Botão com ícone: gap de 6px entre ícone e rótulo; só rótulo quando o rótulo é essencial.
- Botão de acesso flutuante: `backdrop-filter: blur(6px)` + `--bs-shadow-sm`.
- Nunca usar `!important` fora de override de CSS de sistema/módulo.

## 4. Barras de acesso

### Barra flutuante (`.beavers-mobile-bar`)
- Canto superior direito, `z-index: 9999`, flex wrap, gap 8px, `justify-content: flex-end`.
- Botões: variante Contornado, 44px, `aria-pressed` para Sheet/Focus.
- Colapsa para um handle de 44px quando a ficha está aberta (nunca cobre a ficha).
- Escondida em `min-width: 601px` (desktop tem a UI do Foundry).

### Quick actions (`.beavers-mobile-quick`)
- Uma linha no topo da coluna, em toda aba: HP `-/+`, iniciativa, death save.
- Container: borda `--bs-accent-border` suave (`rgba(216,167,61,0.35)`), raio 10px, fundo `rgba(27,24,18,0.55)`.
- Botões 44x44, gap 6px, grupos separados por gap 8px.
- HP com cor por estado (`data-beavers-hp`), flash dourado ao mudar (ver §7).

### Voltar ao topo (`.beavers-mobile-scroll-top`)
- Ícone circular 44x44, acima da barra de abas, à esquerda do `+` de inventário.
- Variante Sólido translúcido (`rgba(27,24,18,0.88)`), borda accent, sombra sm.
- Aparece após 200px de scroll.

## 5. Fichas

### Janela
- Mobile (<=600px): fixed `inset: 0`, `100dvh`, sem raio, sem `.window-controls`.
- Desktop: janela Foundry normal; a barra de abas continua no rodapé, mas a janela tem cantos.

### Header
- Nome do documento: `--font-size-28`, `letter-spacing: 1px`, quebra em qualquer lugar.
- Grid `1fr / 150px`; badge de nível 56px; botões de rest à esquerda do badge.
- Padding superior reserva a barra flutuante: `calc(46px + env(safe-area-inset-top, 0px))` no mobile.

### Corpo
- Uma coluna (`flex column`, gap 16px, padding 8px). Ordem: character card, ability scores, favorites, tab body.
- `overscroll-behavior: contain`, `-webkit-overflow-scrolling: touch`, scrollbar oculto.
- Character card: retrato à esquerda, stats à direita (`1fr / 230px`); death tray é linha normal do card, não overlay.

### Abas
- Barra horizontal no rodapé, `position: sticky; bottom: 0`, fundo translúcido + blur.
- Cada aba `min-width: 44px`, `scroll-snap-align: center`; desliza lateralmente quando não cabem.
- Aba ativa: pílula `--bs-accent-soft`, texto `--bs-accent`, underline 3px de 30% de largura.
- Ícones das abas com `pointer-events: none` (não roubam o toque).

### Modal/picker
- Painel `min(460px, 100%)`, raio 14px, borda accent, `--bs-shadow-lg`, fundo `rgba(27,24,18,0.96)`.
- Lista: linhas 56px, ícone 44px raio 8px, gap 8px; item ativo/pressed com `--bs-accent-soft`.
- Busca e "limpar" com alvo 44px; modal respeita safe-area top/bottom.

## 6. Mobile vs desktop

| Aspecto | Mobile (<=600px) | Desktop (>600px) |
|---|---|---|
| Janela | tela cheia, sem controles | janela Foundry |
| Barra flutuante | visível, colapsa | oculta |
| Abas | sticky no rodapé, 44px | sticky, escala compacta |
| Colunas | uma | 2-3 quando couber |
| Texto | `--bs-target` 44, fonte base | `--bs-target` 36, escala menor |
| Hover | nulo (toque) | `@media (hover: hover)` |

Breakpoint único: **600px** (`PHONE_MAX_WIDTH`). Não criar outros breakpoints de largura sem motivo; usar `@media (min-width: 768px) and (min-height: 600px)` para escala compacta de tablet/desktop.

## 7. Estados, feedback e movimento

- HP: `data-beavers-hp="healthy|wounded|critical"` colore a leitura e o campo; flash dourado (`beavers-hp-flash`, 0.6s) ao mudar.
- Estados sempre combinam cor + (ícone ou rótulo quando crítico), nunca só cor.
- `prefers-reduced-motion`: reduzir `animation-duration`/`transition-duration` a 0.01ms e `scroll-behavior: auto` para tudo que o módulo adiciona; scrolls programáticos viram instantâneos.
- Nada de animação que dependa de hover para funcionar.

## 8. Acessibilidade

- Contraste (WCAG AA, verificado sobre `--bs-ground`): texto principal 14.3:1, muted 9.1:1, accent 8.0:1, HP healthy 8.5:1 / wounded 9.0:1 / critical 5.1:1. Todos >= 4.5:1.
- Alvo mínimo 44px; espaçamento >= 8px entre controles.
- Todo botão/controle tem `aria-label` (i18n) e `aria-pressed` quando é toggle.
- Picker é `role="dialog" aria-modal="true"`, fecha com `Escape` e toque fora; foco preso no painel.
- Texto escalável: suporte a 200% via `zoom` no conteúdo (`beavers-mobile-text-*`).
- `:focus-visible` com outline accent; não remover outline sem substituto.
- Nunca comunicar estado só por cor.

## 9. Implementação (CSS)

- Todo arquivo CSS começa com os tokens `--bs-*` (um bloco `:root` ou `.dnd5e2.sheet...`).
- Seletores de ficha: `.dnd5e2.sheet.actor.character.beavers-mobile` + classe específica, para vencer o CSS do dnd5e independentemente da ordem de load.
- `!important` só para posição/tamanho de janela (Foundry usa inline styles) e overrides de sistema/módulo.
- Overrides que precisam vencer `!important` de sistema: carregar arquivo de prioridade em camada `layouts` no `module.json.styles[].layer`.
- `backdrop-filter` só em chrome flutuante (barra, modal, botões de acesso), sempre com `-webkit-` prefix; não em toda a ficha.
- Safe-area em qualquer chrome fixo: `env(safe-area-inset-*, 0px)`.
- Nomes de classe: `beavers-mobile-*` para módulo, `beavers-*` para elementos injetados.

## 10. Fontes pesquisadas

- Apple Human Interface Guidelines - Accessibility: alvos 44pt iOS / 28pt mínimo, contraste WCAG AA, `prefers-reduced-motion`, alternativas a gestos, texto escalável.
- WCAG 2.1 contraste AA: 4.5:1 texto normal, 3:1 texto grande/negrito.
- Padrões de mobile Foundry (Swipe VTT 2.14.2, extraído do release `module.zip`): gating por viewport (não por device), `100dvh` + `-webkit-fill-available`, safe-area, camada `layouts` para `!important`, tokens `:where()` de especificidade zero, 44px de chrome flutuante, backdrop-filter só em chrome.
- Convenções Foundry: janelas arredondadas, `--font-size-*`, `--color-*`, tema do mundo, `ApplicationV2`.

> Nota: Material Design 3 e Fluent não puderam ser extraídos (sites exigem JS); as regras de toque/contraste/motion acima vêm de Apple HIG e WCAG, que são verificáveis.

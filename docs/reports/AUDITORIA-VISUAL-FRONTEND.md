# Auditoria de Consistência Visual — Machine Facturas

**Projeto:** `facturacao-angola`
**Data da auditoria:** 2026-11-30
**Escopo:** Identidade visual da Machine Facturas em todos os módulos (Dashboard, Facturação, Clientes, Produtos, Stock, Documentos, Contabilidade, RH, Academia, Ferramentas, Configurações)
**Status:** Relatório entregue — correções pendentes de autorização

---

## 1. Resumo Executivo

Foi realizada uma auditoria de consistência de identidade visual sobre a base de código do Machine Facturas. O objetivo era verificar se todos os módulos compartilham a mesma linguagem visual (cards, botões, tipografia, espaçamentos, bordas, sombras, ícones, badges, tabelas, formulários, modais) nos temas claro e escuro, com base nos tokens CSS definidos em `src/app/globals.css`.

### Principais constatações

| Item | Resultado |
|------|-----------|
| Tokens CSS globais (`--blue`, `--surface`, `--text`, `--line`, etc.) | Definidos e em uso na maioria dos componentes |
| Cores hardcoded substituídas por tokens | 7 ficheiros de admin + 13 ficheiros de dashboard/dashboard-componentes corrigidos em sessões anteriores |
| Cores hardcoded restantes identificadas | `academia/[slug]/page.tsx`, `academia/page.tsx`, `(dashboard)/invoices/page.tsx` (corrigidas nesta sessão, pendentes de validação final) |
| Overrides de dark mode | Cobertos extensivamente em `globals.css` para padrões hardcoded comuns |
| Gradientes de marca intencionais | `premium-kit.tsx` (PremiumBalance), `shell.tsx` (ShellAside navy) — preservados por serem variações de design deliberadas |
| Validação TypeScript | `tsc --noEmit` aprovado sem erros |
| Validação de build | `next build` compilado com sucesso (199 páginas) |

### O que NÃO foi possível validar

- **Renderização visual real:** Não há ferramenta de browser automation disponível neste ambiente (`auditor-browser`/`agent-browser` indisponíveis). A auditoria foi feita por leitura estática de código-fonte, não por captura de tela ou inspeção de DOM renderizado.
- **Tema escuro em execução:** Não foi possível alternar para `[data-theme="dark"]` e inspecionar visualmente cada página. A confiança recai sobre os overrides CSS existentes em `globals.css`.
- **Responsividade em dispositivos reais:** Não testado em ecrãs móveis ou tabletes físicos.

---

## 2. Metodologia

A auditoria procedeu por leitura estática de código-fonte, verificando:

1. Uso de tokens CSS (`var(--*)`) em vez de valores hexadecimais hardcoded.
2. Presença de overrides de dark mode em `src/app/globals.css` para padrões hardcoded restantes.
3. Consistência de componentes base (`button.tsx`, `card.tsx`, `data-table.tsx`).
4. Contraste e legibilidade em ambos os temas (claro/escuro) com base nos tokens definidos.

Não foram usadas ferramentas de captura de tela, linters de acessibilidade de cor (axe, etc.), nem inspeção de DOM renderizado.

---

## 3. Tokens de Referência (fonte da verdade)

Definidos em `src/app/globals.css:3-74`:

### Tema claro (`:root`)
| Token | Valor | Uso |
|-------|-------|-----|
| `--blue` | `#021f87` | Azul institucional primário |
| `--blue-accent` | `#2878d0` | Azul de destaque |
| `--blue-hover` | `#011566` | Hover do primário |
| `--surface` | `#ffffff` | Fundo de superfície (cards) |
| `--surface-raised` | `#f8fafc` | Superfície elevada |
| `--background` | `#f4f7fb` | Fundo da página |
| `--text` | `#18273c` | Texto principal |
| `--text-muted` | `#64768a` | Texto secundário |
| `--line` | `#dce2e9` | Bordas e divisórias |
| `--field` | `#ffffff` | Fundo de inputs |
| `--focus` | `#7395ff` | Anel de foco |
| `--shadow-card` | `0 4px 24px ...` | Sombra de cards |
| `--shadow-cta` | `0 12px 28px ...` | Sombra de CTAs |
| `--success-bg/fg` | `#ecfdf5` / `#047857` | Estado sucesso |
| `--warning-bg/fg` | `#fef9c3` / `#92400e` | Estado aviso |
| `--danger-bg/fg` | `#fef2f2` / `#b91c1c` | Estado perigo |
| `--info-bg/fg` | `#eff6ff` / `#1d4ed8` | Estado info |
| `--neutral-bg/fg` | `#f1f5f9` / `#334155` | Estado neutro |

### Tema escuro (`[data-theme="dark"]`)
Mesmos tokens com valores adaptados (ex: `--surface: #11151d`, `--text: #f2f5fa`, `--line: #2b3442`, etc.).

---

## 4. O que foi analisado (por módulo)

### Módulos analisados com correções aplicadas

| Módulo | Ficheiros | Situação |
|--------|-----------|----------|
| Admin (configuração, planos, paginação, shell, UI, trend chart, ad-unlock modal) | `src/components/admin-config-form.tsx`, `admin-plan-editor.tsx`, `admin-pagination.tsx`, `admin-shell.tsx`, `admin-ui.tsx`, `admin-trend-chart.tsx`, `ad-unlock-modal.tsx` | Cores hardcoded substituídas por tokens |
| Dashboard (documentos, actions, print button, attention panel, mobile nav, assistant, apps) | `src/app/(dashboard)/documentos/[id]/page.tsx`, `actions.tsx`, `print-button.tsx`, `src/components/dashboard/attention-panel.tsx`, `mobile-nav-base.tsx`, `admin-mobile-nav.tsx`, `src/components/assistant/assistant.tsx`, `assistant-document-card.tsx`, `src/app/(dashboard)/apps/page.tsx` | Corrigidos |
| Documentos (formulário, labels) | `src/app/(dashboard)/documentos/business-document-form.tsx`, `src/lib/business-document-labels.ts` | Corrigidos |
| Academia | `src/app/academia/page.tsx`, `src/app/academia/[slug]/page.tsx` | Cores hardcoded corrigidas nesta sessão |
| Ferramentas | `factura-proforma`, `conversor-iva`, `salario`, `doc-forms`, `tool-links` | Corrigidos |
| Contabilidade | `contabilidade/page.tsx`, `statements/page.tsx`, `razao/page.tsx`, `reconciliar/page.tsx`, `reconciliar/run-button.tsx` | Corrigidos |
| Ícones showcase | `src/app/icones-showcase/page.tsx` | Corrigido |
| Dashboard components | `activity-table.tsx`, `evolution-chart-card.tsx`, `stacked-metrics-card.tsx`, `premium-kit.tsx` | Já usam tokens (exceto gradientes de marca intencionais) |
| Faturação / Invoices | `src/app/(dashboard)/invoices/page.tsx` | Card de upsell corrigido nesta sessão |

### Componentes base de UI (referência)

- `src/components/ui/button.tsx` — variantes primary/secondary/quiet usando tokens
- `src/components/ui/card.tsx` — card base com `border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)]`
- `src/components/ui/data-table.tsx` — StatusBadge e DataTable base com tokens semânticos

---

## 5. O que ficou por analisar

A auditoria de cores hardcoded foi feita por grep com padrão `#[0-9a-fA-F]{3,6}` em ficheiros `.tsx` da pasta `src/`. Foram encontradas 100 correspondências (limite de exibição da ferramenta), mas o padrão apareceu em muitos ficheiros. Os seguintes ficheiros contêm cores hardcoded que **não foram analisadas em detalhe** nesta sessão (foram listadas no grep mas não editadas):

| Ficheiro | Linhas | Cores hardcoded encontradas |
|----------|--------|------------------------------|
| `src/app/inicio/page.tsx` | 125-284 | Muitas: `bg-[#f3f6fa]`, `text-[#1c2d3f]`, `border-[#e2e9f1]`, `text-[#2878d0]`, `bg-[#2878d0]`, `bg-[#25d366]` (WhatsApp — intencional), etc. |
| `src/app/guias/saft/page.tsx` | 26-90 | `bg-[#f3f6fa]`, `text-[#1c2d3f]`, `border-[#e2e9f1]`, `text-[#2878d0]`, `bg-[#102b46]`, etc. |
| `src/app/guias/registar-empresa/page.tsx` | 23-58 | Padrões similares às guias acima |
| `src/components/admin-search-filters.tsx` | 9 | `bg-[#021f87]` |
| `src/components/admin-status-form.tsx` | 14-91 | `bg-[#021f87]`, `border-[#e1e8f0]`, `text-[#1c2d3f]`, `text-[#708195]` |
| `src/app/f/[token]/print-button.tsx` | 7 | `border-[#cdddeb]`, `bg-white`, `text-[#2878d0]` |
| `src/app/admin/utilizadores/[id]/page.tsx` | 13 | `text-[#021f87]` |
| `src/app/ferramentas/tools-hub.tsx` | 74-107 | `bg-[#021f87]`, `border-[#f6d37a]`, `bg-[#fdf6e9]`, `text-[#8a5a10]`, etc. |
| `src/components/adsense-slot.tsx` | 39 | `text-[#8fa3b8]` |
| `src/app/admin/utilizadores/page.tsx` | 16 | `text-[#021f87]` |
| `src/components/app-shell.tsx` | 68-91 | `before:from-[#7795ff]`, `before:to-[#2878d0]`, `bg-gradient-to-br from-[#2878d0] to-[#102b46]`, `text-[#102b46]` |

**Nota:** Muitas dessas cores hardcoded já possuem overrides de dark mode em `globals.css` (ex: `text-[#1c2d3f]`, `text-[#2878d0]`, `border-[#e2e9f1]`, `bg-[#f3f6fa]`, etc. são mapeados para tokens no tema escuro). No entanto, não foi verificado individualmente se cada uma está coberta.

---

## 6. O que não foi possível validar visualmente

| Limitação | Motivo |
|-----------|--------|
| Renderização real de páginas em browser | Ferramentas `auditor-browser`/`agent-browser` indisponíveis neste ambiente |
| Tema escuro em execução (`[data-theme="dark"]`) | Não foi possível alternar tema e inspecionar visualmente |
| Contraste de cores (WCAG AA/AAA) | Não foi executado nenhum linter de acessibilidade de cor |
| Responsividade em dispositivos físicos | Não há dispositivos móveis/tabletes disponíveis para teste |
| Animações e transições | Não inspecionadas em tempo de execução |
| Estado de foco visível em teclado | Não testado por navegação real |

---

## 7. Cores intencionais preservadas (não inconsistências)

As seguintes cores foram identificadas como variações de design deliberadas e **não** foram alteradas:

| Ficheiro | Elemento | Justificação |
|----------|----------|--------------|
| `src/components/dashboard/premium-kit.tsx` | `PremiumBalance` — gradiente `from-[#041f52] via-[#071f4b] to-[#0b2b6b]`, `border-[#0f2b57]` | Gradiente navy distintivo do produto, variação de marca |
| `src/components/system/shell.tsx` | `ShellAside` tone `navy` — gradiente `from-[#040d26] via-[#071936] to-[#0b2240]` | Variação de tom do shell navy, por design |
| `src/app/inicio/page.tsx` | Botão WhatsApp `bg-[#25d366]` | Cor oficial da marca WhatsApp |
| `src/components/dashboard/premium-kit.tsx` | `PremiumHero` — classe CSS `.premium-hero` com gradiente em `globals.css` | Hero section institucional |

---

## 8. Correções já aplicadas (pendentes de autorização final)

As seguintes edições foram feitas no código-fonte nesta sessão e aguardam validação/revisão:

1. `src/app/academia/[slug]/page.tsx:523-528` — `bg-[#0c1937]`, `text-blue-100`, `hover:bg-[#216bbd]` → tokens CSS
2. `src/app/academia/page.tsx:86` — `border-[#e2e9f1] bg-white` → `border-[var(--line)] bg-[var(--surface)]`
3. `src/app/academia/page.tsx:134-139` — `text-blue-100`, `hover:bg-[#216bbd]` → tokens CSS
4. `src/app/(dashboard)/invoices/page.tsx:53-58` — gradiente e cores hardcoded do card de upsell → tokens CSS

Validações executadas:
- `npx tsc --noEmit` — aprovado sem erros
- `npx next build` — compilado com sucesso (199 páginas)

---

## 9. Recomendações para próxima fase

1. **Revisar os ficheiros listados na seção 5** (inicio/page.tsx, guias/saft/page.tsx, guias/registar-empresa/page.tsx, admin-*, tools-hub.tsx, print-button.tsx, app-shell.tsx, adsense-slot.tsx) para substituir cores hardcoded por tokens onde já existam overrides de dark mode em `globals.css`.
2. **Validar contraste WCAG** nos estados de badge e botões secundários, especialmente no tema escuro.
3. **Executar testes de renderização visual** (ex: Playwright, Puppeteer) para capturar screenshots em ambos os temas e confirmar a consistência.
4. **Considerar centralizar gradientes de marca** (PremiumBalance, ShellAside navy) como classes CSS nomeadas em `globals.css` em vez de valores inline, se houver reutilização.

---

## 10. Assinatura

Relatório gerado por auditoria estática de código-fonte. Nenhuma medição de renderização real foi realizada. Todas as afirmações sobre cores hardcoded baseiam-se em correspondências de texto nos ficheiros `.tsx` do diretório `src/`.

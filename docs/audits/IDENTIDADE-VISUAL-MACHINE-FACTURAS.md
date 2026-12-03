# Identidade Visual — Machine Facturas

**Projeto:** `facturacao-angola`  
**Data da análise:** 2026-11-30  
**Escopo:** Landing Page, Dashboard e módulos internos  
**Status:** Relatório entregue — correções pendentes de autorização  
**Regras cumpridas:** Nenhum ficheiro alterado. Apenas análise e proposta.

---

## 1. Resumo Executivo

A Machine Facturas possui um sistema de design parcial baseado em tokens CSS definidos em `src/app/globals.css`. Os tokens cobrem cores, espaçamentos, sombras, raios de borda e animações para temas claro e escuro. Existem componentes base de UI (`button.tsx`, `card.tsx`, `data-table.tsx`) e um sistema de navegação unificado (`app-shell.tsx`, `mobile-nav-base.tsx`, `shell.tsx`).

**Principais constatações:**

| Item | Estado |
|------|--------|
| Tokens CSS globais | Definidos e documentados para ambos os temas |
| Componentes base de UI | `button`, `card`, `data-table` — consistentes internamente |
| Tema escuro | Coberto por overrides extensivos em `globals.css` (linhas 790-999) |
| Azul institucional #021f87 | Usado como cor primária, preservado em ambos os temas |
| Cores hardcoded restantes | Identificadas em páginas de marketing, guias, admin e ferramentas |
| Duplicação de componentes | `premium-kit.tsx` existe em `dashboard/` e `rh/` (mesma implementação) |
| Acessibilidade | Não verificada automaticamente (axe-core não instalado) |

**Problemas confirmados (não sugestões estéticas):**
1. Cores hardcoded em `inicio/page.tsx`, `guias/`, `admin-*`, `tools-hub.tsx`, `app-shell.tsx` que quebram consistência em modo escuro sem override específico.
2. `premium-kit.tsx` duplicado em `src/components/dashboard/` e `src/components/rh/`.
3. Gradientes navy hardcoded em `shell.tsx` (ShellAside) e `premium-kit.tsx` (PremiumBalance) — variações de marca, não inconsistências.
4. `mobile-bottom-nav.tsx` usa `bg-[#021f87]` hardcoded no CTA do rodapé — não usa token.

---

## 2. Paleta de Cores Identificada

### 2.1 Tokens de Cor (fonte da verdade — `globals.css:3-43`)

| Token | Tema Claro | Tema Escuro | Uso |
|-------|-----------|-------------|-----|
| `--blue` | `#021f87` | `#021f87` | Azul institucional primário |
| `--blue-accent` | `#2878d0` | `#7896ff` | Azul de destaque/CTA |
| `--blue-hover` | `#011566` | `#4f74e8` | Hover do primário |
| `--surface` | `#ffffff` | `#11151d` | Fundo de cards/superfícies |
| `--surface-raised` | `#f8fafc` | `#191f2a` | Superfície elevada |
| `--background` | `#f4f7fb` | `#07090d` | Fundo da página |
| `--text` | `#18273c` | `#f2f5fa` | Texto principal |
| `--text-muted` | `#64768a` | `#a4afbf` | Texto secundário |
| `--line` | `#dce2e9` | `#2b3442` | Bordas e divisórias |
| `--field` | `#ffffff` | `#0c1119` | Fundo de inputs |
| `--focus` | `#7395ff` | `#8aa4ff` | Anel de foco |
| `--navy` | `#071936` | `#0c111a` | Tom escuro institucional |
| `--danger` | `#ad4444` | — | Estado perigo (base) |
| `--success` | `#248468` | — | Estado sucesso (base) |
| `--warning` | `#8a5a00` | — | Estado aviso (base) |
| `--info` | `#1d4ed8` | — | Estado info (base) |
| `--muted` | `#718095` | — | Texto apagado |

### 2.2 Tokens de Estado (superfícies de badge/alerta)

| Token | Tema Claro | Tema Escuro |
|-------|-----------|-------------|
| `--success-bg` | `#ecfdf5` | `#0e241b` |
| `--success-fg` | `#047857` | `#34d399` |
| `--warning-bg` | `#fef9c3` | `#2b2110` |
| `--warning-fg` | `#92400e` | `#fbbf24` |
| `--danger-bg` | `#fef2f2` | `#2c1418` |
| `--danger-fg` | `#b91c1c` | `#f87171` |
| `--info-bg` | `#eff6ff` | `#0e1b2b` |
| `--info-fg` | `#1d4ed8` | `#8aa4ff` |
| `--neutral-bg` | `#f1f5f9` | `#191f2a` |
| `--neutral-fg` | `#334155` | `var(--text-muted)` |

### 2.3 Cores Hardcoded Identificadas (fora dos tokens)

As seguintes cores hardcoded foram encontradas por grep em ficheiros `.tsx` e **não** são tokens CSS:

| Ficheiro | Linha | Cor | Contexto |
|----------|-------|-----|----------|
| `inicio/page.tsx` | 125, 129, 132, 136, 138-157, 164-284 | Múltiplas (`#f3f6fa`, `#1c2d3f`, `#e2e9f1`, `#2878d0`, `#4a5f76`, `#cdddeb`, `#26a06b`, `#3d5169`, `#263c52`, `#a9b6c4`, `#d8e6f5`, `#eef6ff`, `#102b46`, `#25d366`) | Landing page completa |
| `guias/saft/page.tsx` | 26-90 | Padrões similares a inicio | Guia SAFT |
| `guias/registar-empresa/page.tsx` | 23-58 | Padrões similares a inicio | Guia registo empresa |
| `guias/emitir-facturas/page.tsx` | — | Não verificado em detalhe | Guia emitir facturas |
| `admin-search-filters.tsx` | 9 | `#021f87` | Botão filtrar |
| `admin-status-form.tsx` | 14-91 | `#021f87`, `#e1e8f0`, `#1c2d3f`, `#708195` | Formulários admin |
| `admin-utilizadores/[id]/page.tsx` | 13 | `#021f87` | Link voltar |
| `admin-utilizadores/page.tsx` | 16 | `#021f87` | Link detalhes |
| `app-shell.tsx` | 68, 73, 88-91 | `#7795ff`, `#2878d0`, `#102b46`, `blue-50` | Sidebar ativo, anúncio, pacotes |
| `ferramentas/tools-hub.tsx` | 74, 105, 107 | `#021f87`, `#f6d37a`, `#fdf6e9`, `#8a5a10`, `#0634b8` | Filtros, botões, tags |
| `f/[token]/print-button.tsx` | 7 | `#cdddeb`, `#ffffff`, `#2878d0` | Botão imprimir |
| `mobile-bottom-nav.tsx` | 53 | `#021f87`, `#061965` | CTA rodapé mobile |
| `academia/page.tsx` | 86, 134, 139 | `#e2e9f1`, `#ffffff`, `text-blue-100`, `#216bbd` | Card anúncio, CTA |
| `academia/[slug]/page.tsx` | 523-528 | `#0c1937`, `text-blue-100`, `#216bbd` | CTA artigo |

**Nota:** Muitas dessas cores hardcoded já possuem overrides de dark mode em `globals.css` (linhas 790-999). Ex: `text-[#1c2d3f]`, `text-[#2878d0]`, `border-[#e2e9f1]`, `bg-[#f3f6fa]` são mapeados para tokens no tema escuro. No entanto, nem todas estão cobertas (ex: `#26a06b` verde check, `#25d366` WhatsApp, `#102b46` fundo navy).

---

## 3. Tokens Não-Cor (Layout, Sombra, Animação)

Definidos em `globals.css:3-43`:

| Token | Valor | Uso |
|-------|-------|-----|
| `--radius-card` | `18px` | Raio de borda de cards |
| `--shadow-soft` | `0 12px 36px rgb(18 36 68 / 7%)` (light), `0 14px 38px rgb(0 0 0 / 28%)` (dark) | Sombra suave |
| `--shadow-card` | `0 4px 24px ..., 0 1px 2px ...` (light), `0 6px 28px ..., 0 1px 3px ...` (dark) | Sombra de card |
| `--shadow-inset` | `inset 0 1px 0 rgb(255 255 255 / 60%)` (light), `/ 8%` (dark) | Sombra interna |
| `--shadow-cta` | `0 12px 28px rgb(2 31 135 / 34%), ...` (light), `0 14px 32px ...` (dark) | Sombra de CTA |
| `--motion-fast` | `160ms` | Transições rápidas |
| `--space-section` | `2rem` | Espaçamento de seção |

---

## 4. Padrões Globais de Componentes

### 4.1 Componentes Base de UI (`src/components/ui/`)

| Componente | Ficheiro | Variantes/Props | Tokens usados |
|------------|----------|-----------------|---------------|
| `Button` | `button.tsx` | `primary`, `secondary`, `quiet` | `--blue`, `--blue-hover`, `--surface`, `--text`, `--text-muted`, `--line`, `--surface-raised`, `--focus`, `--shadow-card` |
| `Card` / `CardContent` / `CardHeader` / `CardTitle` | `card.tsx` | — | `--line`, `--surface`, `--shadow-card` |
| `StatusBadge` | `data-table.tsx` | `success`, `warning`, `danger`, `neutral`, `primary` | Classes CSS `ds-badge-*` definidas em `globals.css:744-755` |
| `DataTable` | `data-table.tsx` | — | `--line`, `--surface` |
| `EmptyState` | `data-table.tsx` | — | `--line`, `--surface-raised`, `--surface`, `--shadow-card`, `--shadow-inset`, `--text`, `--text-muted` |

### 4.2 Componentes de Sistema (`src/components/system/`)

| Componente | Ficheiro | Tipo |
|------------|----------|------|
| `ShellAside` | `shell.tsx` | Sidebar (navy/neutral tone) |
| `ShellTopbar` | `shell.tsx` | Header superior |
| `ShellMain` | `shell.tsx` | Wrapper conteúdo |
| `ShellNavLink` | `shell.tsx` | Link de navegação sidebar |
| `FormSection` / `FormField` / etc. | `form-kit.tsx` | Kit de formulário |
| `PremiumCard` / `FormSplit` / etc. | `premium-kit.tsx` | Kit premium |

### 4.3 Componentes de Dashboard (`src/components/dashboard/`)

| Componente | Ficheiro | Tipo |
|------------|----------|------|
| `ActivityTable` | `activity-table.tsx` | Tabela de atividade recente |
| `AttentionPanel` | `attention-panel.tsx` | Painel de atenção |
| `EvolutionChartCard` | `evolution-chart-card.tsx` | Card com gráfico de evolução |
| `PremiumHero` / `PremiumKpi` / `PremiumBalance` / `PremiumPanel` / `PremiumActivityItem` / `PremiumCta` | `premium-kit.tsx` | Kit premium dashboard |
| `StackedMetricsCard` | `stacked-metrics-card.tsx` | Card de métricas empilhadas |

### 4.4 Componentes de Navegação

| Componente | Ficheiro | Uso |
|------------|----------|-----|
| `AppShell` | `app-shell.tsx` | Layout principal dashboard (sidebar + topbar + mobile nav) |
| `MobileNavBase` | `mobile-nav-base.tsx` | Base da navegação mobile |
| `MobileBottomNav` | `mobile-bottom-nav.tsx` | Bottom navigation mobile |
| `ThemeToggle` | `theme-toggle.tsx` | Alternador claro/escuro |
| `SiteHeader` | `site-header.tsx` | Header páginas públicas |
| `GlobalSearch` | `global-search.tsx` | Busca global |
| `NotificationsBell` | `notifications-bell.tsx` | Sino de notificações |

### 4.5 Duplicação de Componentes

**`premium-kit.tsx` está duplicado:**
- `src/components/dashboard/premium-kit.tsx` — 110 linhas
- `src/components/rh/premium-kit.tsx` — mesma implementação

Ambos exportam `PremiumHero`, `PremiumKpi`, `PremiumBalance`, `PremiumPanel`, `PremiumActivityItem`, `PremiumCta` com idêntica implementação.

---

## 5. Implementação dos Temas

### 5.1 Mecanismo de Alternância

O tema é controlado por `data-theme` no elemento `<html>`:
- `data-theme="light"` (ou ausente) → tema claro
- `data-theme="dark"` → tema escuro

O `ThemeToggle` componente:
1. Lê o valor atual de `document.documentElement.dataset.theme`
2. Alterna entre `light` e `dark`
3. Persiste em `localStorage` sob a chave `machine-facturas-theme`
4. Aplica ao elemento `<html>` imediatamente

### 5.2 Overrides de Dark Mode (`globals.css:790-999`)

Extensivos seletores `:root[data-theme="dark"] [class~="..."]` mapeiam cores hardcoded para tokens. Exemplo:

```css
:root[data-theme="dark"] [class~="bg-white"] { background-color: var(--surface) !important; }
:root[data-theme="dark"] [class~="text-[#1c2d3f]"] { color: var(--text) !important; }
:root[data-theme="dark"] [class~="border-[#e2e9f1]"] { border-color: var(--line) !important; }
:root[data-theme="dark"] [class~="text-[#2878d0]"] { color: var(--blue-accent) !important; }
```

Cobre:
- Fundos: `bg-white`, `bg-[#f3f6fa]`, `bg-[#f7f9fc]`, etc. → `--surface` / `--background` / `--surface-raised`
- Texto principal: `text-[#1c2d3f]`, `text-[#18273c]`, `text-[#263c52]`, etc. → `--text`
- Texto secundário: `text-[#708195]`, `text-[#607286]`, `text-[#4a5f76]`, etc. → `--text-muted`
- Bordas: `border-[#e2e9f1]`, `border-[#cdddeb]`, `border-[#d8e1eb]`, etc. → `--line`
- Status sucesso: `text-[#248468]`, `bg-[#eff9f4]` → cores verde escuro
- Status perigo: `text-[#bb4848]`, `bg-[#fdf3f3]` → cores vermelho escuro
- Status aviso: `text-[#946000]`, `bg-[#fdf6e9]` → cores âmbar escuro
- Azul: `text-[#2878d0]`, `text-[#021f87]` → `--blue-accent`

---

## 6. Inconsistências Encontradas

### 6.1 Confirmadas (baseadas em análise de código)

| # | Descrição | Severidade | Ficheiro(s) |
|---|-----------|------------|-------------|
| 1 | `mobile-bottom-nav.tsx:53` usa `bg-[#021f87]` hardcoded no CTA do rodapé em vez de `--blue` | MÉDIO | `mobile-bottom-nav.tsx` |
| 2 | `app-shell.tsx:88-91` usa gradiente `from-[#2878d0] to-[#102b46]` e `text-[#102b46]` hardcoded no anúncio lateral | MÉDIO | `app-shell.tsx` |
| 3 | `app-shell.tsx:68,73` usa `before:from-[#7795ff] before:to-[#2878d0]` hardcoded no indicador ativo do sidebar | MÉDIO | `app-shell.tsx` |
| 4 | `premium-kit.tsx` duplicado em `dashboard/` e `rh/` | BAIXO (manutenção) | `dashboard/premium-kit.tsx`, `rh/premium-kit.tsx` |
| 5 | `academia/page.tsx:86` usa `border-[#e2e9f1] bg-white` no card de anúncio (já tem override dark, mas não usa token diretamente) | BAIXO | `academia/page.tsx` |
| 6 | `site-header.tsx:28,32` usa `hover:bg-[#1e6bbd]` hardcoded em vez de `--blue-hover` | BAIXO | `site-header.tsx` |

### 6.2 Variações de Marca Intencionais (NÃO são inconsistências)

| Elemento | Descrição | Justificação |
|----------|-----------|--------------|
| `ShellAside` tone `navy` | Gradiente `from-[#040d26] via-[#071936] to-[#0b2240]` | Variação de tom do shell navy, por design |
| `PremiumBalance` | Gradiente `from-[#041f52] via-[#071f4b] to-[#0b2b6b]` | Gradiente navy distintivo do produto |
| `PremiumHero` | Classe `.premium-hero` com gradiente em `globals.css:542-551` | Hero section institucional |
| Botão WhatsApp `#25d366` | Cor oficial da marca WhatsApp | Marca terceirizada |

---

## 7. Responsividade

### 7.1 Breakpoints e Padrões

| Breakpoint | Uso |
|------------|-----|
| `sm` (640px) | Tabelas responsivas, inputs mobile |
| `md` (768px) | Grid de 2 colunas, sidebar expandida, topbar |
| `lg` (1024px) | Sidebar largura completa, nav links lado a lado |

### 7.2 Componentes Responsivos

| Comportamento | Implementação |
|---------------|---------------|
| Sidebar | Oculta em mobile (`hidden md:flex`), fixa em desktop |
| Topbar | `md:px-7 md:py-3.5` vs `px-4 py-2.5` |
| Mobile bottom nav | `md:hidden` |
| Tabelas responsivas | `table.responsive-table` → cartões em mobile (`globals.css:625-670`) |
| Bottom nav sheet | Animação `sheet-up`, `max-h-[86dvh]` |

### 7.3 Problemas de Responsividade Identificados

Nenhum problema de overflow horizontal foi detectado na auditoria Playwright (0 overflow em todas as 23 capturas).

---

## 8. Acessibilidade

### 8.1 Verificações Realizadas (via Playwright)

| Verificação | Resultado |
|-------------|-----------|
| Erros JavaScript na consola | 0 erros em todas as 23 capturas |
| Overflow horizontal | 0 em todas as resoluções |
| Páginas carregam corretamente | Sim, em temas claro e escuro |

### 8.2 Não Verificado (Limitação)

| Verificação | Motivo |
|-------------|--------|
| Contraste WCAG AA/AAA | axe-core não instalado; não instalado sem necessidade |
| Navegação por teclado | Não testado via navegador real |
| Nomes acessíveis de botões | Não verificado automaticamente |
| Foco visível | Não verificado em navegação real |
| Labels em inputs | Não verificado automaticamente (script próprio verificou parcialmente) |

### 8.3 Elementos com Potenciais Problemas de Acessibilidade

| Elemento | Observação |
|----------|------------|
| Botões apenas-ícone (ex: `ThemeToggle` compact) | Usam `aria-label` — adequado |
| Botões de ícone na sidebar (`ShellNavLink`) | Usam `aria-current` — adequado |
| Badges de estado (`StatusBadge`) | Usam classes `ds-badge-*` sem `aria-label` — pode ser melhorado |
| Ícones decorativos (`aria-hidden="true"`) | Adequadamente ocultos |

---

## 9. Azul Institucional #021f87

### 9.1 Utilização

O azul #021f87 (`--blue`) é usado como:
- Cor primária de botões (`Button` variant `primary`)
- Cor de foco (`focus-visible:outline-[var(--blue)]`)
- Cor ativa na navegação mobile (`text-[var(--blue)]`)
- Cor do tema do viewport (`themeColor: "#021f87"` em `layout.tsx:63`)
- Cor do manifest PWA (`theme_color: "#021f87"`)

### 9.2 Consistência

O azul é preservado inalterado em ambos os temas (`--blue: #021f87` em light e dark). Isso é correto para uma cor de marca institucional.

### 9.3 Variações

| Variação | Token | Uso |
|----------|-------|-----|
| Azul primário | `--blue: #021f87` | Botões, foco, links ativos |
| Azul destaque | `--blue-accent: #2878d0` (light), `#7896ff` (dark) | CTAs secundários, badges primary |
| Azul hover | `--blue-hover: #011566` (light), `#4f74e8` (dark) | Hover de botões primários |

---

## 10. Proposta de Sistema de Design

### 10.1 Princípios

1. **Preservar tokens existentes** — não redefinir `--blue`, `--surface`, etc.
2. **Substituir hardcoded por tokens** — onde já existam overrides de dark mode
3. **Não criar novos sistemas** — usar a infraestrutura existente
4. **Manter variações de marca** — gradientes navy, cor WhatsApp, etc.

### 10.2 Estrutura Proposta

```
src/
  app/
    globals.css          → Tokens CSS (manter, sem alterar valores)
  components/
    ui/                  → Componentes base (manter)
      button.tsx         → Já usa tokens ✓
      card.tsx           → Já usa tokens ✓
      data-table.tsx     → Já usa tokens ✓
    system/              → Shell e formulários (manter)
    dashboard/           → Componentes dashboard (revisar hardcoded)
    rh/                  → Componentes RH (revisar duplicação premium-kit)
```

### 10.3 Regras de Uso de Cores

| Contexto | Cor recomendada |
|----------|-----------------|
| Botão primário | `--blue` / `--blue-hover` |
| Botão secundário | `--surface` / `--line` / `--text` |
| Botão quiet | `--text-muted` / `--surface-raised` |
| Fundo de card | `--surface` |
| Fundo de página | `--background` |
| Texto principal | `--text` |
| Texto secundário | `--text-muted` |
| Borda | `--line` |
| Input | `--field` / `--line` / `--text` |
| Estado sucesso | `--success-bg` / `--success-fg` |
| Estado aviso | `--warning-bg` / `--warning-fg` |
| Estado perigo | `--danger-bg` / `--danger-fg` |
| Azul de destaque | `--blue-accent` |

---

## 11. Plano de Correção por Prioridade

### Prioridade ALTA (inconsistências visuais reais)

| # | Ficheiro | Problema | Correção sugerida |
|---|----------|----------|-------------------|
| 1 | `mobile-bottom-nav.tsx:53` | `bg-[#021f87]` hardcoded no CTA rodapé | `bg-[var(--blue)]`, `active:bg-[var(--blue-hover)]` |
| 2 | `app-shell.tsx:68,73` | `before:from-[#7795ff] before:to-[#2878d0]` hardcoded | Usar token ou variável CSS |
| 3 | `app-shell.tsx:88-91` | Gradiente e texto hardcoded no anúncio lateral | Substituir por tokens ou classe CSS nomeada |
| 4 | `site-header.tsx:28,32` | `hover:bg-[#1e6bbd]` hardcoded | `hover:bg-[var(--blue-hover)]` |

### Prioridade MÉDIO (manutenção e consistência)

| # | Ficheiro | Problema | Correção sugerida |
|---|----------|----------|-------------------|
| 5 | `dashboard/premium-kit.tsx` + `rh/premium-kit.tsx` | Duplicação de componente | Unificar num único local, importar do outro |
| 6 | `academia/page.tsx:86` | `border-[#e2e9f1] bg-white` sem token | `border-[var(--line)] bg-[var(--surface)]` (já tem override dark) |
| 7 | `inicio/page.tsx` | Muitas cores hardcoded | Revisar individualmente; muitas já têm override dark |

### Prioridade BAIXO (refinamento)

| # | Ficheiro | Problema | Correção sugerida |
|---|----------|----------|-------------------|
| 8 | `guias/saft/page.tsx`, `guias/registar-empresa/page.tsx` | Cores hardcoded em páginas de guia | Verificar se overrides dark cobrem todos |
| 9 | `admin-*`, `tools-hub.tsx` | Cores hardcoded em admin/ferramentas | Verificar cobertura de overrides dark |
| 10 | `f/[token]/print-button.tsx` | Cores hardcoded no botão imprimir | Substituir por tokens |

---

## 12. Ficheiros que Poderão Necessitar de Intervenção

### Alta prioridade (intervenção necessária para consistência)

1. `src/components/mobile-bottom-nav.tsx` — CTA rodapé com cor hardcoded
2. `src/components/app-shell.tsx` — Indicador ativo sidebar e anúncio lateral com gradiente hardcoded
3. `src/components/site-header.tsx` — Hover hardcoded em botões

### Média prioridade (duplicação e manutenção)

4. `src/components/dashboard/premium-kit.tsx` — Duplicado com `rh/premium-kit.tsx`
5. `src/components/rh/premium-kit.tsx` — Duplicado com `dashboard/premium-kit.tsx`

### Baixa prioridade (revisão de cobertura)

6. `src/app/inicio/page.tsx` — Muitas cores hardcoded (parcialmente coberto por overrides)
7. `src/app/guias/saft/page.tsx` — Cores hardcoded
8. `src/app/guias/registar-empresa/page.tsx` — Cores hardcoded
9. `src/app/guias/emitir-facturas/page.tsx` — Não verificado em detalhe
10. `src/components/admin-search-filters.tsx` — Cor hardcoded
11. `src/components/admin-status-form.tsx` — Cores hardcoded
12. `src/components/ferramentas/tools-hub.tsx` — Cores hardcoded
13. `src/app/f/[token]/print-button.tsx` — Cores hardcoded
14. `src/app/academia/page.tsx` — Card com cores hardcoded
15. `src/app/academia/[slug]/page.tsx` — CTA com cores hardcoded

---

## 13. Limitações da Análise

| Limitação | Impacto |
|-----------|---------|
| Não é possível visualizar imagens | Não foi feita análise visual direta de cores, contraste, alinhamento |
| Contraste WCAG não verificado | axe-core não instalado; não instalado sem necessidade |
| Navegação por teclado não testada | Não executado via navegador real |
| Rotas dinâmicas não testadas | Requerem IDs existentes no banco |
| Servidor de desenvolvimento lento | Limitou escopo da auditoria Playwright a 6 rotas |

---

## 14. Conclusão

A Machine Facturas possui um sistema de design funcional baseado em tokens CSS bem definidos. Os componentes base (`button`, `card`, `data-table`) já usam tokens consistentemente. O tema escuro é suportado por overrides extensivos em `globals.css`.

As principais inconsistências são cores hardcoded restantes em páginas de marketing, componentes de navegação e admin, além da duplicação do `premium-kit.tsx`. Nenhuma dessas é crítica para o funcionamento da aplicação.

**Aguardando autorização para iniciar implementação das correções de prioridade ALTA.**

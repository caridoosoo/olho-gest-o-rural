# Milestone 6 Technical Investigation: Design System, Typography & Icon Auditing

## 1. Observation

### A. Typography System Audit
1. **Font Family Configuration**:
   - `app/layout.tsx` (lines 12–16) imports `DM_Sans` from `next/font/google` and configures `variable: '--font-sans'`.
   - `app/globals.css` (lines 86–90) binds `body` to `font-family: var(--font-sans), 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;`.
   - **Discrepancy in `tailwind.config.ts` (lines 79–84)**:
     ```typescript
     fontFamily: {
       sans: ['var(--font-sans)', 'DM Sans', 'sans-serif'],
       display: ['var(--font-display)', 'Fraunces', 'Georgia', 'serif'],
       mono: ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
     }
     ```
     `Fraunces` is not loaded via `next/font/google` or imported via CSS `@font-face`. Any usage of `font-display` would fall back to `Georgia, serif`, violating the unified single font family standard (`DM Sans` across all headings, body, tables, and forms as required in `ORIGINAL_REQUEST.md` lines 738, 905–911, 1042).

2. **Font Weights and Scaling**:
   - Weights in use across the application are consistent: `font-normal` (400), `font-medium` (500), `font-semibold` (600), `font-bold` (700), and `font-black` / `font-extrabold` (800/900).
   - Unified scales (`text-[10px]`, `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`) are mapped consistently to Tailwind default and design system rem scales.

---

### B. Sentence Case PT-BR Standard Audit
Per `ORIGINAL_REQUEST.md` line 1042 and Milestone 6 directives: *"PT-BR Sentence case: All UI text in PT-BR with strict Sentence case throughout (e.g. 'Novo lançamento', 'Lançar nota fiscal', 'Painel de controle'). Only acronyms (CAR, ITR, CCIR, GTA, LAO, ART, NF-e, CPF, CNPJ, LGPD, RLS, TLS, WMO, GPS, BRL, UA, ha, kg) and proper nouns ('OLHO', 'Google Maps') retain uppercase."*

The following Title Case, UPPERCASE, and non-conforming casing violations were identified:

#### 1. Authentication Views (`app/(auth)` & `components/auth`)
- **`app/(auth)/layout.tsx`**:
  - Line 60: `"Gestão & Inteligência Rural"` → `"Gestão e inteligência rural"`
  - Line 63: `"Plataforma Operacional"` → `"Plataforma operacional"`
  - Line 75: `"Criptografia TLS 1.3 & RLS em Camadas"` → `"Criptografia TLS 1.3 e RLS em camadas"`
  - Line 83: `"Conformidade LGPD & Governança Agro"` → `"Conformidade LGPD e governança agro"`
  - Line 91: `"Sistemas Online (99.98%)"` → `"Sistemas online (99.98%)"`
  - Line 110: `"Inteligência Operacional de Ponta a Ponta"` → `"Inteligência operacional de ponta a ponta"`
  - Line 117: `"Inteligência Fiscal"` → `"Inteligência fiscal"`
  - Line 123: `"Rebanho & Manejo"` → `"Rebanho e manejo"`
  - Line 130: `"Isolamento de Dados"` → `"Isolamento de dados"`
  - Line 137: `"Teste Premium Gratuito"` → `"Teste premium gratuito"`
  - Line 151: `"Expostos no Navegador"` → `"Expostos no navegador"`
- **`components/auth/login-form.tsx`**:
  - Line 95: `"Acessar o Sistema"` → `"Acessar o sistema"`
- **`components/auth/signup-form.tsx`**:
  - Line 167: `"Criar Conta de Produtor"` → `"Criar conta de produtor"`
- **`components/auth/recovery-form.tsx`**:
  - Line 74: `"Enviar Link de Recuperação"` → `"Enviar link de recuperação"`
- **`components/auth/reset-password-form.tsx`**:
  - Line 98: `"Redefinir e Entrar"` → `"Redefinir e entrar"`

#### 2. Shell & Navigation (`components/dashboard/shell`)
- **`components/dashboard/shell/farm-switcher.tsx`**:
  - Line 25: `"Fazenda Padrão"` → `"Fazenda padrão"`
  - Line 56: `"Selecionar Fazenda"` → `"Selecionar fazenda"`
- **`components/dashboard/shell/topbar.tsx`**:
  - Line 80: `"Lançar NF"` → `"Lançar nota fiscal"` (or `"Lançar NF"`)

#### 3. Intelligence & Command Center (`components/dashboard/intelligence`)
- **`components/dashboard/intelligence/morning-brief-card.tsx`**:
  - Line 140: `"Clima & Pulverização"` → `"Clima e pulverização"`
  - Line 149: `"Balanço Operacional"` → `"Balanço operacional"`
  - Line 160: `"Rebanho & Compliance"` → `"Rebanho e compliance"`
  - Line 172: `"Foco Estratégico para Hoje"` → `"Foco estratégico para hoje"`
- **`components/dashboard/intelligence/next-best-action-card.tsx`**:
  - Line 36: `"Próxima Melhor Ação • Next Best Action"` → `"Próxima melhor ação"`

#### 4. Billing & Subscriptions (`components/dashboard/billing` & `app/dashboard/assinatura`)
- **`components/dashboard/billing/subscription-card.tsx`**:
  - Line 48: `"Plano Gratuito"` → `"Plano gratuito"`
  - Line 83: `"Garantia & cancelamento"` → `"Garantia e cancelamento"`
- **`components/dashboard/billing/plan-comparison.tsx`**:
  - Line 42: `"Assinar Produtor Premium (R$ 97/mês)"` → `"Assinar produtor premium (R$ 97/mês)"`

#### 5. Copilot AI & Paywall (`components/dashboard/copilot` & `lib/ai/`)
- **`components/dashboard/copilot/copilot-paywall.tsx`**:
  - Line 14: `"Recurso exclusivo do Plano Premium"` → `"Recurso exclusivo do plano premium"`
  - Line 31: `"Copilot Agro • Inteligência Artificial no Campo"` → `"Copilot Agro • Inteligência artificial no campo"`
  - Line 38: `"Janela de Pulverização & Delta T"` → `"Janela de pulverização e Delta T"`
  - Line 43: `"Análise de Caixa e Centros de Custo"` → `"Análise de caixa e centros de custo"`
  - Line 48: `"Monitoramento de Rebanho & Lotação"` → `"Monitoramento de rebanho e lotação"`
  - Line 53: `"Alertas Preditivos de Compliance"` → `"Alertas preditivos de compliance"`
  - Line 64: `"Renovar Plano Premium"` / `"Ativar 14 Dias Grátis"` → `"Renovar plano premium"` / `"Ativar 14 dias grátis"`
  - Line 74: `"Voltar ao Dashboard"` → `"Voltar ao painel"`
- **`components/dashboard/copilot/copilot-chat.tsx`**:
  - Lines 116–126 (suggested action chips):
    - `"Consultar Janela de Pulverização"` → `"Consultar janela de pulverização"`
    - `"Ver Balanço Financeiro"` → `"Ver balanço financeiro"`
    - `"Ver Rebanho e Lotação"` → `"Ver rebanho e lotação"`
- **`lib/ai/attention-center-engine.ts`**:
  - Lines 46, 51, 62, 67, 78, 83, 104, 109, 120, 125, 136, 141, 159, 164, 175, 180, 191, 196, 214, 219, 232, 237, 249, 254: Title Case alert titles and action labels (e.g. `"Documento Vencido:"` → `"Documento vencido:"`, `"Renovar Documento"` → `"Renovar documento"`, `"Déficit Operacional Severo"` → `"Déficit operacional severo"`, `"Auditar Finanças"` → `"Auditar finanças"`, etc.).
- **`lib/ai/next-best-action-engine.ts`**:
  - Lines 52, 57, 70, 75, 94, 99, 110, 115, 129, 134, 154, 159, 170, 175, 196, 201, 212, 217, 233, 238, 252, 257: Title Case action titles and CTA labels (e.g. `"Regularizar Documento"`, `"Aproveitar Janela Ótima de Pulverização"`, `"Ver Telemetria de Clima"`, etc.).
- **`lib/ai/fallback-engine.ts`**:
  - Lines 85, 92, 99, 145, 192, 199, 279, 286, 369, 443, 450, 485, 492, 499: Action chip titles in Title Case.

#### 6. Documents & Compliance (`components/dashboard/documents`)
- **`components/dashboard/documents/document-dialog.tsx`**:
  - Line 89: `"Tipo do Documento *"` → `"Tipo do documento *"`
  - Line 106: `"Número / Código / Protocolo"` → `"Número / código / protocolo"`
  - Line 118: `"Data de Emissão"` → `"Data de emissão"`
  - Line 130: `"Data de Vencimento / Validade"` → `"Data de vencimento / validade"`
  - Line 143: `"Observações / Órgão Emissor"` → `"Observações / órgão emissor"`

#### 7. Finance & Custom Items (`components/dashboard/finance` & `lib/constants/categories.ts`)
- **`components/dashboard/finance/financial-charts.tsx`**:
  - Line 29: `"Fluxo mensal (Receitas vs Despesas)"` → `"Fluxo mensal (receitas vs despesas)"`
- **`components/dashboard/finance/custom-items-manager.tsx`**:
  - Lines 161–165: `"Nome do Item"`, `"Categoria Vinculada"`, `"Unidade Padrão"`, `"Observações"`, `"Ações"` → `"Nome do item"`, `"Categoria vinculada"`, `"Unidade padrão"`, `"Observações"`, `"Ações"`
  - Line 260: `"Unidade de Medida Padrão"` → `"Unidade de medida padrão"`
  - Line 273: `"Observações / Especificação Técnica"` → `"Observações / especificação técnica"`
- **`lib/constants/categories.ts`**:
  - 16 of the 27 rural accounts contain legacy uppercase/title case names:
    - `REBANHO` → `Rebanho`
    - `Produtos Veterinários` → `Produtos veterinários`
    - `PASTAGENS` → `Pastagens`
    - `TRANSPORTE` → `Transporte`
    - `MÁQUINAS` → `Máquinas`
    - `COMBUSTÍVEIS E LUBRIFICANTES` → `Combustíveis e lubrificantes`
    - `SERVIÇOS DIVERSOS` → `Serviços diversos`
    - `RECURSOS HUMANOS` → `Recursos humanos`
    - `MAPAS` → `Mapas`
    - `PARCERIAS` → `Parcerias`
    - `ASSESSORIAS E CONSULTORIAS` → `Assessorias e consultorias`
    - `IMPOSTOS E TAXAS` → `Impostos e taxas`
    - `RATEIO ADMINISTRATIVO` → `Rateio administrativo`
    - `SUPRIMENTO DE CAIXA` → `Suprimento de caixa`
    - `DESPESAS DIVERSAS` → `Despesas diversas`
    - `MOVIMENTAÇÃO DO REBANHO / Lucro` → `Movimentação do rebanho / lucro`

#### 8. Herd & Zootecnia (`components/dashboard/herd` & `app/dashboard/rebanho`)
- **`app/dashboard/rebanho/page.tsx`**:
  - Line 58: `"Controle do rebanho bovino & Zootecnia"` → `"Controle do rebanho bovino e zootecnia"`
- **`components/dashboard/herd/animal-dialog.tsx`**:
  - Line 102: `"Brinco / Identificação *"` → `"Brinco / identificação *"`
  - Line 116: `"Categoria Zootécnica *"` → `"Categoria zootécnica *"`
  - Line 149: `"Peso Atual (kg)"` → `"Peso atual (kg)"`
  - Line 181: `"Data de Nascimento (Aproximada)"` → `"Data de nascimento (aproximada)"`
  - Line 193: `"Observações / Histórico de Manejo"` → `"Observações / histórico de manejo"`
- **`components/dashboard/herd/animal-table.tsx`**:
  - Lines 154–162: `"Brinco / Tag"`, `"Categoria"`, `"Raça"`, `"Peso (kg)"`, `"Nascimento"`, `"Status"`, `"Observações"`, `"Ações"`

#### 9. Location & Property Metadata (`components/dashboard/location`)
- **`components/dashboard/location/property-metadata-form.tsx`**:
  - Line 127: `"Nome da Fazenda / Propriedade *"` → `"Nome da fazenda / propriedade *"`
  - Line 141: `"Razão Social / Nome do Titular"` → `"Razão social / nome do titular"`
  - Line 153: `"CNPJ / CPF do Produtor"` → `"CNPJ / CPF do produtor"`
  - Line 166: `"Inscrição Estadual / Matrícula / CAR"` → `"Inscrição estadual / matrícula / CAR"`
  - Line 179: `"Atividade Principal"` → `"Atividade principal"`
  - Line 205: `"Área Total da Propriedade (ha)"` → `"Área total da propriedade (ha)"`
  - Line 219: `"Área de Pastagens Formadas (ha)"` → `"Área de pastagens formadas (ha)"`
  - Line 233: `"Área Produtiva Agrícola (ha)"` → `"Área produtiva agrícola (ha)"`
  - Line 295: `"Latitude (Graus Decimais)"` → `"Latitude (graus decimais)"`
  - Line 309: `"Longitude (Graus Decimais)"` → `"Longitude (graus decimais)"`

#### 10. Profile & Security (`components/dashboard/profile`)
- **`components/dashboard/profile/profile-form.tsx`**:
  - Line 107: `"Segurança & Alteração de senha"` → `"Segurança e alteração de senha"`

#### 11. Reports (`components/dashboard/reports`)
- **`components/dashboard/reports/reports-view.tsx`**:
  - Lines 227–230: `"Conta Rural"`, `"Lançamentos"`, `"Total (R$)"`, `"% Despesas"` → `"Conta rural"`, `"Lançamentos"`, `"Total (R$)"`, `"% despesas"`

#### 12. Smart Map (`components/dashboard/smart-map` & `app/dashboard/smart-map`)
- **`app/dashboard/smart-map/page.tsx`**:
  - Line 55: `"Mapa inteligente & Manejo de piquetes"` → `"Mapa inteligente e manejo de piquetes"`
- **`components/dashboard/smart-map/smart-map-view.tsx`**:
  - Lines 36, 56: `"Em Pastejo"` → `"Em pastejo"`
  - Line 46: `"Em Descanso"` → `"Em descanso"`
  - Line 66: `"Vedação / Adubação"` → `"Vedação / adubação"`
  - Line 105: `"Reserva legal & APP"` → `"Reserva legal e APP"`

#### 13. Timeline (`components/dashboard/timeline`)
- **`components/dashboard/timeline/timeline-feed.tsx`**:
  - Line 63: `"Animal Registrado: Brinco ${a.tag_number}"` → `"Animal registrado: brinco ${a.tag_number}"`
  - Line 79: `"Documento de Compliance: ${d.document_type}"` → `"Documento de compliance: ${d.document_type}"`

#### 14. Weather & Agrometeorology (`components/dashboard/weather`)
- **`components/dashboard/weather/spraying-advisory-card.tsx`**:
  - Line 103: `"Comportamento do Vento"` → `"Comportamento do vento"`
  - Line 114: `"Recomendação Técnica"` → `"Recomendação técnica"`
- **`components/dashboard/weather/forecast-7days.tsx`**:
  - Line 16: `"Pulverização Ideal"` → `"Pulverização ideal"`
  - Line 31: `"Previsão estendida para 7 dias & Janelas operacionais"` → `"Previsão estendida para 7 dias e janelas operacionais"`

---

### C. SVG Icon System & Zero Emojis Audit
Per `ORIGINAL_REQUEST.md` line 1042: *"SVG Icon System (Lucide): Scan all headers, navigation bars, sidebars, buttons, and status indicators. Verify 100% SVG icon usage (zero emojis in navigation/headers/buttons)."*

1. **Navigation & Shell Components**:
   - `components/dashboard/shell/sidebar.tsx`: 100% Lucide SVG icons (`LayoutDashboard`, `Receipt`, `Beef`, `CloudSun`, `FolderTree`, `History`, `Map`, `FileCheck`, `FileSpreadsheet`, `Layers`, `CreditCard`, `Bot`, `User`, `MapPin`, `Sparkles`, `ChevronDown`, `LogOut`, `X`, `Sprout`). Zero emojis.
   - `components/dashboard/shell/topbar.tsx`: 100% Lucide SVG icons (`Menu`, `Plus`, `Radio`, `Moon`, `Sun`, `Sprout`). Zero emojis.
2. **Hardcoded Emojis in Status Indicator Text / Widgets**:
   - **`app/dashboard/page.tsx`**:
     - Line 217: `"✅ Pulverização favorável"` / `"⚠️ Janela restrita"` → Emojis embedded in string.
     - Lines 236–237: `"⚠️ ${expiringSoon.length} vencimento próximo"` / `"✅ Todos os documentos em dia"` → Emojis embedded in string.
   - **`components/dashboard/intelligence/morning-brief-card.tsx`**:
     - Line 181: `"🔴 ${complianceHighlight.expiredCount} doc(s) vencido(s)"` → Emoji in string.
     - Line 183: `"🟡 ${complianceHighlight.expiring30dCount} vencendo em 30d"` → Emoji in string.
     - Line 184: `"✅ Todos os documentos em dia"` → Emoji in string.
   - **`components/dashboard/weather/spraying-advisory-card.tsx`**:
     - Line 95: `"✅ Ideal para absorção"`
     - Line 97: `"⚠️ Gota muito persistente"`
     - Line 98: `"❌ Alta perda por evaporação"`
     - Line 106: `"✅ Ventos favoráveis (3-10 km/h)"`
     - Line 108: `"⚠️ Calmaria (risco de inversão)"`
     - Line 109: `"❌ Ventos fortes (risco de deriva)"`
   - **`lib/ai/prompt-builder.ts`**:
     - Line 149: `"🔴 VENCIDO"`, `"🟡 VENCE EM BREVE"`
   - **`lib/ai/fallback-engine.ts`**:
     - Lines 54, 56, 164, 249, 253, 325, 330, 338, 345, 466: Emojis in heuristic markdown responses.

---

## 2. Logic Chain

```
[Requirement: Single font family DM Sans across entire application]
  ├── Observation: `app/layout.tsx` and `app/globals.css` properly load and set DM Sans.
  └── Observation: `tailwind.config.ts` declares `Fraunces` in `fontFamily.display`, creating potential font inconsistency.
  └── Deduction: Remove `fontFamily.display` / alias it to `DM Sans` so that 100% of typographical elements render in DM Sans.

[Requirement: Strict PT-BR Sentence Case throughout UI]
  ├── Observation: Marketing cards in Auth layout, form submit buttons, dialog input labels, table column headers, and category names contain Title Case or uppercase.
  └── Deduction: Standardize all strings to Sentence case, preserving only recognized acronyms (CAR, ITR, CCIR, GTA, LAO, ART, NF-e, NF, CPF, CNPJ, LGPD, RLS, TLS, WMO, GPS, BRL, UA, ha, kg) and brand proper nouns ("OLHO", "Google Maps").

[Requirement: 100% SVG Icon System (Lucide) & Zero Emojis]
  ├── Observation: Navigation & headers already use 100% Lucide SVG icons.
  ├── Observation: Status pill strings in `page.tsx`, `morning-brief-card.tsx`, and `spraying-advisory-card.tsx` use hardcoded unicode emojis (✅, ⚠️, 🔴, 🟡, ❌).
  └── Deduction: Replace text emojis with inline Lucide SVG components (`CheckCircle2`, `AlertTriangle`, `XCircle`, `AlertCircle`) styled with Tailwind classes.
```

---

## 3. Caveats

1. **Read-Only Scope**: This report is purely investigatory and analytical. No production code modifications have been made directly by this explorer.
2. **Official Acronyms**: Acronyms defined by Brazilian agricultural and governmental bodies (CAR, ITR, CCIR, GTA, LAO, ART, NF-e, CPF, CNPJ, LGPD, RLS, TLS, WMO, GPS, BRL, UA, ha, kg) are preserved in uppercase by design as permitted in `ORIGINAL_REQUEST.md`.
3. **Third-Party Brand Names**: References to third-party tools ("Google Maps", "Google Earth", "Embrapa", "Open-Meteo", "SEFAZ", "SIRGAS 2000") retain standard proper noun capitalizations.

---

## 4. Conclusion & Itemized Remediation Plan

### Remediation Action Items:

1. **Typography Unification**:
   - In `c:\OLHO\tailwind.config.ts`, remove `display: ['var(--font-display)', 'Fraunces', 'Georgia', 'serif']` and point `display` and `sans` to `['var(--font-sans)', 'DM Sans', 'sans-serif']`.
   - Verify that all `@apply` rules in `app/globals.css` and all headings (`h1`, `h2`, `h3`, `h4`), inputs, buttons, badges, tables, and dialogs utilize the unified `DM Sans` font.

2. **PT-BR Sentence Case Standardization**:
   - Update `app/(auth)/layout.tsx` marketing badges and headers.
   - Update `components/auth/*-form.tsx` submit buttons ("Acessar o sistema", "Criar conta de produtor", "Enviar link de recuperação", "Redefinir e entrar").
   - Update `lib/constants/categories.ts` 16 rural category names to Sentence case.
   - Update dialog labels in `document-dialog.tsx`, `animal-dialog.tsx`, `property-metadata-form.tsx`, `custom-items-manager.tsx`.
   - Update table headers in `custom-items-manager.tsx`, `reports-view.tsx`.
   - Update AI engines (`attention-center-engine.ts`, `next-best-action-engine.ts`, `fallback-engine.ts`) action titles, CTA labels, and alert titles.
   - Update section titles in `app/dashboard/rebanho/page.tsx`, `app/dashboard/smart-map/page.tsx`, `components/dashboard/copilot/copilot-paywall.tsx`.

3. **100% SVG Lucide Icon Enforcement (Zero Emojis)**:
   - In `app/dashboard/page.tsx`, remove emojis from status strings and render `<CheckCircle2 />` or `<AlertTriangle />`.
   - In `components/dashboard/intelligence/morning-brief-card.tsx`, replace `🔴`, `🟡`, `✅` string prefixes with Lucide `<XCircle />`, `<AlertTriangle />`, and `<CheckCircle2 />`.
   - In `components/dashboard/weather/spraying-advisory-card.tsx`, replace `✅`, `⚠️`, `❌` string prefixes with Lucide `<CheckCircle2 />`, `<AlertTriangle />`, and `<XCircle />`.

---

## 5. Verification Method

To independently verify these findings:

1. **Font Configuration Verification**:
   ```bash
   # Check tailwind.config.ts for Fraunces or display font overrides
   Get-Content c:\OLHO\tailwind.config.ts | Select-String -Pattern "display"
   ```

2. **Emoji Scan Across Source Code**:
   ```bash
   # Search for unicode emojis in app and components directories
   Get-ChildItem -Path c:\OLHO\app,c:\OLHO\components -Recurse -Include *.tsx,*.ts | Select-String -Pattern "[\u2700-\u27BF]|[\uE000-\uF8FF]|[\uD83C-\uDBFF\uDC00-\uDFFF]|[\u2011-\u26FF]"
   ```

3. **Title Case / Category Scan**:
   ```bash
   # Inspect categories constants
   Get-Content c:\OLHO\lib\constants\categories.ts | Select-String -Pattern "nome:"
   ```

4. **Build & Typecheck**:
   ```bash
   npm run build
   ```

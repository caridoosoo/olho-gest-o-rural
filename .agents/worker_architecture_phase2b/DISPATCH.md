# DISPATCH — Phase 2B: Modular Architecture, State & Database Worker

## Context
OLHO Remediation — Phase 2B: Modular Architecture, State & Database Implementation.
Read:
- `c:\OLHO\.agents\ORIGINAL_REQUEST.md`
- `c:\OLHO\PROJECT.md`
- `c:\OLHO\docs\DESIGN_SYSTEM.md`
- `c:\OLHO\docs\UI_UX_REDESIGN.md`
- `c:\OLHO\docs\UI_COMPONENT_INVENTORY.md`
- `c:\OLHO\docs\SYSTEM_INTEGRATION.md`
- `c:\OLHO\docs\AI_INTELLIGENCE_ARCHITECTURE.md`

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Objective
Fully refactor the monolithic frontend into clean ES modules under `src/` following the Design System and Systems Integration contracts, fix the custom items database sync bug, implement structured event delegation, and update `index.html`:

1. **Implement Core Modules (`src/core/`)**:
   - `constants.js`: Categories (27 rural accounts), keywords, screens, system roles.
   - `state.js`: Centralized reactive state store (`getState()`, `setState()`, `subscribe()`, `resetState()`).
   - `events.js`: Declarative event delegation bus (`initEventDelegation()`, `on()`, `emit()`), handling `click`, `submit`, `change`, `input` without inline HTML attributes.
   - `router.js`: Screen router (`navegarPara(screenId)`), updating navigation state, active sidebar link, and mounting view modules.

2. **Implement Service Modules (`src/services/`)**:
   - `supabase.service.js`: Singleton Supabase client with retry wrappers and error handling.
   - `auth.service.js`: Login, register, password recovery, password update, `onAuthStateChange` boot listener (with single-instance guard to prevent startup race condition), resilient visibility change listener.
   - `tenant.service.js`: Farm switcher, farm creation RPC, profile management, RBAC permission queries.
   - `finance.service.js`: Entries CRUD, categories, reports queries, and **remote Supabase sync for custom items** in `finance_category_items` (`fetchCustomItems()`, `saveCustomItem()`, `deleteCustomItem()`).
   - `documents.service.js`: Compliance documents CRUD with Supabase persistence.
   - `herd.service.js`: Livestock / cattle management CRUD with Supabase persistence.
   - `weather.service.js`: Open-Meteo telemetry fetching with `AbortController`, caching, and agro-climatic spraying risk calculations.

3. **Implement Formatters & Parsers (`src/utils/`)**:
   - `formatters.js`: `formatarMoeda(val)` (BRL), `formatarData(iso)` (pt-BR), `formatarDocumento(cpfCnpj)`, `formatarTelefone(tel)`.
   - `parsers.js`: `parseNumeroBR(str)`, `parseMoedaBR(str)`, NF-e XML parser helpers.

4. **Implement UI Views & Components (`src/ui/`)**:
   - `components/toast.js`: Accessible notification toast.
   - `components/modal.js`: Modal manager with focus trapping and ESC hotkey.
   - `components/sidebar.js`: Premium responsive sidebar with farm selector.
   - `components/topbar.js`: Topbar with search trigger, connectivity indicator, user avatar.
   - `components/search.js`: Global search modal (Ctrl+K).
   - `views/`: View renderers for all 12 screens (`dashboard`, `lancar-nf`, `categorias`, `itens-custom`, `relatorios`, `graficos`, `clima`, `localizacao`, `documentos`, `rebanho`, `perfil`, `auth`).

5. **Create Application Bootstrap (`src/app.js`)**:
   - Main entry point initializing state, DOM listeners, router, auth, and booting the initial screen.

6. **Refactor `index.html`**:
   - Remove `<style>` block and link modular CSS (`<link rel="stylesheet" href="./stylesheets/variables.css">`, `<link rel="stylesheet" href="./stylesheets/layout.css">`, `<link rel="stylesheet" href="./stylesheets/components.css">`).
   - Remove all 83 legacy inline `onclick`, `onsubmit`, `onchange`, `oninput` attributes from HTML markup.
   - Load application module via `<script type="module" src="./src/app.js"></script>`.
   - Maintain authentic SRI hashes and CSP compliance.

7. **Automated Unit & Integration Tests**:
   - Create `tests/modules.test.mjs` verifying core state, router, event delegation, services, and formatters.
   - Run tests: `node tests/modules.test.mjs`, `node tests/security.test.mjs`, `node tests/adversarial-security.test.mjs`, `node scripts/validate-phase2.mjs`, `node scripts/validate-phase3.mjs`.

## 2026-08-24T19:36:07Z
User Invocation:
Implement the modular ES module architecture under src/ (core, services, utils, ui, app.js), fix the custom items Supabase persistence bug, implement event delegation, refactor index.html to eliminate inline event handlers and inline styles, and create tests in tests/modules.test.mjs.
Record all changes in changes.md, write handoff.md, and notify the orchestrator when complete.

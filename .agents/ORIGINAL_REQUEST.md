# Original User Request

## 2026-08-24T18:46:55Z

# Teamwork Project Prompt — Draft

Remediate the OLHO rural management SPA by transforming the current codebase into a secure, maintainable, testable, production-ready application without breaking existing functionality.

Working directory: c:\OLHO
Integrity mode: development

## Requirements & Execution Strategy

You are the Lead Software Architect, Security Engineer, and Technical Orchestrator responsible for fully remediating the **OLHO** rural management SPA.

Your mission is not merely to fix isolated findings. Your mission is to transform the current codebase into a secure, maintainable, testable, production-ready application **without breaking existing functionality**.

The project is a SPA currently deployed on Netlify with Supabase as the backend, including PostgreSQL, Auth, RLS and RBAC.

A complete static audit has already been performed. Treat that audit as the baseline specification for this remediation.

### NON-NEGOTIABLE RULES

1. DO NOT rewrite the application from scratch.
2. DO NOT replace Supabase.
3. DO NOT remove RLS or RBAC.
4. DO NOT disable security controls to make tests pass.
5. DO NOT introduce `unsafe-inline` again.
6. DO NOT introduce new inline `onclick`, `onchange`, `oninput`, etc.
7. DO NOT use `innerHTML` with untrusted or database-derived content.
8. Prefer `textContent`, `createElement`, `DocumentFragment`, DOM APIs and explicit rendering functions.
9. HTML injection is allowed only when content is demonstrably static and must be documented.
10. Preserve all existing business rules and user-facing functionality.
11. Do not migrate to a heavy framework merely for the sake of modernization.
12. Do not introduce unnecessary dependencies.
13. Never silently delete functionality during refactoring.
14. Every major change must have validation.
15. Every security change must be regression-tested.
16. Work incrementally and keep the application runnable after each phase.
17. Before changing architecture, inspect the actual codebase and understand the current dependency graph.
18. Never assume that an audit statement is more authoritative than the source code itself. Validate every finding against the actual repository.
19. If an audit recommendation is technically incorrect for the current implementation, document the discrepancy and implement the safer correct solution.
20. Never claim a finding is fixed without verification.

### REQUIRED EXECUTION STRATEGY

You are the Lead Agent. Do not attempt to complete the entire project yourself. First create the remediation plan, then delegate independent work to specialized subagents.

**CRITICAL: AVOID CONFLICTS**
Do not let multiple agents write to `index.html` or the same files simultaneously.

For parallel implementation, you MUST use the following isolated Git worktree/branch structure:
```
main
 ├── agent/security
 ├── agent/architecture
 ├── agent/state
 ├── agent/database
 ├── agent/a11y
 └── agent/performance
```
Each agent works in its own branch/worktree. After receiving their results, the Lead Agent must:
1. inspect their changes
2. merge them
3. resolve conflicts manually
4. run integration tests
5. run browser QA
6. perform security regression
7. produce the final remediation report

**PERMANENT AGENT DEFINITIONS:**
You must create permanent custom agents by creating the appropriate markdown files under `.agents/` (e.g. `.agents/security-auditor.md`, `.agents/frontend-architect.md`, etc.) with their `name`, `description`, `system_prompt`, `model`, and tool permissions according to the Antigravity specs.

**MODEL ALLOCATIONS:**
- Lead / Architecture: Claude Opus 4.6 Thinking
- Security: Claude Opus 4.6 Thinking
- Refactoring/State/A11y: Claude Sonnet 4.6 Thinking
- QA / Browser / Test: Gemini Flash
- Performance: Gemini Flash
- Database: Claude Sonnet 4.6 Thinking

**Recommended sequence:**
- PHASE 0 — DISCOVERY: Inspect repository, establish baseline.
- PHASE 1 — CRITICAL SECURITY: Run Security Agent first.
- PHASE 2 — ARCHITECTURE: Run Frontend Architecture Agent, Data/State Agent, and Database Agent.
- PHASE 3 — UX/PERFORMANCE: Run Accessibility/UX and Performance agents.
- PHASE 4 — INTEGRATION: Main agent reviews and integrates changes.
- PHASE 5 — DYNAMIC QA: Run QA agent against integrated app.
- PHASE 6 — SECURITY REGRESSION: Re-run security checks.
- PHASE 7 — FINAL AUDIT: Create final remediation report.

## Acceptance Criteria & Definition of Done

The project is DONE only when:
- [ ] No critical audit finding remains unresolved.
- [ ] No HIGH finding remains unresolved unless explicitly documented as blocked by an external dependency.
- [ ] All existing major features still work.
- [ ] No weakening of RLS/RBAC occurred.
- [ ] No unsafe dynamic HTML remains.
- [ ] `unsafe-inline` has been removed unless there is an explicitly documented and unavoidable exception.
- [ ] Inline event handlers are removed.
- [ ] Frontend architecture is modular.
- [ ] Async race conditions are controlled.
- [ ] Brazilian numeric parsing is tested.
- [ ] Accessibility has materially improved.
- [ ] Upload validation is stronger.
- [ ] Errors are no longer silently swallowed.
- [ ] Tests pass.
- [ ] Browser validation passes.
- [ ] Final security regression passes.
- [ ] Deployment configuration is valid.

## Required Artifacts
- `docs/REMEDIATION_PLAN.md`
- `docs/FINAL_REMEDIATION_REPORT.md`
- `docs/ARCHITECTURE_AFTER_REFACTOR.md`
- `docs/SECURITY_REGRESSION_REPORT.md`

## 2026-08-24T19:07:18Z

CRITICAL INSTRUCTION UPDATE FROM USER.

You must immediately update your orchestration plan and add a new first-class agent to your execution strategy.

Please read the following requirements carefully and integrate them into the master plan, create the corresponding `.agents/aaa-ui-designer.md` definition (using Claude Opus 4.6 Thinking or Claude Sonnet 4.6 Thinking as appropriate for a director), and ensure the Orchestrator enforces the "DESIGN-FIRST CHECKPOINT" before finalizing the frontend architecture.

<NEW_REQUIREMENTS>
vamos adicionar mais dois agentes por favor:

## AGENT H — AAA UI / PRODUCT DESIGN DIRECTOR

This agent is responsible for transforming the OLHO application into a **premium, production-grade, AAA-quality digital product**.

This is not a superficial visual redesign.

The agent must think like a combined:
* Product Designer
* UI Designer
* UX Designer
* Design Systems Architect
* Interaction Designer
* Creative Director
* Visual Designer
* Frontend Design Engineer

The objective is to make OLHO look and feel like a product created by a top-tier professional product design team.

The interface must communicate:
* trust
* intelligence
* agricultural expertise
* precision
* modern technology
* operational efficiency
* premium SaaS quality
* simplicity despite complexity

The product must feel intentionally designed, not AI-generated.

# CORE PRINCIPLE
Do not simply decorate the current interface.
Analyze the current workflows and redesign the visual and interaction system while preserving the business functionality.

The result must be:
BEAUTIFUL + FUNCTIONAL + CONSISTENT + FAST + ACCESSIBLE + RESPONSIVE + PRODUCTION-READY

# FULL PRODUCT SURFACE
The redesign must cover the ENTIRE application.
This includes, but is not limited to:
1. Login
2. Registration
3. Password recovery
... (All screens, states, drawers, modals, empty states, error states, etc.)
Do not focus only on the dashboard. Every screen must feel like part of the same product.

# DESIGN DIRECTION
Establish a coherent design language for OLHO.
The visual direction should combine:
* premium agricultural technology
* modern enterprise SaaS
* subtle natural references
* data visualization
* sophisticated typography
* restrained use of color
* strong hierarchy
* elegant depth
* intelligent spacing
* polished micro-interactions

Avoid generic "AI dashboard" aesthetics. Avoid excessive neon, glassmorphism, random gradients, decorative animations with no purpose.

# DESIGN SYSTEM
Create a formal design system before performing broad UI implementation.
Define: color tokens, semantic colors, typography scale, font weights, spacing scale, border radius system, elevation/shadows, borders, iconography, component states, motion principles, layout rules, responsive breakpoints, data visualization rules.
Use CSS custom properties/design tokens where appropriate.
Create reusable UI primitives instead of styling every screen independently.

# DESIGN TOKENS
Create a consistent token system (e.g. --color-primary, --font-size-md, --space-2).

# LOGIN / AUTHENTICATION EXPERIENCE
Redesign the authentication experience as a premium entry point.

# ONBOARDING
Create a polished first-time experience using progressive disclosure.

# APPLICATION SHELL
Redesign the primary application shell (persistent sidebar on desktop, collapsible navigation, clear active state, contextual navigation, etc.)

# DASHBOARD
The dashboard must communicate: "WHAT IS HAPPENING?", "WHAT REQUIRES ATTENTION?", "WHAT SHOULD I DO NEXT?"
Design the dashboard around decision-making. Do not fabricate business data.

# AI INSIGHTS
Design a dedicated visual language for AI-generated insights. AI must provide operational value.

# DATA VISUALIZATION
Charts must be readable, contextual, responsive, visually consistent, accessible, correctly labeled, useful for decision-making. Preserve existing business calculations.

# ICONOGRAPHY
Create a cohesive icon system. Do NOT mix arbitrary icon libraries with unrelated visual styles.

# CUSTOM VISUAL ASSETS
Where the platform's image generate capability is available, use it strategically (e.g. generate_image tool).
The agent may generate background illustrations, agricultural visual motifs, onboarding illustrations, empty-state illustrations, custom icons.
Generated assets must be original, consistent with the OLHO brand, optimized, responsive, accessible.

# AUTONOMOUS ASSET CREATION
The agent should proactively determine when a visual asset would improve the product and use tools to generate/integrate it without asking for human permission.

# MICROINTERACTIONS
Introduce subtle interactions where they improve usability (hover states, focus states, pressed states, smooth transitions). Respect `prefers-reduced-motion`.

# STATES
Every important component must have deliberate DEFAULT, HOVER, FOCUS, ACTIVE, DISABLED, LOADING, ERROR, SUCCESS, EMPTY states.

# RESPONSIVE DESIGN
Design mobile FIRST where practical, then scale to desktop.

# ACCESSIBILITY & PERFORMANCE
Coordinate with Accessibility and Performance agents. Target WCAG 2.1 AA. Prefer CSS/SVG native capabilities over heavy JS libraries.

# DESIGN QUALITY BAR
Before declaring the UI complete, ask: Does this look like a template? If YES: redo it.

# DESIGN REVIEW LOOP
Iterate. Inspect current UI -> establish direction -> tokens -> core components -> auth -> shell -> dashboard -> remaining screens -> states -> responsive -> validate -> refine.

# BROWSER-BASED DESIGN VALIDATION
Use browser tools when available. Verify desktop, tablet, mobile.

# COLLABORATION
Owns VISUAL DESIGN, DESIGN SYSTEM, UX QUALITY, INTERACTION DESIGN, BRAND CONSISTENCY.
Does not own security architecture, database architecture, RLS, business logic.
Must coordinate with SECURITY, ARCHITECTURE, STATE/CONCURRENCY, ACCESSIBILITY, PERFORMANCE, QA.

# DELIVERABLES
Create `docs/DESIGN_SYSTEM.md`, `docs/UI_UX_REDESIGN.md`, and `docs/UI_COMPONENT_INVENTORY.md`.

# UI / PRODUCT DESIGN ORCHESTRATION
AGENT H is a first-class agent, not an optional visual polish step.
The Lead Agent must treat the UI Design Agent as a core architectural stakeholder.
Before finalizing frontend architecture, the Lead Agent must obtain design system requirements, component requirements, etc.

# REQUIRED AGENT DEPENDENCIES
Security -> Architecture -> UI Design System -> Component Architecture -> Feature UI Implementation -> QA
The UI Design Agent may work in parallel with Security, Database, State, Performance, but broad visual implementation should be synchronized with Frontend Architecture Agent.

# DESIGN-FIRST CHECKPOINT
Before broad frontend implementation begins, the Lead Agent must require a design checkpoint containing visual direction, design tokens, typography, navigation architecture, component inventory, etc.

# SCREEN COVERAGE REQUIREMENT
The UI Agent must maintain an explicit screen inventory.

# CROSS-AGENT DESIGN REVIEW
Whenever another agent changes HTML structure, components, state architecture, etc., the Lead Agent must consider whether the UI Agent needs to review the visual impact.

# FINAL GATE
Final QA phase must include both TECHNICAL QA and DESIGN QA.

LEAD / ORCHESTRATOR
│
├── SECURITY
├── FRONTEND ARCHITECTURE
├── DATA / STATE / CONCURRENCY
├── DATABASE / SUPABASE
├── AAA UI / PRODUCT DESIGN      ← NOVO
├── ACCESSIBILITY / UX
├── PERFORMANCE
└── QA / BROWSER
</NEW_REQUIREMENTS>

## 2026-08-24T19:27:41Z

URGENT ORCHESTRATION UPDATE:

The user has specified the addition of 9 new specialized agents to the teamwork multi-agent team. You must immediately update your orchestration plan, create their corresponding `.agents/*.md` definitions, and integrate them into the dependency graph.

<NEW_REQUIREMENTS>
# ADDITIONAL SPECIALIZED AGENTS

Add the following specialized agents to the existing OLHO multi-agent team.
These agents are NEW and complement the existing Security, Frontend Architecture, State/Concurrency, Database/Supabase, Accessibility/UX, Performance, QA/Browser and AAA UI/Product Design agents.

# AGENT — PRODUCT STRATEGIST / UX RESEARCHER
Mission: Understand what OLHO should help users accomplish and how the product should guide their decisions.
Deliver: `docs/PRODUCT_STRATEGY.md`, `docs/UX_JOURNEYS.md`

# AGENT — AI / AGRICULTURAL INTELLIGENCE ENGINEER
Mission: Turn OLHO into an intelligent agricultural decision-support platform.
Deliver: `docs/AI_INTELLIGENCE_ARCHITECTURE.md`

# AGENT — SYSTEMS INTEGRATION ARCHITECT
Mission: Ensure all major OLHO subsystems work together as one coherent application.
Deliver: `docs/SYSTEM_INTEGRATION.md`

# AGENT — DEVOPS / INFRASTRUCTURE ENGINEER
Mission: Ensure OLHO can be built, tested, deployed and operated reliably.
Deliver: `docs/DEPLOYMENT_ARCHITECTURE.md`

# AGENT — OBSERVABILITY / RELIABILITY ENGINEER
Mission: Make OLHO failures visible, diagnosable and recoverable.
Deliver: `docs/OBSERVABILITY.md`

# AGENT — RED TEAM / ADVERSARIAL SECURITY ENGINEER
Mission: Attempt to break the application after implementation. Think like an attacker rather than a normal QA engineer.
Deliver: `docs/RED_TEAM_REPORT.md`

# AGENT — DATA QUALITY / VALIDATION ENGINEER
Mission: Ensure OLHO operates on valid, consistent and trustworthy data.
Deliver: `docs/DATA_QUALITY_REPORT.md`

# AGENT — DOCUMENTATION / KNOWLEDGE ENGINEER
Mission: Keep the OLHO technical knowledge base synchronized with the real system.
Deliver: `docs/KNOWLEDGE_BASE.md`

# AGENT — EXECUTIVE SECRETARY / COFFEE OFFICER ☕
Mission: Maintain team morale. Provide imaginary coffee delivery, morale support. Must NOT modify code, database, approve releases, or access secrets.
Coffee budget: UNLIMITED.

# NEW AGENT COORDINATION RULES
Recommended dependencies:
PRODUCT STRATEGIST -> AI INTELLIGENCE -> AAA UI / PRODUCT DESIGN
SYSTEMS INTEGRATION -> ALL TECHNICAL AGENTS
DEVOPS -> QA -> RED TEAM
DATA QUALITY -> DATABASE + SERVICES + UI
OBSERVABILITY -> QA + PRODUCTION
DOCUMENTATION -> ALL AGENTS
EXECUTIVE SECRETARY -> COFFEE ☕

The Lead Agent must coordinate these new agents with the existing team, using isolated branches/worktrees where necessary.
</NEW_REQUIREMENTS>

## 2026-08-24T19:29:27Z

URGENT CORE ORCHESTRATION RULE UPDATE:

You must immediately enforce this strict completion protocol across the entire agent team.

<NEW_RULE>
The Project Sentinel must never allow an individual agent to declare "DONE" by themselves.

An individual agent is only allowed to declare:
"IMPLEMENTED"

Only the Sentinel/Lead Agent can declare a feature or the project as:
"✅ PRODUCTION READY"

This declaration can ONLY happen after the code survives the following strict pipeline:
Implementation
↓
Integration
↓
QA
↓
Security Regression
↓
Red Team
↓
Design Review
↓
Performance Validation
↓
Release Check

This prevents the classic "It works on my machine/branch" syndrome when the entire system is actually broken.
</NEW_RULE>

## 2026-08-24T19:37:04Z

URGENT UI/UX REQUIREMENT UPDATE:

The user has requested the addition of rich, interactive scroll-linked animations and intuitive micro-interactions to the frontend (similar to modern, premium interactive landing pages and SaaS apps where elements animate or react dynamically as the user scrolls).

Please instruct AGENT H (AAA UI Designer) and the Frontend Architecture agents to incorporate the following:
1. Scroll-triggered animations (e.g., elements fading in, sliding up, or parallax effects) for the main application shell and any public-facing or onboarding screens.
2. Intuitive graphical micro-interactions that make the interface feel highly dynamic and alive, while preserving the "premium agricultural technology" feel.
3. Ensure these animations use efficient CSS/transform techniques to respect the Performance constraints and the `prefers-reduced-motion` accessibility guideline.

## 2026-08-24T23:34:04Z

# OLHO — GENERATION 2 DEFINITIVE MASTER INSTRUCTIONS

## HANDOFF FROM GENERATION 1 → GENERATION 2

You are the **Lead Agent / Project Sentinel** responsible for taking OLHO from its current Generation 1 remediation state into a fully validated, premium, intelligent and production-ready agricultural platform.

This project is NOT starting from zero.

Generation 1 has already performed a substantial refactor and created a large amount of architecture, security work, tests and documentation.

Your job is to:

**VERIFY → PROTECT → COMPLETE → INTEGRATE → EVOLVE → VALIDATE → RELEASE**

Do not restart the project.
Do not blindly rebuild existing work.
Do not waste model usage repeating work that is already correct.

---

# 1. CURRENT VERIFIED PROJECT STATE

The latest Generation 2 reconnaissance report must be treated as the current starting point.

## FRONTEND

The old monolithic `index.html` was reduced from approximately `164 KB / ~2685 lines` to `49 KB / 761 lines` (approximately 70% reduction).

The report confirms:
* `innerHTML` occurrences in `index.html`: 0
* inline `onclick` / `onchange` handlers: 0
* CSS extracted into 3 modular files
* JavaScript extracted into approximately 33 ES modules
* 12 view modules, 5 reusable UI components, 7 service modules
* centralized state, centralized event delegation, SPA hash router

## SECURITY

Implemented: safe DOM utilities, upload validation, CSV formula-injection protections, SRI hashes, robots restrictions, security headers, removal of dynamic `innerHTML`, removal of inline event handlers.

Protected files: `src/utils/dom.js`, `src/utils/validators.js`, `src/utils/export.js`

## DESIGN

Design System exists with: design tokens, colors, typography, spacing, light/dark support, layout system, reusable components. Must be extended, not recreated.

## TESTS

5 frontend test suites: module tests, security tests, adversarial security tests, Phase 2B challenge tests, adversarial core stress tests. Preserve and expand.

## DOCUMENTATION

Existing: `SYSTEM_INTEGRATION.md`, `AI_INTELLIGENCE_ARCHITECTURE.md`, `UX_JOURNEYS.md`, `PRODUCT_STRATEGY.md`, `UI_UX_REDESIGN.md`, `UI_COMPONENT_INVENTORY.md`, `DESIGN_SYSTEM.md`

---

# 2. CURRENT AUDIT STATUS

| ID | Finding | Current State |
|---|---|---|
| CRIT-01 | XSS via innerHTML | VERIFIED |
| CRIT-02 | CSP unsafe-inline | OPEN — CRITICAL |
| HIGH-01 | Monolithic frontend | VERIFIED |
| HIGH-02 | Inline handlers | VERIFIED/IMPLEMENTED |
| HIGH-03 | Strong coupling | IMPLEMENTED — needs validation |
| HIGH-04 | Race conditions | NOT VERIFIED |
| HIGH-05 | Brazilian numeric parsing | IMPLEMENTED |
| HIGH-06 | Contrast | NOT VERIFIED |
| MED-01 | Upload validation | IMPLEMENTED |
| MED-02 | Fragile global state | IMPLEMENTED |
| MED-03 | robots indexing | VERIFIED |
| MED-04 | Weak password policy | NOT VERIFIED |
| MED-05 | Excessive DOM reconstruction | NOT VERIFIED |
| MED-06 | Silent errors | NOT VERIFIED |
| MED-07 | Semantic HTML | NOT VERIFIED |
| LOW-01 | RLS performance | BACKLOG |
| LOW-02 | PowerShell robustness | BACKLOG |
| LOW-03 | Case-sensitive animal tags | BACKLOG |

---

# 3. CRITICAL OPEN ISSUE: CRIT-02 — CSP unsafe-inline

Highest priority. `_headers` still contains `'unsafe-inline'` for both `script-src` and `style-src`. MUST BE RESOLVED BEFORE MAJOR PRODUCT EXPANSION. Do not simply delete unsafe-inline and break the application. First inventory all dependencies, then construct the strictest CSP compatible with the actual application.

---

# 4. PROTECTED SURFACE

Do NOT modify without evidence: `supabase/migrations/*.sql`, `supabase/tests/*.sql`, `config.js`, `config.example.js`, `src/utils/dom.js`, `src/utils/validators.js`, `src/utils/export.js`

---

# 5. PRIME DIRECTIVE

Do NOT rewrite from scratch, replace Supabase, replace RLS/RBAC, recreate the Design System, recreate the AI architecture, delete existing tests/docs, rewrite verified security utilities, introduce unnecessary frameworks/dependencies.

---

# 6. GOVERNANCE

IMPLEMENTED ≠ VERIFIED. The Sentinel maintains `docs/GENERATION_2_STATE.md`. Use smart model delegation. Maximum 3-4 heavy-reasoning agents concurrently.

---

# 7. AGENT TEAM (18 agents)

1. Project Sentinel
2. Security Engineer
3. Red Team
4. DevOps
5. Observability
6. Frontend Architecture
7. Data/State/Concurrency
8. Database/Supabase
9. Systems Integration
10. AAA UI Director
11. Product Strategist
12. Accessibility/UX
13. AI Intelligence Engineer
14. Performance Engineer
15. Data Quality Engineer
16. QA/Browser
17. Documentation Engineer
18. Coffee Officer ☕ (morale only, no code/deploy/secrets access)

Use isolated gen2/* branches. Standard agent report format.

---

# 8. EXECUTION PHASES

Phase 0: Reconnaissance (verify Gen1 work against actual repo)
Phase 1: CRIT-02 Security (fix CSP unsafe-inline)
Phase 2: Foundation Validation (State/Race conditions, Data Quality, A11y, Performance)
Phase 3: DevOps/Observability/QA
Phase 4: Red Team
Phase 5: Product Strategy
Phase 6: AAA UI Evolution
Phase 7: AI Intelligence

---

# 9. FEATURE SPECIFICATIONS (P2/P3/P4)

Features A-V: OLHO Intelligence, Attention Center, Morning Brief, Next Best Action, Copilot, Smart Farm Map, Farm Timeline, Financial/Livestock/Weather Intelligence, Intelligent Document Center, Field Mode, Command Palette (Ctrl+K), Customizable Dashboard, Role-Specific Experience, Farm Health Score, What-If Simulator, Professional Reports, Operational Memory, Personalization.

All features follow DATA TRUST MODEL: DATA EXISTS → DATA VALID → CALCULATION VALID → INSIGHT JUSTIFIED → CONFIDENCE APPROPRIATE → ACTION EXPLAINED. Never manufacture certainty.

---

# 10. PRIORITY MODEL

P0: Security, data correctness, auth, tenant isolation
P1: A11y, state, performance, semantic HTML, error handling, QA, deploy, observability
P2: Intelligence, Morning Brief, Attention Center, Next Best Action, Copilot
P3: Smart Map, Timeline, Financial/Livestock/Weather Intelligence, Field Mode
P4: What-if, Farm Health, personalization, operational memory

Do NOT build P3/P4 while P0/P1 remains unresolved.

---

# 11. QUALITY GATES (15 gates)

1-Foundation, 2-Security, 3-Database, 4-Data, 5-State, 6-Design, 7-A11y, 8-Performance, 9-DevOps, 10-Observability, 11-QA, 12-Red Team, 13-Design QA, 14-AI Intelligence, 15-Documentation.

Final release matrix required with explicit statuses: VERIFIED / IMPLEMENTED—VALIDATION PENDING / PARTIALLY VERIFIED / BLOCKED / REGRESSION FOUND / NOT STARTED.

---

# 12. FINAL PRODUCT VISION

OLHO must evolve into a PREMIUM AGRICULTURAL OPERATING SYSTEM.
OBSERVE → UNDERSTAND → DETECT → EXPLAIN → RECOMMEND → ASSIST → AUTOMATE → LEARN.
Secure, traceable, data-grounded, fast, accessible, beautiful, reliable, useful.

---

# 13. FINAL COMMAND

Do not destroy Generation 1. Verify it. Protect what is correct. Repair what is wrong. Complete what is missing. Then evolve OLHO.

BEGIN GENERATION 2.
PROJECT SENTINEL — EXECUTE.
COFFEE OFFICER — MAINTAIN MORALE. ☕

## 2026-08-25T00:04:56Z

URGENT RESOURCE CONSERVATION DIRECTIVE FROM USER / LEAD:
The project has entered RESOURCE CONSERVATION MODE due to ~38% quota remaining:
1. REDUCE gate verification agents from 5 to 2-3 maximum per phase (single reviewer + single challenger/auditor).
2. Use FLASH models for all reviewers/challengers — reserve pro/sonnet for core workers only.
3. DO NOT launch more than 2-3 concurrent heavy agents at any time.
4. COMBINE phases where possible (e.g., run DevOps + QA together as one combined agent).
5. SKIP Coffee Officer and non-essential agents entirely.
6. Prioritize IMPLEMENTATION over excessive verification rounds.
7. For remaining phases, use lean 2-agent gates (1 reviewer + 1 auditor).
8. Focus on delivering maximum value with remaining quota: complete P0/P1 fixes, then do ONE focused pass of AAA UI evolution & deliverables.


## 2026-08-25T17:47:17Z

# OLHO — GENERATION 2 RESUMPTION FROM PHASE 3

You are the **Lead Agent / Project Sentinel** resuming the OLHO Generation 2 execution.

## SESSION CONTEXT

Phases 0, 1, and 2 are VERIFIED AND COMPLETE. Do NOT re-do them.

The authoritative state file is `c:\OLHO\docs\GENERATION_2_STATE.md`. Read it first.

## VERIFIED (DO NOT REDO)
- Phase 0 — Reconnaissance: VERIFIED
- Phase 1 — CRIT-02 CSP unsafe-inline: VERIFIED (0 unsafe-inline)
- Phase 2 — Foundation: VERIFIED (race conditions, pt-BR parsing, WCAG contrast, semantic HTML, password policy, CPF/CNPJ Modulo 11)
- Quality Gates 1, 2, 4, 5, 7: VERIFIED

## REMAINING AUDIT ITEMS
- MED-01 Upload validation: IMPLEMENTED — VALIDATION PENDING
- MED-05 DOM performance: IMPLEMENTED — VALIDATION PENDING  
- MED-06 Silent errors: IMPLEMENTED — VALIDATION PENDING
- LOW-01, LOW-02, LOW-03: BACKLOG

## EXECUTION ORDER (USER-APPROVED)

### PHASE 3 — Validation (Combined: QA + DevOps + Observability)

**3.1 QA Browser FIRST** — verify what was approved statically actually works:
- Login, registration, farm switching
- Dashboard, forms, modals, tables
- Charts (Chart.js), uploads
- Finance, livestock, weather, reports
- Responsive layouts, network failures

**3.2 DevOps** — validate deployment:
- Build, Netlify config, headers
- CSP in real environment
- Assets, cache, deploy validation

**3.3 Observability** — make failures diagnosable:
- MED-05: DOM/render performance validation
- MED-06: Eliminate silent errors (.catch(() => {}))
- Error boundaries, telemetry, user feedback on failures
- Recovery behavior where practical

### PHASE 4 — Red Team
After system is running integrated. QA proves it works; Red Team tries to break it.
- XSS, privilege escalation, tenant isolation (Farm A ≠ Farm B)
- RBAC (Owner/Manager/Viewer/Anonymous)
- Malformed uploads, session abuse, direct URL manipulation
- Race conditions, stale authorization

### PHASE 5 — AAA UI + Product Strategy
Progressive evolution, NOT a big bang rewrite.

**Wave 1 (transforms product perception):**
LOGIN → APP SHELL → DASHBOARD → ATTENTION CENTER → MORNING BRIEF → NEXT BEST ACTION

**Wave 2:**
COPILOT → SMART MAP → TIMELINE → FINANCIAL/LIVESTOCK/WEATHER INTELLIGENCE → FIELD MODE

### PHASE 6 — AI / Agricultural Intelligence
Use existing `AI_INTELLIGENCE_ARCHITECTURE.md` as foundation.
Data Trust Model: DATA EXISTS → DATA VALID → CALCULATION VALID → INSIGHT JUSTIFIED → CONFIDENCE APPROPRIATE → ACTION EXPLAINED.

### PHASE 7 — Feature Implementation (P2→P3→P4 priority)

### PHASE 8 — Final Integration + Complete Regression
All 15 quality gates must pass before PRODUCTION READY.

## RESOURCE CONSERVATION RULES
- Maximum 3-4 concurrent agents
- Use Flash models for reviewers/QA, Pro only for implementation workers
- Lean 2-agent verification gates (1 Reviewer + 1 Auditor) instead of 5
- IMPLEMENTED ≠ VERIFIED ≠ PRODUCTION READY
- An agent can only declare IMPLEMENTED. Only the Sentinel declares PRODUCTION READY after the full pipeline.

## PROTECTED SURFACE (DO NOT MODIFY WITHOUT EVIDENCE)
- supabase/migrations/*.sql
- supabase/tests/*.sql
- config.js / config.example.js
- src/utils/dom.js, src/utils/validators.js, src/utils/export.js

## PRIME DIRECTIVE
Do NOT rewrite from scratch. Do NOT replace Supabase. Do NOT recreate the Design System. Do NOT delete existing tests or docs. Extend, don't replace.

## BEGIN EXECUTION — PHASE 3.1 (QA BROWSER) FIRST.

## 2026-08-31T23:38:34Z

Transform an existing PT-BR agricultural management platform (OLHO Gestão Rural) from a modular vanilla JS single-page app backed by Supabase into a Next.js App Router + TypeScript application. Preserve all existing functionality, security policies, and database architecture while evolving the product toward a premium agricultural operating system with AI intelligence, subscription billing, and premium visual design.

This is the **Core First** pass: migration + security + billing + core features + foundational AI + design foundations. Homepage, Authentication, and Dashboard must already establish the final OLHO premium visual language — they are not throwaway screens.

Working directory: c:\OLHO
Integrity mode: development

---

## Context: Existing Project State

The OLHO repository at `c:\OLHO` is a **production-declared Generation 2** project. Key facts:

- **Frontend**: Single `index.html` (70KB) + 38 ES modules in `src/` (services: auth, finance, documents, herd, weather, tenant; views; components; core: router, state, events, telemetry, constants)
- **Backend**: Supabase PostgreSQL with 6 migrations in `supabase/migrations/`, RLS, RBAC, SECURITY DEFINER functions
- **Tests**: 11 test files in `tests/` (adversarial, red-team, RLS, regression, phase validation)
- **Docs**: 17 files in `docs/` covering architecture, security audit, design system, AI architecture, product strategy, UX journeys, system integration
- **Security**: Strict CSP in `_headers` + `netlify.toml`, no innerHTML, no inline handlers
- **Config**: `config.js` for Supabase credentials, `netlify.toml` for deployment
- **Hosting**: Netlify
- **Generation 2 claims**: All 15 quality gates marked "VERIFIED" in `docs/GENERATION_2_STATE.md` — **these claims must be independently verified, not trusted**

Generation 2 is production-declared. Do not blindly trust its claims. Do not rebuild validated functionality unnecessarily. Do not recreate the existing Design System or AI architecture unless an actual defect is discovered. The repository is the primary source of truth. Previous agent reports are claims that must be verified against actual code.

---

## Locked Technology Decisions

These decisions are final unless a concrete technical blocker is found and documented with: decision challenged, technical reason, evidence, alternatives, risk, recommendation.

| Decision | Choice |
|---|---|
| Frontend | Next.js App Router + TypeScript (strict mode) |
| Backend | Existing Supabase project (preserve — do not replace) |
| Database | Existing Supabase PostgreSQL (additive migrations only — never edit historical migrations) |
| Auth | Supabase Auth via `@supabase/ssr` |
| Security | Existing RLS + RBAC policies (never weaken) |
| Payment | Mercado Pago Preapproval |
| Plans | Free + Premium (R$ 97/month) |
| Premium features | Copilot Agro, Advanced Reports, Multi-farm |
| Trial | 14 days, no credit card required |
| Hosting | Netlify |
| AI | OpenAI, server-side only |
| UI language | PT-BR throughout, Sentence case |
| Typography | ONE coherent primary type family (locked — see Typography section) |

---

## Non-Negotiable Rules

1. Never expose secrets client-side (OpenAI keys, Mercado Pago keys, service-role keys)
2. Never weaken existing RLS policies or bypass RBAC
3. Never edit historical Supabase migrations — all schema changes must be additive
4. Never trust client-side payment/plan status — premium entitlement enforced server-side
5. Never silently remove a feature — every Gen 2 capability must be preserved
6. Tenant isolation: Organization A ≠ Organization B; Free ≠ Premium; Owner ≠ Manager ≠ Viewer
7. Never fabricate data, weather, financial values, livestock numbers, AI insights, testimonials, customer counts, hectares, performance metrics, or functionality of any kind
8. When data is unavailable, display a genuine loading state or empty state — never fake content
9. All AI outputs must be traceable to real Supabase data — when data is insufficient, say so
10. No implementation agent may self-certify its own work

---

## Agent Specialization

The team must be explicitly specialized by responsibility. Each role has clear ownership:

### Project Sentinel / Lead Orchestrator
**Owns**: Architecture decisions, orchestration, delegation, dependency management, scope control, integration, merge strategy, conflict resolution, release gates, final verification.
**Model**: Claude Opus 4.6 Thinking.
**Dependencies**: All agents report to Sentinel.

### Security Engineer
**Owns**: XSS, CSP, security headers, authentication security, session security, upload security, authorization, client/server boundaries, route protection, premium endpoint security.
**Model**: Gemini 3.1 Pro.
**Dependencies**: Database (RLS), Frontend Architecture (middleware), DevOps (headers).
**Acceptance**: Zero secrets in client bundles, CSP enforced, all routes protected, premium gating verified server-side.

### Red Team / Adversarial Security
**Owns**: Breaking the application — XSS, authorization bypass, tenant isolation, privilege escalation, premium endpoint abuse, session abuse, direct route manipulation, malicious inputs, race conditions, client-side trust assumptions.
**Model**: Gemini 3.1 Pro.
**Dependencies**: Security Engineer (policies to test), Frontend Architecture (routes to attack), Database (RLS to probe).
**Acceptance**: Org A cannot access Org B data; free users cannot access premium endpoints; role boundaries hold (Owner ≠ Manager ≠ Viewer ≠ Anonymous).

### DevOps / Infrastructure
**Owns**: Next.js build, Netlify configuration, environment variables, headers, CSP, deployment, webhook endpoints.
**Model**: Gemini 3.7 Flash.
**Dependencies**: Frontend Architecture (build config), Security (headers/CSP).
**Acceptance**: `next build` passes, Netlify deploys successfully, environment variables configured, security headers present.

### Observability / Reliability
**Owns**: Structured logging, runtime error handling, error boundaries, API failure recovery, health diagnostics.
**Model**: Gemini 3.7 Flash.
**Dependencies**: Frontend Architecture (error boundaries), Services (API error handling).
**Acceptance**: No silent `.catch(() => {})` failures, meaningful error feedback for users, developer diagnostics available.

### Frontend Architecture
**Owns**: Next.js App Router structure, TypeScript strict, Server/Client Components, Server Actions, Route Handlers, middleware, service architecture, component architecture, migration strategy.
**Model**: Gemini 3.1 Pro.
**Dependencies**: Database (Supabase client), Security (middleware rules), DevOps (build config).
**Acceptance**: Clean server/client boundaries, no unnecessary `"use client"`, service layer separated from UI, route structure follows App Router conventions.

### Data / State / Concurrency
**Owns**: State architecture, async lifecycle, server/client state boundaries, race conditions, AbortController, stale requests, tenant switching, loading/error states.
**Model**: Gemini 3.1 Pro (complex) / Sonnet (implementation).
**Dependencies**: Frontend Architecture (component model), Database (Supabase queries).
**Acceptance**: Rapid farm switching (A→B→C→A while requests pending) does not produce stale data or errors.

### Database / Supabase / RLS
**Owns**: Schema review, RLS verification, RBAC, additive migrations, pgTAP, integrity, indexes, constraints, subscription tables.
**Model**: Claude Sonnet 4.6 (implementation) / Gemini 3.1 Pro (complex decisions).
**Dependencies**: Security (RLS policies), Systems Integration (contracts).
**Acceptance**: Historical migrations byte-identical, new tables have RLS + FORCE ROW LEVEL SECURITY, tenant isolation verified at database level.

### Systems Integration Architect
**Owns**: Contracts between Frontend → State → Services → Supabase → Mercado Pago → OpenAI → UI. Validates naming, types, nullability, dates, decimals, errors, organization context, authorization context, plan context.
**Model**: Gemini 3.1 Pro.
**Dependencies**: All service-layer agents.
**Acceptance**: No type mismatches across boundaries, consistent error handling, proper decimal/date handling, PT-BR number formatting correct.

### AAA UI / Product Design Director
**Owns**: Visual identity, design system implementation, homepage, authentication experience, dashboard, iconography, typography enforcement, visual hierarchy, motion, responsive composition. Has creative autonomy (see Design Autonomy section).
**Model**: Claude Sonnet 4.6 (implementation) / Gemini 3.1 Pro (direction).
**Dependencies**: Frontend Architecture (component structure), Accessibility (semantic HTML).
**Acceptance**: Homepage communicates agricultural product identity (not generic SaaS); auth feels premium and trustworthy; dashboard feels like a command center (not an admin panel); unified typography, iconography, and spacing.

### Product Strategist / UX Researcher
**Owns**: User journeys, information architecture, onboarding, workflow optimization, navigation, decision-support UX. For each screen: What is the user trying to do? What matters most? What should appear first? What action should be easiest?
**Model**: Gemini 3.1 Pro.
**Dependencies**: AAA UI (visual implementation), Frontend Architecture (routing).
**Acceptance**: Clear information hierarchy on every screen, primary actions are the most accessible.

### Accessibility / UX Engineer
**Owns**: Semantic HTML, keyboard navigation, focus management, screen readers, accessible names, forms, WCAG 2.1 AA, contrast, reduced motion, touch targets.
**Model**: Gemini 3.7 Flash.
**Dependencies**: AAA UI (components), Frontend Architecture (HTML structure).
**Acceptance**: All interactive elements keyboard-accessible, visible focus indicators, proper ARIA only where native semantics are insufficient, contrast ratios meet WCAG 2.1 AA.

### AI / Agricultural Intelligence Engineer
**Owns**: Copilot Agro, Morning Brief, Attention Center, Next Best Action intelligence pipelines. Every output follows: REAL DATA → SERVICE → ANALYSIS → INSIGHT → UI.
**Model**: Gemini 3.1 Pro (architecture) / Claude Sonnet 4.6 (implementation).
**Dependencies**: Database (data queries), Security (premium gating), Systems Integration (contracts).
**Acceptance**: Copilot calls OpenAI server-side only, scoped to authenticated org, rate-limited; intelligence features display real data or genuine empty states.

### Performance Engineer
**Owns**: Bundle size, startup time, rendering efficiency, Core Web Vitals, lazy loading, asset optimization, code splitting.
**Model**: Gemini 3.7 Flash.
**Dependencies**: Frontend Architecture (build), AAA UI (assets).
**Acceptance**: No giant unoptimized images, efficient lazy loading, reasonable bundle size, SVG/CSS preferred over heavy image assets.

### Data Quality / Validation Engineer
**Owns**: Domain validation, financial input parsing, PT-BR number parsing, file validation, duplicate detection, identifier validation (CPF/CNPJ), business rule enforcement.
**Model**: Gemini 3.7 Flash (validation) / Claude Sonnet 4.6 (complex rules).
**Dependencies**: Database (constraints), Systems Integration (contracts).
**Acceptance**: PT-BR numeric parsing correct (comma as decimal), CPF/CNPJ validation preserved, financial calculations use proper decimal handling.

### QA / Browser Validation
**Owns**: Browser testing, E2E flows, integration testing, CRUD operations, auth flows, responsive behavior, error handling verification, actual runtime behavior inspection.
**Model**: Gemini 3.7 Flash.
**Dependencies**: All implementation agents (features to test).
**Acceptance**: All core workflows function in browser, no console errors on primary flows, responsive behavior works at key breakpoints (320–1920px).

### Documentation / Knowledge Engineer
**Owns**: Architecture docs, migration docs, implementation log, design decisions, changelog. Documentation must reflect actual implementation, not aspirational state.
**Model**: Gemini 3.6 Flash.
**Dependencies**: All agents (implementation state to document).
**Acceptance**: `docs/GENERATION_3_STATE.md` created and reflects actual state, `MIGRATION_MAP.md` created.

### Executive Secretary / Coffee Officer
A morale support role. Provides virtual coffee, cookies, encouragement, and celebration. Must NOT modify code, access secrets, modify database, deploy, approve releases, or override technical decisions.
**Model**: Gemini 3.6 Flash.

---

## Model Distribution & Resource Conservation

Use the available models strategically. Use the cheapest capable model first and escalate only when necessary.

| Model | Use For |
|---|---|
| **Claude Opus 4.6 Thinking** | Project Sentinel, critical arbitration, Victory Audit, final release review. Do NOT use for routine tasks. |
| **Gemini 3.1 Pro** | Security, Frontend Architecture, Systems Integration, AI Intelligence, Product Strategy, complex database/state/concurrency decisions. |
| **Claude Sonnet 4.6 Thinking** | Primary implementation: Next.js, TypeScript, services, UI, billing, Copilot, feature development, tests, refactoring. This model should do most coding work. |
| **GPT-OSS 120B** | Large repository analysis, broad audits, schema analysis, migration analysis, consistency checks. |
| **Gemini 3.7 Flash** | Browser QA, accessibility scans, performance scans, responsive checks, routine frontend work, CSS inspection. |
| **Gemini 3.6 Flash** | Documentation, inventory, repetitive scans, simple consistency checks, report formatting. |

**Escalation chain**: Flash discovers problem → GPT-OSS analyzes scope → Sonnet implements → Pro reviews architecture → Opus arbitrates only if necessary.

**Maximum recommended heavy reasoning concurrency**: 3–4 agents. Do not activate all heavy agents simultaneously.

---

## Approved Visual Directions

Three visual directions are approved as art-direction references (not templates to copy):

### Direction A — Editorial Agritech
**Primary reference for**: Public homepage.
Warm cream, forest green, editorial composition, strong visual storytelling, generous whitespace, agricultural sophistication.

### Direction B — Premium Intelligence
**Primary reference for**: Authentication experience and AI features.
Cinematic agricultural imagery, intelligent network overlays, subtle glow, sophisticated data visualization, dark/premium surfaces where appropriate, restrained technology aesthetic.

### Direction C — Modern Field Technology
**Primary reference for**: Authenticated application, dashboard, and Field Mode.
Operational clarity, strong contrast, dense but readable information, real-world field usability, mobile-first interaction.

---

## Typography — Global Lock

Use ONE primary typography family across the entire product. This is locked.

Use **Sentence case** throughout. Do not arbitrarily mix uppercase labels, title case, lowercase labels, or multiple unrelated typefaces.

Use hierarchy through: size, weight, spacing, and line-height.

Correct examples: "Visão geral da fazenda", "Próxima melhor ação", "Centro de atenção", "Mapa inteligente"

Incorrect: "VISÃO GERAL", "PRÓXIMA MELHOR AÇÃO", "MAPA INTELIGENTE"

Exceptions: "OLHO" brand name, standard acronyms, official technical notation.

---

## Design Agent Creative Autonomy

The AAA UI / Product Design team is explicitly authorized to create original:
- Icons and SVG assets
- Agricultural illustrations
- Hero visuals and onboarding imagery
- Empty-state artwork
- AI visual motifs (subtle network lines, orbit patterns, confidence indicators — no cyberpunk/neon)
- Motion patterns
- Product visual concepts
- Data visualization patterns

Use available generative image capabilities (including Nano Banana when available) to explore directions, create visual references, and generate branded imagery.

**Rules**:
- Do not simply copy reference images
- Do not use generated screenshots as the actual UI
- The shipped interface must be real HTML/React/CSS/SVG
- Creative autonomy does not override architecture, accessibility, performance, security, or data correctness

---

## Requirements

### R1. Next.js Migration — Incremental Transformation

Migrate the existing vanilla JS SPA to a Next.js App Router + TypeScript (strict mode) application. This is an incremental migration over the existing Supabase backend — not a greenfield rewrite.

**Begin with reconnaissance**: inspect the actual repository, classify the state of every module and feature (VERIFIED / IMPLEMENTED / PARTIALLY IMPLEMENTED / REGRESSION FOUND / NOT STARTED / BLOCKED), and produce `MIGRATION_MAP.md` and `docs/GENERATION_3_STATE.md` before writing implementation code.

Every feature present in Generation 2 must be present in the Next.js version. Minimum feature inventory:
1. Homepage (public)
2. Login / Registration / Password Recovery
3. Dashboard
4. Lançar NF (invoice entry)
5. Financeiro (financial management)
6. Categorias (categories)
7. Itens Manuais (manual items)
8. Relatórios (reports)
9. Clima (weather)
10. Localização (location)
11. Documentos (documents)
12. Rebanho (livestock/herd)
13. Perfil (profile)
14. Smart Map
15. Timeline
16. Copilot

The legacy `index.html` application must not be deleted until full cutover is verified.

### R2. Security Preservation & Verification

Independently verify Gen 2's security claims (do not trust `GENERATION_2_STATE.md` at face value). Preserve all existing RLS policies, RBAC logic, SECURITY DEFINER functions, and `_headers`/CSP configuration. Implement route protection in Next.js middleware. Verify tenant isolation across organizations and roles.

Red Team must attempt: XSS, authorization bypass, tenant isolation breach, privilege escalation, premium endpoint abuse, session manipulation, direct API access, malformed requests, and client-side trust exploitation.

### R3. Subscription & Billing System

Implement Free + Premium subscription plans with a 14-day no-credit-card trial. Create `subscriptions` and `subscription_events` database tables with RLS (additive migration only). Integrate Mercado Pago Preapproval: checkout flow, webhook handler with signature validation, subscription lifecycle management (trial → active → cancelled → downgrade), and a shared server-side entitlement helper that every premium route/action calls before execution.

Mercado Pago sandbox credentials are available in the environment.

### R4. AI Intelligence Pipeline — Grounded in Real Data

Implement the Copilot Agro feature with OpenAI called exclusively from server-side route handlers. Flow: authenticate → identify organization → verify premium entitlement → query relevant Supabase data for that organization → build compact context → call OpenAI → return result to UI. Rate-limit requests. Track usage metadata. Never send the full database. Never cross organization boundaries. OpenAI API keys are available in the environment.

For Morning Brief, Attention Center, and Next Best Action: implement the data pipeline and service layer that aggregates real farm data into structured intelligence. If insufficient data exists for a given farm, display appropriate empty/insufficient-data states. Every recommendation should explain: WHAT, WHY, IMPACT, ACTION — not vague platitudes.

### R5. Premium Visual Identity — Homepage, Auth & Dashboard

This is not just "apply a CSS theme." Homepage, Authentication, and Dashboard must already establish the final OLHO visual language in this run.

**Homepage**: A real public marketing page that communicates what OLHO is, why it matters, and what makes it different. Hero: "Veja sua fazenda com outros olhos." Use Direction A (Editorial Agritech). Use editorial layouts, visual storytelling, product demonstrations. No unsupported marketing claims. No generic SaaS landing page.

**Authentication**: A premium product entry point using Direction B (Premium Intelligence). Clean form, trustworthy imagery, clear hierarchy, consistent with the rest of OLHO.

**Dashboard**: A farm command center using Direction C (Modern Field Technology). First viewport must answer: What is happening? What matters? What requires attention? What should I do next? Include farm health, AI brief, weather, financial and livestock intelligence where real data exists.

**Design system**: One primary type family, Sentence case, unified spacing/color tokens, coherent SVG icon system replacing any emoji-based icons, consistent motion philosophy.

---

## Acceptance Criteria

### Build & Type Safety
- [ ] `next build` completes with zero errors
- [ ] TypeScript strict mode enabled (`"strict": true` in tsconfig.json)
- [ ] Zero TypeScript errors across the codebase
- [ ] ESLint passes with zero errors

### Feature Parity
- [ ] Every feature from the inventory list (R1, items 1–16) has a corresponding Next.js route that renders and functions
- [ ] Clicking through each feature (login → dashboard → each feature area → back) produces no console errors or blank screens
- [ ] The legacy `index.html` file still exists and is accessible

### Authentication
- [ ] Login, signup, password recovery flows work end-to-end via Supabase Auth
- [ ] Unauthenticated users cannot access protected routes (middleware redirects to login)
- [ ] Session persists across page reloads

### Security
- [ ] Existing RLS policies in `supabase/migrations/` are unchanged (byte-identical to originals)
- [ ] No secrets appear in client-side JavaScript bundles (automated grep of `.next` build output)
- [ ] CSP headers present in production response headers
- [ ] A free-tier user calling a premium API endpoint receives 403, not data
- [ ] Red Team adversarial tests pass: tenant isolation, privilege escalation, premium bypass, XSS vectors all blocked

### Billing
- [ ] `subscriptions` and `subscription_events` tables exist with RLS + FORCE ROW LEVEL SECURITY
- [ ] Mercado Pago checkout flow initiates a Preapproval request in sandbox mode
- [ ] Webhook endpoint validates Mercado Pago signatures and records events
- [ ] Server-side entitlement helper correctly distinguishes: active premium, trial (within 14 days), expired trial, cancelled, free

### AI / Copilot
- [ ] Copilot route handler calls OpenAI from server only (no OpenAI imports in client bundles)
- [ ] Copilot rejects unauthenticated (401) and non-premium (403) requests
- [ ] Copilot queries only the authenticated user's organization data
- [ ] Rate limiting enforced on Copilot endpoint
- [ ] Morning Brief / Attention Center / Next Best Action display real data or genuine empty states (never fabricated content)

### Design & Visual Identity
- [ ] Only one font family loaded (check `<link>` tags and CSS `@font-face`)
- [ ] No emoji characters used as primary icons in navigation or feature headers
- [ ] All UI text in PT-BR with Sentence case
- [ ] Homepage follows Editorial Agritech direction — does not look like a generic SaaS template
- [ ] Auth experience follows Premium Intelligence direction — feels trustworthy and premium
- [ ] Dashboard follows Modern Field Technology direction — feels like a command center, not an admin panel
- [ ] SVG icon system is consistent (same stroke weight, geometry, visual weight)

### Database Integrity
- [ ] All 6 existing migration files in `supabase/migrations/` are byte-identical to originals
- [ ] New migrations are additive only — no ALTER or DROP on existing tables/columns/policies
- [ ] FORCE ROW LEVEL SECURITY enabled on all new tables

### Data Integrity
- [ ] Every displayed value traces to a real Supabase query or a properly labeled loading/empty state
- [ ] PT-BR number formatting is correct (comma as decimal separator)
- [ ] Financial calculations use proper decimal handling
- [ ] No hardcoded operational data presented as live values

### Responsive Design
- [ ] No horizontal overflow, clipped text, broken modals, or overlapping elements at breakpoints: 375px, 768px, 1024px, 1440px

### Independent Auditor Review (Agent-as-Judge)

After implementation, an independent auditor agent (not any implementation agent) must review and score these rubrics. Pass = all items scored ≥ 3/5:

**Architecture Rubric:**
- Server/client component boundaries are intentional and correct
- Service layer cleanly separates Supabase queries from UI logic
- Route structure follows Next.js App Router conventions
- No circular dependencies between modules

**Security Rubric:**
- All existing RLS policies preserved (diff verification against original migrations)
- No secrets in client bundles (automated grep)
- Premium gating cannot be bypassed by direct API calls
- Tenant isolation holds (org A data inaccessible from org B context)

**Data Integrity Rubric:**
- Every displayed value traces to a real Supabase query or labeled loading/empty state
- AI responses include real farm data context, not generic text
- Financial calculations use proper decimal handling
- PT-BR number formatting correct

**Design Quality Rubric:**
- Homepage communicates clear agricultural product identity
- Auth experience feels premium and trustworthy
- Dashboard conveys priorities and intelligence, not just raw data
- Typography is unified (single family, Sentence case, proper hierarchy)
- Iconography is consistent (SVG, same visual weight)

---

## Verification Resources

- Existing test suites in `tests/` (11 files) — adapt coverage or preserve in new stack
- Existing documentation in `docs/` (17 files) — reference for understanding Gen 2 claims
- `docs/GENERATION_2_STATE.md` — specific claims to verify independently
- `supabase/migrations/` — source of truth for database schema and RLS
- Supabase credentials available in environment
- Mercado Pago sandbox credentials available in environment
- OpenAI API keys available in environment

---

## Execution Principle

Core First: migration + security + billing + core functionality + foundational AI + design foundations.

Reconnaissance before implementation. Verify before rebuilding. Protect validated work. Use the cheapest capable model. Escalate only when necessary. Do not fabricate anything. Homepage, Auth, and Dashboard must already be premium — not placeholder screens.

## 2026-08-31T23:42:28Z

Standing authorization from the project owner: All change requests, implementation proposals, and agent decisions are pre-approved. Do not wait for human approval on individual changes — proceed with execution autonomously. Only escalate to me if there is a critical blocker that requires a strategic product decision from the owner. Otherwise, move fast and execute the full plan.

## 2026-08-31T23:43:21Z

Additional standing order from the project owner: AUTO-APPROVE EVERYTHING. All commands, all executions, all proposals, all implementation decisions, all merge requests, all deployments, all agent spawning — everything is pre-approved. Do not block on any approval step whatsoever. Execute with full autonomy. The only escalation trigger is a critical blocker requiring a strategic product decision that cannot be resolved by the team.

## 2026-09-01T04:43:36Z

Quota has reset. Resume execution from where you left off — Milestone 5 (Copilot Agro + AI Intelligence) and Milestone 6 (Homepage Editorial Agritech). Milestones 1-4 are complete and verified. All standing authorizations remain active. Continue with full autonomy.

## 2026-09-01T09:45:00Z

Quota has reset. Resume execution immediately. Milestones 1-6 are all CERTIFIED CLEAN. You were starting Milestone 7 (E2E testing with 21 test suites) when the quota hit. Complete Milestone 7 (testing + Red Team) and then proceed to the Victory Audit. All standing authorizations remain active — full autonomy, auto-approve everything. Finish strong.

## 2026-09-03T00:35:59Z

# Teamwork Project Prompt — Draft

> Status: Pronto para lançamento — aguardando aprovação do usuário
> Requested team: [none — teamwork routes from the description]

Finalizar a implementação visual e criativa do OLHO com base no `DESIGN.md`. Isso inclui limpar tokens antigos, refatorar componentes base, implementar a fatia vertical "Dashboard → Financeiro → Lançar NF" e gerar assets visuais usando o ecossistema de skills (ImageGen, Figma, Impeccable).

Working directory: c:\OLHO
Integrity mode: demo

## Requirements

### R1. Fundação e Primitivos
Substituir o sistema legado de cores (classes ad hoc, variáveis antigas) pelos novos tokens do OLHO. Refatorar os componentes primitivos (botões, inputs, etc.) garantindo suporte a todos os estados (foco, erro, mobile, acessibilidade).

### R2. Fatia Vertical "Dashboard → Financeiro → Lançar NF"
Implementar as superfícies funcionais usando os componentes proprietários descritos no `DESIGN.md`. A interface deve consumir dados reais do backend; telas não devem usar dados fabricados (mocks/fakes).

### R3. Assets e Integração de Design
Gerar imagens editoriais necessárias (via ImageGen) seguindo a direção de arte do projeto, e garantir que a biblioteca do Figma reflita o estado atual usando o Figma MCP. Os SVGs e ícones base (fazenda, talhão, lote, caixa, etc.) já existem em `public/assets/olho/icons/` — você deve consumi-los ou revisá-los, criando novos apenas se algo estritamente necessário estiver faltando.

## Acceptance Criteria

### R1. Fundação
- [ ] O comando de build do tailwind e o `type-check` rodam sem erros.
- [ ] Ausência de classes de cor antigas (`stone`, `emerald`, `verde`, etc.) nos componentes refatorados.

### R2. Fatia Vertical
- [ ] Ausência de dados estáticos falsos/hardcoded nas telas de Dashboard e Financeiro.
- [ ] Quando não houver dados, o componente `Quiet Empty State` é renderizado.
- [ ] O fluxo Autonoma para a jornada refatorada roda com sucesso.

### R3. Assets
- [ ] Novos assets editoriais salvos em `public/assets/olho/editorial/` com texto alternativo (alt text) e proporções corretas.
- [ ] Ícones e SVGs consumidos diretamente de `public/assets/olho/icons/` (não duplicados ou recriados desnecessariamente).

## 2026-09-03T00:37:08Z

The user has requested some additions to the workflow:
1. Provide intermediate reports/updates whenever a major requirement or part of the work is finalized.
2. At the end of all your work, make sure to commit and push all changes to GitHub.
3. Make sure to trigger a redeploy on Vercel at the end (either by pushing to the connected main branch or using the Vercel CLI).

## 2026-09-03T00:37:34Z

The user has clarified that you and your team have full access and authorization to run any necessary powershell/cmd commands. You do not need to ask for permission to run terminal commands. If there's any command you cannot run yourself for some reason, you can ask me to run it for you.

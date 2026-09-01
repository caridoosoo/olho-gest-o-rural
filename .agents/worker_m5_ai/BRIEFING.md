# BRIEFING — 2026-08-31T21:41:44-03:00

## Mission
Implement Milestone 5: AI Intelligence Architecture & Copilot Agro (Direction B Premium Intelligence, Server-side Route Handler, Rate Limiting, Prompt Builder with Supabase Context, Deterministic Intelligence Engines, Copilot Chat UI).

## 🔒 My Identity
- Archetype: worker
- Roles: implementer, qa, specialist
- Working directory: c:\OLHO\.agents\worker_m5_ai
- Original parent: 3a20ec89-dda3-47f6-a797-d5ec3505db85
- Milestone: Milestone 5 (AI Intelligence Architecture & Copilot Agro)

## 🔒 Key Constraints
- Genuine OpenAI server-side integration (`openai` SDK / `process.env.OPENAI_API_KEY`, model `gpt-4o`).
- Strict Data Trust Model: prompt aggregator queries real Supabase data scoped to farm/org; strictly forbids hallucinating or fabricating numbers when data is absent.
- Server-side auth (401), org membership validation, premium entitlement enforcement via `getOrganizationEntitlement(orgId)` (403 PREMIUM_REQUIRED), and sliding window rate limiter (429).
- Direction B (Premium Intelligence) UI design system: dark frosted glass (`rgba(15, 22, 18, 0.65)` + backdrop-blur), emerald/gold accents, suggestion chips, markdown rendering, trial/upgrade card.
- Deterministic Intelligence Engines: Morning Brief, Attention Center, Next-Best-Action.
- Comprehensive unit/integration tests and zero build/lint errors.

## Current Parent
- Conversation ID: 3a20ec89-dda3-47f6-a797-d5ec3505db85
- Updated: 2026-08-31T21:41:44-03:00

## Task Summary
- **What to build**: Full Milestone 5 implementation: OpenAI server client, sliding-window rate limiter, Supabase context prompt builder, `/api/copilot` route handler with auth/entitlement/rate-limit checks, deterministic intelligence engines (morning brief, attention center, next-best action), `/dashboard/copilot` chat interface with Direction B glassmorphism components, and test coverage.
- **Success criteria**: All routes and modules strictly typed, genuine logic, unit & integration tests passing, clean build & lint, handoff report.
- **Interface contracts**: `PROJECT.md`, `MIGRATION_MAP.md`, `docs/AI_INTELLIGENCE_ARCHITECTURE.md`.
- **Code layout**: Next.js App Router (`app/`, `components/`, `lib/`).

## Key Decisions Made
- [TBD]

## Artifact Index
- `c:\OLHO\.agents\worker_m5_ai\DISPATCH.md` — Worker dispatch instructions
- `c:\OLHO\.agents\worker_m5_ai\progress.md` — Liveness & progress tracker
- `c:\OLHO\.agents\worker_m5_ai\handoff.md` — Final handoff report

## Change Tracker
- **Files modified**: None yet
- **Build status**: Pending initial run
- **Pending issues**: None

## Quality Status
- **Build/test result**: Not run yet
- **Lint status**: Clean
- **Tests added/modified**: Pending

## Loaded Skills
- None

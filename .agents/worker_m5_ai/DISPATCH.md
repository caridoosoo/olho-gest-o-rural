## 2026-08-31T21:41:44-03:00

You are the Worker for Milestone 5: AI Intelligence Architecture & Copilot Agro.
Your working directory is: c:\OLHO\.agents\worker_m5_ai

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\MIGRATION_MAP.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\docs\GENERATION_3_STATE.md`, and `docs/AI_INTELLIGENCE_ARCHITECTURE.md`.
2. Implement Milestone 5 with strict TypeScript, genuine OpenAI server-side integration, and Direction B (Premium Intelligence) visual language:
   - `lib/ai/openai.client.ts`: Server-only OpenAI client using `process.env.OPENAI_API_KEY`.
   - `lib/ai/rate-limiter.ts`: Sliding-window rate limiter per user/org.
   - `lib/ai/prompt-builder.ts`: Context aggregator querying real Supabase tables for the user's specific `farm_id`/`organization_id` (animals, financial entries, documents, weather). Enforces Data Trust Model: strictly prohibits fabricating non-existent numbers.
   - `app/api/copilot/route.ts`:
     - Server-side Route Handler.
     - Validates authentication (401).
     - Validates active farm/organization membership.
     - Enforces server-side premium entitlement via `getOrganizationEntitlement(orgId)` (403 `PREMIUM_REQUIRED`).
     - Applies rate limiting (429).
     - Queries scoped Supabase data and builds prompt context.
     - Calls OpenAI `gpt-4o` server-side.
     - Returns `{ reply, highlights, timestamp }`.
   - `lib/ai/morning-brief-engine.ts`, `lib/ai/attention-center-engine.ts`, `lib/ai/next-best-action-engine.ts`:
     - Deterministic algorithms aggregating farm telemetry, zootechnical metrics, and compliance deadlines into structured cards for the dashboard.
   - `app/dashboard/copilot/page.tsx` & `components/dashboard/copilot/copilot-chat.tsx`, `components/dashboard/copilot/copilot-message.tsx`, `components/dashboard/copilot/copilot-suggestion-chips.tsx`:
     - Direction B chat UI with dark frosted glass (`rgba(15, 22, 18, 0.65)` + blur), suggestion chips, markdown formatting, and Premium trial countdown or upgrade card.
3. Write your progress to `c:\OLHO\.agents\worker_m5_ai\progress.md` and complete handoff report to `c:\OLHO\.agents\worker_m5_ai\handoff.md`.
4. Send a message to the orchestrator when finished.

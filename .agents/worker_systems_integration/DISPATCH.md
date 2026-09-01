# DISPATCH — Systems Integration Architect Worker

## Context
Phase 2A: Systems Integration Architecture for OLHO.
Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\.agents\explorer_survey_2\analysis.md`, `c:\OLHO\.agents\spec_miner_survey\analysis.md`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Objective
Author the definitive Systems Integration Architecture for OLHO:
1. Create `c:\OLHO\docs\SYSTEM_INTEGRATION.md`:
   - Full subsystem architecture & dependency graph (Supabase Client, State Store, Router, Event Bus, Domain Services, UI View Controllers, External APIs).
   - Strict Interface Contracts: Method signatures, parameter types, return shapes, error codes for `auth.service.js`, `tenant.service.js`, `finance.service.js` (including remote sync for custom items), `documents.service.js`, `herd.service.js`, `weather.service.js`, `dom.js`, `export.js`, `validators.js`.
   - Concurrency & Async Race Hazard mitigation rules: AbortControllers, request token tracking, network retry policies, offline degradation.
   - Transactional & atomic operations (multi-entity inserts for NF-e items, farm initialization).
2. Write `handoff.md` and report back to orchestrator.

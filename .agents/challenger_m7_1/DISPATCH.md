# DISPATCH — challenger_m7_1

## Mission
Empirical challenge and stress-testing of Milestone 7 Tier 1, Tier 2, and Tier 4 test harnesses, domain calculations, psychrometrics, Modulo 11 validation, and CSV formula safety.

## Scope & Instructions
1. Read `ORIGINAL_REQUEST.md`, `PROJECT.md`, `TEST_INFRA.md`, `TEST_READY.md`, and `docs/GENERATION_3_STATE.md`.
2. Empirically execute and stress test:
   - `node tests/m7-tier1-features.test.mjs`
   - `node tests/m7-tier2-boundaries.test.mjs`
   - `node tests/m7-tier4-scenarios.test.mjs`
   - `node tests/m4-empirical-domain.test.mjs`
   - `node tests/m4-empirical-domain-forensics.test.mjs`
3. Stress test edge cases:
   - Extreme temperature and humidity inputs in Delta T (Magnus-Tetens) calculation.
   - Zero-division in stocking rate (UA/ha) when pasture area is 0.
   - CWE-1236 injection payloads in CSV exporter.
   - Brazilian number formatting with various thousand dots and decimal commas.
4. Record empirical execution logs and output in `handoff.md` with explicit verdict: `APPROVE` or `REQUEST_CHANGES`.

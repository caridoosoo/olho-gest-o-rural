## 2026-08-25T18:03:29Z

You are the Lead Red Team & Adversarial Security Engineer for OLHO Generation 2 Phase 4.

Working Directory: c:\OLHO\.agents\worker_phase4
Repository Root: c:\OLHO
Authoritative Request: c:\OLHO\.agents\ORIGINAL_REQUEST.md
Project Index: c:\OLHO\PROJECT.md
State Matrix: c:\OLHO\docs\GENERATION_2_STATE.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

PROTECTED SURFACE — DO NOT MODIFY:
- supabase/migrations/*.sql
- supabase/tests/*.sql
- config.js / config.example.js
- src/utils/dom.js, src/utils/validators.js, src/utils/export.js

CRITICAL TOOL RESTRICTION:
DO NOT USE `run_command`. Calling `run_command` triggers a terminal permission prompt that blocks execution.
You MUST use ONLY `view_file`, `replace_file_content`, and `write_to_file` to write all code, scripts, tests, and documentation.

YOUR MISSION — EXECUTE PHASE 4: RED TEAM & ADVERSARIAL PENETRATION PROBES

1. Adversarial Penetration Scope (QA proved it works; Red Team tries to break it):
   - Attack Vector 1: XSS, HTML Injection & CSV Injection (Unescaped innerHTML sinks, attribute injection `onerror=`, `javascript:`, SVG CDATA, formula prefix injection `=cmd|' /C calc'!A0`, `+`, `-`, `@`, `\t`, `\r`).
   - Attack Vector 2: Tenant Isolation & Memory Leaks (Farm A ≠ Farm B cross-tenant state leakage, persistence leakage across `switchActiveFarm`, `clearFarmData`, orphaned EventBus listeners, stale UI rows).
   - Attack Vector 3: RBAC & Privilege Escalation (Owner / Manager / Viewer / Anonymous role barriers, unauthorized action triggers via DOM event spoofing, write attempts under read-only sessions).
   - Attack Vector 4: Malformed Uploads & File Parsing Fuzzing (Magic byte spoofing e.g. EXE renamed to .pdf, XML entity expansion XXE attempts, corrupted XML structures, null bytes in filenames, oversized payloads >10MB).
   - Attack Vector 5: Direct URL Manipulation, Session Abuse & Auth Hijacking (Direct hash tampering `#perfil`, `#admin`, unauthenticated route navigation, recovery mode hijacking, stale session recovery, storage tampering).
   - Attack Vector 6: High-Concurrency Race Conditions & Asynchronous Stress (Rapid multi-farm switching with delayed mocked network responses, out-of-order promise settlement, search rapid keypress bursts, double-submit protection).
   - Attack Vector 7: Observability & Error Boundary Stress (Recursive error throws in view mount, telemetry ring buffer flood with 100+ events, error serialization under circular object references).

2. Implement Automated Test Suite: `tests/red-team-penetration.test.mjs`
   - Complete executable Node.js adversarial test harness covering all 7 attack vectors with concrete assertion tests and zero mock shortcuts.

3. Author Documentation: `docs/RED_TEAM_REPORT.md`
   - Comprehensive Red Team Penetration Testing Report covering:
     * Executive Summary & Threat Model
     * Methodology & Attack Vectors
     * Detailed Test Scenarios & Exploit Payloads
     * Forensic Evidence & Defense Verification Matrix
     * Security Posture Evaluation & Quality Gate 12 Verdict

4. Update Governance: `docs/GENERATION_2_STATE.md`
   - Mark Phase 4 as VERIFIED & COMPLETE and Quality Gate 12 (Red Team / Adversarial Gate) as VERIFIED.

5. Handoff:
   - Write `c:\OLHO\.agents\worker_phase4\handoff.md` with Observation, Logic Chain, Caveats, Conclusion (status: IMPLEMENTED), and Verification Method.
   - Send completion message to parent.

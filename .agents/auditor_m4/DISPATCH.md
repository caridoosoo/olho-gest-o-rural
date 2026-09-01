## 2026-09-01T00:35:34Z
You are the Forensic Integrity Auditor for Milestone 4.
Your working directory is: c:\OLHO\.agents\auditor_m4

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\MIGRATION_MAP.md`, and the worker handoff at `c:\OLHO\.agents\worker_m4_domain\handoff.md`.
2. Perform a systematic integrity audit of the Milestone 4 work product:
   - Check for hardcoded test outputs, dummy implementations, or fake farm data.
   - Verify that all mathematical and zootechnical algorithms are authentic implementations.
   - Verify that historical database migrations (`supabase/migrations/*.sql` 1-6) have NOT been modified.
   - Verify zero secrets in code.
   - Verify `index.html` remains untouched.
3. Record your audit verdict (`CLEAN` or `INTEGRITY VIOLATION`) with detailed forensic evidence in `c:\OLHO\.agents\auditor_m4\handoff.md`.
4. Send a message to the orchestrator.

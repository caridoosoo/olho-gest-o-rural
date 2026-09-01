## 2026-09-01T00:09:22Z
You are the Remediation Worker for Milestone 2: Supabase SSR Auth, RBAC & Middleware Security.
Your working directory is: c:\OLHO\.agents\worker_m2_fix

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INSTRUCTIONS:
1. Read the Challenger 2 findings from `c:\OLHO\.agents\challenger_m2_2\handoff.md` and Reviewer 2 findings from `c:\OLHO\.agents\reviewer_m2_2\handoff.md`.
2. Apply the following precise remediations:
   - In `c:\OLHO\lib\services\auth.service.ts`:
     a. In `getTenantContext()` (around line 273), update the `role_bindings` query so it filters by the user's specific `farm_member_id` (`firstRecord.id`) rather than just `farm_id`:
        ```typescript
        .eq('farm_member_id', firstRecord.id)
        .limit(1);
        ```
     b. In the self-healing branch (when `memberRecords` is empty), after `await this.ensureTenant();`, re-query `farm_members` so the tenant context is properly hydrated instead of returning empty nulls.
   - In `c:\OLHO\lib\supabase\middleware.ts`:
     Reinforce the open-redirect protection on line 66:
     ```typescript
     if (nextDestination && nextDestination.startsWith('/') && !nextDestination.startsWith('//'))
     ```
   - In `c:\OLHO\components\auth\login-form.tsx` and `c:\OLHO\components\auth\signup-form.tsx`:
     Ensure `aria-invalid={!!errorMessage}` is bound to inputs when there is a validation error.
3. Write your progress to `c:\OLHO\.agents\worker_m2_fix\progress.md` and your complete handoff report to `c:\OLHO\.agents\worker_m2_fix\handoff.md`.
4. Send a message to the orchestrator when finished.

## 2026-08-31T21:01:03-03:00
You are the Worker for Milestone 2: Supabase SSR Auth, RBAC & Middleware Security.
Your working directory is: c:\OLHO\.agents\worker_m2_auth

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\MIGRATION_MAP.md`, `c:\OLHO\PROJECT.md`, and `c:\OLHO\docs\GENERATION_3_STATE.md`.
2. Implement Milestone 2 with strict TypeScript, genuine logic, zero secrets client-side, and Direction B (Premium Intelligence) visual language:
   - `lib/supabase/client.ts`: Browser client factory utilizing `@supabase/ssr` `createBrowserClient`.
   - `lib/supabase/server.ts`: Server client factory utilizing `@supabase/ssr` `createServerClient` and `cookies()` from `next/headers`.
   - `lib/supabase/middleware.ts`: Middleware session synchronizer and route guard.
   - `middleware.ts`: Next.js Middleware protecting all `/dashboard/*` routes (redirects to `/login?next=...` if unauthenticated) and redirecting authenticated users away from auth pages to `/dashboard`.
   - `lib/services/auth.service.ts`: Strongly-typed auth service wrapping Supabase auth operations.
   - `app/actions/auth.actions.ts`: Server Actions (`signInAction`, `signUpAction`, `requestPasswordResetAction`, `resetPasswordAction`, `signOutAction`) with validation (Modulo 11 CPF/CNPJ, 12-char strong password policy).
   - `app/(auth)/layout.tsx`: Direction B (Premium Intelligence) split-screen auth shell featuring dark atmospheric surfaces, blurred glass card containers, and live trust indicators.
   - `app/(auth)/login/page.tsx`: Direction B Login page.
   - `app/(auth)/cadastro/page.tsx`: Direction B Registration page with Full Name, CPF/CNPJ (with Modulo 11 mask & validation), and Farm Name.
   - `app/(auth)/recuperar-senha/page.tsx`: Password recovery request page.
   - `app/(auth)/redefinir-senha/page.tsx`: Password reset page with live 12-char password strength meter.
   - `components/auth/login-form.tsx`, `components/auth/signup-form.tsx`, `components/auth/recovery-form.tsx`, `components/auth/reset-password-form.tsx`, `components/auth/password-strength-meter.tsx`.
3. Ensure zero client-side secret exposure, strict typing (no `any`), and full compatibility with existing Supabase Auth and RLS.
4. Write your progress to `c:\OLHO\.agents\worker_m2_auth\progress.md` and complete handoff report to `c:\OLHO\.agents\worker_m2_auth\handoff.md`.
5. Send a message to the orchestrator when finished.

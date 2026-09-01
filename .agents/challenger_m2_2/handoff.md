# Handoff Report: Challenger 2 — Milestone 2 (Supabase SSR Auth, RBAC & Middleware Security)

## Verdict: REQUEST_CHANGES (Targeted Fix Required)

---

## 1. Observation

### 1.1 RBAC Role Misattribution in `AuthService.getTenantContext()`
- **File**: `c:\OLHO\lib\services\auth.service.ts`
- **Lines**: 263–282
```typescript
    if (currentFarm) {
      const { data: bindings } = await this.client
        .from('role_bindings')
        .select(`
          id,
          roles:role_id (
            code,
            name
          )
        `)
        .eq('farm_id', currentFarm.id)
        .limit(1);

      if (bindings && bindings.length > 0) {
        const roleData = bindings[0].roles as unknown as { code: UserRole; name: string };
        if (roleData?.code) {
          currentRole = roleData.code;
        }
      }
    }
```
- **Database Schema**:
  - In `supabase/migrations/202603210003_security.sql` and `types/database.types.ts`, `role_bindings` has columns: `id`, `farm_member_id`, `role_id`, `organization_id`, `farm_id`, `granted_by`.
  - The RLS policy `role_bindings_select_member` grants `SELECT` access to all members of `farm_id`:
    `create policy role_bindings_select_member on public.role_bindings for select to authenticated using (public.is_farm_member(farm_id));`
  - In `getTenantContext()`, `firstRecord` is the user's `farm_members` record (`firstRecord.id` is the user's `farm_member_id`).
  - The query `.from('role_bindings').eq('farm_id', currentFarm.id).limit(1)` does **NOT** filter by `farm_member_id: firstRecord.id`.

### 1.2 Self-Healing Empty State in `AuthService.getTenantContext()`
- **File**: `c:\OLHO\lib\services\auth.service.ts`
- **Lines**: 237–248
```typescript
    if (memberError || !memberRecords || memberRecords.length === 0) {
      // Attempt tenant self-heal via ensure_my_tenant
      await this.ensureTenant();
      return {
        organization: null,
        farms: [],
        currentFarm: null,
        currentRole: null,
        permissions: [],
        isLoading: false,
      };
    }
```
- If a user has no active `farm_members` record (e.g. trigger lag or invitation edge case), `ensureTenant()` successfully executes Postgres RPC `ensure_my_tenant()`. However, `getTenantContext()` immediately returns an unhydrated empty object (`organization: null, farms: [], currentFarm: null`), leaving the frontend in a blank state until a manual page refresh.

### 1.3 Protocol-Relative Open Redirect Defense-in-Depth in `lib/supabase/middleware.ts`
- **File**: `c:\OLHO\lib\supabase/middleware.ts`
- **Lines**: 64–73
```typescript
    const nextDestination = request.nextUrl.searchParams.get('next');
    const redirectUrl = request.nextUrl.clone();
    if (nextDestination && nextDestination.startsWith('/')) {
      redirectUrl.pathname = nextDestination.split('?')[0];
      redirectUrl.search = nextDestination.includes('?') ? nextDestination.split('?')[1] : '';
    } else {
      redirectUrl.pathname = '/dashboard';
      redirectUrl.search = '';
    }
    return NextResponse.redirect(redirectUrl);
```
- While `app/actions/auth.actions.ts` (line 92) guards with `nextParam.startsWith('/') && !nextParam.startsWith('//')`, `lib/supabase/middleware.ts` only checks `nextDestination.startsWith('/')`. For protocol-relative URLs (`//attacker.com`), adding `!nextDestination.startsWith('//')` reinforces defense-in-depth.

### 1.4 Service Role Key Containment Verification (PASSED)
- `createBrowserClient` in `lib/supabase/client.ts` uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `createAdminClient` in `lib/supabase/server.ts` is strictly isolated server-side and only references `SUPABASE_SERVICE_ROLE_KEY`.
- Zero client components (`components/auth/*`, `app/(auth)/*`) import admin clients or secrets.
- All auth operations execute through `'use server'` Server Actions in `app/actions/auth.actions.ts`.

### 1.5 Validation and UI Verification (PASSED)
- `calculatePasswordStrength()` enforces 12 characters, uppercase, lowercase, numbers, and special characters.
- `validarDocumento()` strictly verifies CPF and CNPJ via official Modulo 11 check-digit algorithms.
- `app/(auth)/layout.tsx` and all auth forms implement Direction B (Premium Intelligence) with dark glass styling, sentence-case Portuguese, and Lucide SVG icons.

---

## 2. Logic Chain

1. **Attack Scenario (Multi-User Role Confusion)**:
   - User 1 creates Farm A (assigned role `owner`, `farm_member_id` = M1).
   - User 2 is invited to Farm A as a `viewer` (`farm_member_id` = M2).
   - User 2 authenticates and visits the dashboard.
   - `AuthService.getTenantContext()` executes for User 2:
     - `memberRecords` returns M2.
     - `getTenantContext()` executes `role_bindings.select().eq('farm_id', currentFarm.id).limit(1)`.
     - Because Postgres returns M1's row (`role: owner`) first, User 2 receives `currentRole = 'owner'`.
   - **Blast Radius**: Although Supabase Postgres RLS prevents User 2 from executing unauthorized mutations on the database, the frontend client displays full Owner management UI (e.g. deletion buttons, member management) to a read-only viewer.
   - **Remediation**: In `getTenantContext()`, query `role_bindings` with `.eq('farm_member_id', firstRecord.id)`.

2. **Tenant Hydration Chain**:
   - If `ensureTenant()` is called during self-healing, `getTenantContext()` should recursively call itself or re-fetch `farm_members` so the caller receives the newly provisioned tenant data in the same request.

3. **Redirect Sanitization Chain**:
   - Aligning `lib/supabase/middleware.ts` with `app/actions/auth.actions.ts` by checking `!nextDestination.startsWith('//')` guarantees zero open redirect risk across all entrypoints.

---

## 3. Caveats

- The core architecture, TypeScript typing, Next.js 15 Server Actions, Direction B UI, and Modulo 11 validators are exceptionally well-implemented and fully conformant with `PROJECT.md` and `MIGRATION_MAP.md`.
- The requested changes are strictly isolated to 2 files: `lib/services/auth.service.ts` and `lib/supabase/middleware.ts`.

---

## 4. Conclusion

**Verdict: REQUEST_CHANGES**

Required fixes for Worker:
1. **`lib/services/auth.service.ts` (line 273)**: Change `.eq('farm_id', currentFarm.id)` in `role_bindings` query to:
   ```typescript
   .eq('farm_member_id', firstRecord.id)
   .limit(1);
   ```
2. **`lib/services/auth.service.ts` (lines 237–248)**: In `getTenantContext()`, after `await this.ensureTenant();`, re-query member records or call `return this.getTenantContext();` instead of returning empty nulls.
3. **`lib/supabase/middleware.ts` (line 66)**: Change `if (nextDestination && nextDestination.startsWith('/'))` to:
   ```typescript
   if (nextDestination && nextDestination.startsWith('/') && !nextDestination.startsWith('//'))
   ```

---

## 5. Verification Method

1. **Verify Role Binding Filter**:
   - Inspect `lib/services/auth.service.ts`: confirm `role_bindings` query filters by `farm_member_id: firstRecord.id`.
2. **Verify Self-Healing Hydration**:
   - Inspect `lib/services/auth.service.ts`: confirm `ensureTenant()` branch re-invokes context resolution.
3. **Verify Open Redirect Guard**:
   - Inspect `lib/supabase/middleware.ts`: confirm protocol-relative check `!nextDestination.startsWith('//')`.
4. **Build & Type-Check Verification**:
   - Run `npm run type-check` (`tsc --noEmit`) to verify 0 type errors.

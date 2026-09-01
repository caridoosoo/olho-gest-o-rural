# Autonoma test-data integration

## Checklist

- [x] Endpoint `/api/autonoma` implemented and signed.
- [x] `profiles` covered by the `User` factory and the real Supabase Auth trigger.
- [x] `organizations` covered by the trigger-row factory.
- [x] `farms` covered by `TenantService.createFarm`.
- [x] `farm_members` covered by the real farm side effect and scoped inline membership insert.
- [x] `roles` covered by the migration seed (no factory required).
- [x] `permissions` covered by the migration seed (no factory required).
- [x] `role_permissions` covered by the migration seed (no factory required).
- [x] `role_bindings` covered by the real farm side effect and scoped inline insert.
- [x] `parties` covered by the scoped standalone insert; `FinanceService.createFinancialEntry` remains the runtime path for entry-created parties.
- [x] `finance_categories` covered by the migration seed (no factory required).
- [x] `finance_category_items` covered by `FinanceService.saveCustomItem`.
- [x] `financial_entries` covered by `FinanceService.createFinancialEntry`, including its item side effects.
- [x] `financial_entry_items` covered by the `financial_entries` side effect.
- [x] `animals` covered by `HerdService.saveAnimal`.
- [x] `documents` covered by `DocumentsService.saveDocument`.
- [x] `subscriptions` covered by the organization trigger and scoped update.
- [x] `subscription_events` covered by the scoped copy of the webhook's inline audit insert.
- [x] Teardown scoped to the created organization, seeded users, and exact created IDs.
- [x] Auth callback returns real credentials accepted by the Supabase login flow.
- [x] Maintenance note added to `AGENTS.md`.
- [ ] Full recipe pass validated with database inspection.
- [ ] Concurrent-instances proof (`sdk up --repeat 3`) passed.
- [ ] Clean `sdk check` passed for `C:\Users\SnyX\.autonoma\c-olho\recipe.json`.
- [ ] Branch pushed and pull request opened.

## Notes

System roles, permissions, role mappings, and the 27 system finance categories are migration seeds. The factory recipe references them by stable code and creates only tenant-owned extensions. The subscription row is created by the organization trigger, then shaped by the factory so teardown remains tenant-scoped. The local lifecycle and concurrency checks remain pending because Docker Desktop returns a 500 while Supabase CLI inspects the local database container.

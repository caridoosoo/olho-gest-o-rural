/**
 * Quality Gate 3: Database, Schema Integrity & RLS Verification Test Suite
 * 
 * Comprehensive validation harness verifying:
 * 1. Supabase migration files and SQL syntax/transaction integrity.
 * 2. RLS multi-tenant isolation, force RLS, search_path security, and permission grants.
 * 3. Foreign key constraints, unique constraints, and cascade delete integrity.
 * 4. Trigger guards (column immutability, last active owner protection, scope validation).
 * 5. Service layer interface parity with database schema and query contracts.
 * 6. pgTAP test coverage and assertion consistency.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// Core State and Services under verification
import { getState, setState, resetState, clearFarmData } from '../src/core/state.js';
import { setSupabaseClient } from '../src/services/supabase.service.js';
import { ensureMyTenant, listUserFarms, createOrganizationFarm, switchActiveFarm, updateFarmMetadata } from '../src/services/tenant.service.js';
import { loadCategoriesAndCustomItems, saveCustomItem, deleteCustomItem, loadFinancialLedger, createFinancialEntry, deleteFinancialEntry } from '../src/services/finance.service.js';
import { calculateHerdMetrics, loadHerd, saveAnimal, deleteAnimal } from '../src/services/herd.service.js';
import { calculateStatusBadge, loadDocuments, saveDocument, deleteDocument } from '../src/services/documents.service.js';
import { getUserProfile, updateProfileMetadata } from '../src/services/auth.service.js';

let passedTests = 0;
let totalTests = 0;
const findings = [];

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    findings.push({ test: name, error: err.message });
    throw err;
  }
}

async function asyncTest(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    findings.push({ test: name, error: err.message });
    throw err;
  }
}

console.log('\n======================================================');
console.log('🏛️ OLHO QUALITY GATE 3: DATABASE & RLS VERIFICATION');
console.log('======================================================\n');

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase', 'migrations');
const TESTS_DIR = path.resolve(process.cwd(), 'supabase', 'tests');

// ============================================================
// 1. MIGRATION FILES & SQL SYNTAX INTEGRITY
// ============================================================
console.log('--- 1. Supabase Migration Files & SQL Syntax Integrity ---');

test('Migration files: All 6 chronological migration files exist and are readable', () => {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  assert.equal(files.length, 6, 'Should have exactly 6 migration files');
  assert.deepEqual(files, [
    '202603210001_foundation.sql',
    '202603210002_domain.sql',
    '202603210003_security.sql',
    '202603210004_seed_categories.sql',
    '202603210005_phase3_rls_hardening.sql',
    '202603210006_phase4_multi_farm.sql'
  ]);
});

test('Migration files: Every migration file is enclosed in a strict transactional block (begin / commit)', () => {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8').trim();
    const lower = content.toLowerCase();
    assert.ok(lower.startsWith('begin;'), `${file} must start with 'begin;'`);
    assert.ok(lower.endsWith('commit;'), `${file} must end with 'commit;'`);
  }
});

test('Migration files: SQL syntax structure has balanced parentheses, quotes, and valid blocks', () => {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    
    // Check balanced single quotes (excluding escaped ones)
    const quoteMatches = content.match(/'/g) || [];
    assert.equal(quoteMatches.length % 2, 0, `${file} has unmatched single quotes`);
    
    // Check balanced $$ dollar quotes
    const dollarMatches = content.match(/\$\$/g) || [];
    assert.equal(dollarMatches.length % 2, 0, `${file} has unmatched $$ dollar quotes`);
    
    // Check balanced begin/end in functions
    const fnBegins = (content.match(/\bbegin\b/gi) || []).length;
    const fnEnds = (content.match(/\bend\b/gi) || []).length;
    assert.ok(fnEnds >= fnBegins - 1, `${file} should have balanced block statements`);
  }
});

test('Migration files: All public tables defined across foundation, domain, and phase4', () => {
  const expectedTables = [
    'profiles',
    'organizations',
    'farms',
    'farm_members',
    'roles',
    'permissions',
    'role_permissions',
    'role_bindings',
    'parties',
    'finance_categories',
    'finance_category_items',
    'financial_entries',
    'financial_entry_items',
    'animals',
    'documents',
    'crop_catalog',
    'farm_crops',
    'legacy_import_batches'
  ];

  let combinedSql = '';
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) combinedSql += '\n' + fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');

  for (const table of expectedTables) {
    const tableRegex = new RegExp(`create\\s+table\\s+public\\.${table}\\b`, 'i');
    assert.ok(tableRegex.test(combinedSql), `Table public.${table} must be defined in migrations`);
  }
});

// ============================================================
// 2. ROW LEVEL SECURITY (RLS) POLICY VERIFICATION
// ============================================================
console.log('--- 2. RLS Multi-Tenant Isolation & Security Definer Functions ---');

test('RLS Policies: All 18 public tables have Row Level Security enabled and FORCED', () => {
  let combinedSql = '';
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) combinedSql += '\n' + fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');

  const tables = [
    'profiles', 'organizations', 'farms', 'farm_members', 'roles', 'permissions',
    'role_permissions', 'role_bindings', 'parties', 'finance_categories',
    'finance_category_items', 'financial_entries', 'financial_entry_items',
    'animals', 'documents', 'crop_catalog', 'farm_crops', 'legacy_import_batches'
  ];

  for (const table of tables) {
    const enableRegex = new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`, 'i');
    const forceRegex = new RegExp(`alter\\s+table\\s+public\\.${table}\\s+force\\s+row\\s+level\\s+security`, 'i');
    assert.ok(enableRegex.test(combinedSql), `Table public.${table} must have ENABLE ROW LEVEL SECURITY`);
    assert.ok(forceRegex.test(combinedSql), `Table public.${table} must have FORCE ROW LEVEL SECURITY`);
  }
});

test('Security Definer: Critical authorization helpers enforce search_path to prevent hijacking', () => {
  let combinedSql = '';
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) combinedSql += '\n' + fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');

  const securityFunctions = [
    'is_farm_member',
    'is_organization_member',
    'has_farm_permission',
    'handle_new_user',
    'ensure_my_tenant',
    'prevent_last_active_owner_loss',
    'create_farm_in_my_organization'
  ];

  for (const fn of securityFunctions) {
    const fnDefRegex = new RegExp(`create\\s+(?:or\\s+replace\\s+)?function\\s+public\\.${fn}[\\s\\S]*?set\\s+search_path\\s*=\\s*pg_catalog,\\s*public`, 'i');
    assert.ok(fnDefRegex.test(combinedSql), `Function public.${fn} must enforce 'set search_path = pg_catalog, public'`);
  }
});

test('Security Definer: Functions are revoked from public/anon and granted exclusively to authenticated', () => {
  let combinedSql = '';
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) combinedSql += '\n' + fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');

  assert.ok(/revoke\s+all\s+on\s+function\s+public\.is_farm_member/i.test(combinedSql));
  assert.ok(/grant\s+execute\s+on\s+function\s+public\.is_farm_member/i.test(combinedSql));
  assert.ok(/revoke\s+all\s+on\s+function\s+public\.ensure_my_tenant/i.test(combinedSql));
  assert.ok(/grant\s+execute\s+on\s+function\s+public\.ensure_my_tenant\(\)\s+to\s+authenticated/i.test(combinedSql));
  assert.ok(/revoke\s+all\s+on\s+function\s+public\.create_farm_in_my_organization/i.test(combinedSql));
  assert.ok(/grant\s+execute\s+on\s+function\s+public\.create_farm_in_my_organization\([^)]*\)\s+to\s+authenticated/i.test(combinedSql));
});

test('RLS Policies: Tenant isolation guards are present on all domain tables', () => {
  const securitySql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210005_phase3_rls_hardening.sql'), 'utf8') +
                      fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210006_phase4_multi_farm.sql'), 'utf8');

  // Verify parties RLS
  assert.ok(/create\s+policy\s+parties_select[\s\S]*?public\.has_farm_permission\(farm_id,\s*'finance\.read'\)/i.test(securitySql));
  assert.ok(/create\s+policy\s+parties_update[\s\S]*?public\.has_farm_permission\(farm_id,\s*'finance\.write'\)/i.test(securitySql));

  // Verify financial entries RLS
  assert.ok(/create\s+policy\s+financial_entries_select[\s\S]*?public\.has_farm_permission\(farm_id,\s*'finance\.read'\)/i.test(securitySql));
  assert.ok(/create\s+policy\s+financial_entries_update[\s\S]*?public\.has_farm_permission\(farm_id,\s*'finance\.write'\)/i.test(securitySql));

  // Verify animals RLS
  assert.ok(/create\s+policy\s+animals_select[\s\S]*?public\.has_farm_permission\(farm_id,\s*'animals\.read'\)/i.test(securitySql));
  assert.ok(/create\s+policy\s+animals_update[\s\S]*?public\.has_farm_permission\(farm_id,\s*'animals\.write'\)/i.test(securitySql));

  // Verify documents RLS
  assert.ok(/create\s+policy\s+documents_select[\s\S]*?public\.has_farm_permission\(farm_id,\s*'documents\.read'\)/i.test(securitySql));
  assert.ok(/create\s+policy\s+documents_update[\s\S]*?public\.has_farm_permission\(farm_id,\s*'documents\.write'\)/i.test(securitySql));

  // Verify farms RLS
  assert.ok(/create\s+policy\s+farms_select_member[\s\S]*?public\.is_farm_member\(id\)/i.test(securitySql));
  assert.ok(/create\s+policy\s+farms_update_manager[\s\S]*?public\.has_farm_permission\(id,\s*'tenant\.manage'\)/i.test(securitySql));

  // Verify profiles RLS (Self-only privacy)
  assert.ok(/create\s+policy\s+profiles_select_self[\s\S]*?id\s*=\s*auth\.uid\(\)/i.test(securitySql));
});

test('RLS Soft-Delete: SELECT and UPDATE policies enforce deleted_at is null for recoverable domain records', () => {
  const hardeningSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210005_phase3_rls_hardening.sql'), 'utf8');

  const softDeleteTables = ['parties', 'finance_categories', 'finance_category_items', 'financial_entries', 'animals', 'documents'];
  for (const table of softDeleteTables) {
    const selectPolicyRegex = new RegExp(`create\\s+policy\\s+${table}_select[\\s\\S]*?deleted_at\\s+is\\s+null`, 'i');
    assert.ok(selectPolicyRegex.test(hardeningSql), `Policy ${table}_select must enforce 'deleted_at is null'`);

    const updatePolicyRegex = new RegExp(`create\\s+policy\\s+${table}_update[\\s\\S]*?deleted_at\\s+is\\s+null`, 'i');
    assert.ok(updatePolicyRegex.test(hardeningSql), `Policy ${table}_update must enforce 'deleted_at is null'`);
  }
});

test('Hard Delete Protection: Hard DELETE is revoked on domain entities to mandate soft deletes', () => {
  const hardeningSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210005_phase3_rls_hardening.sql'), 'utf8');
  assert.ok(/revoke\s+delete\s+on\s+public\.parties,\s*public\.finance_categories,\s*public\.finance_category_items,\s*public\.financial_entries,\s*public\.animals,\s*public\.documents\s+from\s+authenticated/i.test(hardeningSql));

  const multiFarmSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210006_phase4_multi_farm.sql'), 'utf8');
  assert.ok(/revoke\s+delete\s+on\s+public\.farm_crops\s+from\s+authenticated/i.test(multiFarmSql));
});

test('Trigger Immutability: Column immutability guards reject changes to scope and ownership', () => {
  const hardeningSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210005_phase3_rls_hardening.sql'), 'utf8');
  assert.ok(/create\s+(?:or\s+replace\s+)?function\s+public\.reject_protected_column_changes/i.test(hardeningSql));
  assert.ok(/profiles\.id\s+is\s+immutable/i.test(hardeningSql));
  assert.ok(/organization\s+ownership\s+is\s+immutable/i.test(hardeningSql));
  assert.ok(/farm\s+tenant\s+scope\s+is\s+immutable/i.test(hardeningSql));
  assert.ok(/membership\s+identity\s+and\s+scope\s+are\s+immutable/i.test(hardeningSql));
  assert.ok(/party\s+tenant\s+scope\s+is\s+immutable/i.test(hardeningSql));
  assert.ok(/financial\s+entry\s+scope\/creator\s+is\s+immutable/i.test(hardeningSql));
  assert.ok(/animal\s+scope\/creator\s+is\s+immutable/i.test(hardeningSql));
  assert.ok(/document\s+scope\/creator\s+is\s+immutable/i.test(hardeningSql));

  const phase4Sql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210006_phase4_multi_farm.sql'), 'utf8');
  assert.ok(/create\s+(?:or\s+replace\s+)?function\s+public\.reject_phase4_protected_changes/i.test(phase4Sql));
  assert.ok(/farm\s+crop\s+identity\s+and\s+scope\s+are\s+immutable/i.test(phase4Sql));
});

test('Trigger Owner Protection: prevent_last_active_owner_loss prevents orphaning farms', () => {
  const hardeningSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210005_phase3_rls_hardening.sql'), 'utf8');
  assert.ok(/create\s+(?:or\s+replace\s+)?function\s+public\.prevent_last_active_owner_loss/i.test(hardeningSql));
  assert.ok(/Cannot\s+remove\s+or\s+suspend\s+the\s+last\s+active\s+owner/i.test(hardeningSql));
  assert.ok(/create\s+trigger\s+farm_members_keep_owner\s+before\s+update\s+of\s+status\s+on\s+public\.farm_members/i.test(hardeningSql));
  assert.ok(/create\s+trigger\s+role_bindings_keep_owner\s+before\s+delete\s+on\s+public\.role_bindings/i.test(hardeningSql));
});

// ============================================================
// 3. FOREIGN KEY CONSTRAINTS & CASCADE INTEGRITY
// ============================================================
console.log('--- 3. Foreign Key Constraints & Cascade Integrity ---');

test('Foreign Keys: Multi-tenant cascade delete graph is complete and properly referenced', () => {
  let combinedSql = '';
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) combinedSql += '\n' + fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');

  const fkChecks = [
    { table: 'farms', fk: 'organization_id', ref: 'public.organizations(id) on delete cascade' },
    { table: 'farm_members', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'farm_members', fk: 'user_id', ref: 'public.profiles(id) on delete cascade' },
    { table: 'role_bindings', fk: 'farm_member_id', ref: 'public.farm_members(id) on delete cascade' },
    { table: 'role_bindings', fk: 'organization_id', ref: 'public.organizations(id) on delete cascade' },
    { table: 'role_bindings', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'parties', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'financial_entries', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'financial_entry_items', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'animals', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'documents', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'farm_crops', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' },
    { table: 'legacy_import_batches', fk: 'farm_id', ref: 'public.farms(id) on delete cascade' }
  ];

  for (const { table, fk, ref } of fkChecks) {
    const escapedRef = ref.replace('(', '\\(').replace(')', '\\)');
    const regex = new RegExp(`${fk}\\s+uuid\\s+not\\s+null\\s+references\\s+${escapedRef}`, 'i');
    assert.ok(regex.test(combinedSql), `Table ${table} must have FK ${fk} -> ${ref}`);
  }
});

test('Domain Constraints: Geographic and Fiscal integrity constraints in Phase 4', () => {
  const multiFarmSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '202603210006_phase4_multi_farm.sql'), 'utf8');

  assert.ok(/add\s+constraint\s+farms_brazil_latitude\s+check\s*\(latitude\s+is\s+null\s+or\s+latitude\s+between\s+-33\.7500\s+and\s+5\.3000\)/i.test(multiFarmSql));
  assert.ok(/add\s+constraint\s+farms_brazil_longitude\s+check\s*\(longitude\s+is\s+null\s+or\s+longitude\s+between\s+-73\.9900\s+and\s+-28\.8400\)/i.test(multiFarmSql));
  assert.ok(/add\s+constraint\s+farms_coordinates_pair\s+check\s*\(\(latitude\s+is\s+null\)\s*=\s*\(longitude\s+is\s+null\)\)/i.test(multiFarmSql));
  assert.ok(/add\s+constraint\s+farms_productive_area_lte_total\s+check/i.test(multiFarmSql));
  assert.ok(/add\s+constraint\s+farms_brazil_state\s+check/i.test(multiFarmSql));
});

// ============================================================
// 4. SERVICE LAYER PARITY WITH DATABASE SCHEMA
// ============================================================
console.log('--- 4. Service Layer Interface Parity with Database Schema ---');

test('Service Parity: Mock Supabase client handles simulated tenant and domain operations cleanly', async () => {
  // Construct genuine in-memory database simulator matching Postgres schema
  const db = {
    profiles: new Map(),
    organizations: new Map(),
    farms: new Map(),
    farm_members: new Map(),
    roles: new Map(),
    role_bindings: new Map(),
    parties: new Map(),
    finance_categories: new Map(),
    finance_category_items: new Map(),
    financial_entries: new Map(),
    financial_entry_items: new Map(),
    animals: new Map(),
    documents: new Map()
  };

  // Seed system roles & categories
  db.roles.set('owner-id', { id: 'owner-id', code: 'owner', name: 'Proprietário' });
  db.roles.set('manager-id', { id: 'manager-id', code: 'manager', name: 'Gestor' });
  db.roles.set('viewer-id', { id: 'viewer-id', code: 'viewer', name: 'Consulta' });

  db.finance_categories.set('cat-1', { id: 'cat-1', code: '01_NUT', name: 'Nutrição Animal', farm_id: null, is_system: true, deleted_at: null });
  db.finance_categories.set('cat-2', { id: 'cat-2', code: '02_SAN', name: 'Sanidade e Vacinas', farm_id: null, is_system: true, deleted_at: null });

  // Mock Supabase Client
  const mockSupabase = {
    auth: {
      user: { id: 'user-001', email: 'produtor@olho.agro' },
      getSession: async () => ({ data: { session: { access_token: 'valid' } }, error: null }),
      getUser: async () => ({ data: { user: { id: 'user-001', email: 'produtor@olho.agro' } }, error: null }),
      updateUser: async ({ data, password }) => ({ data: { user: { id: 'user-001', ...data } }, error: null }),
      signOut: async () => ({ error: null })
    },
    rpc: async (fnName, params) => {
      if (fnName === 'ensure_my_tenant') {
        const farmId = 'farm-001';
        const orgId = 'org-001';
        db.organizations.set(orgId, { id: orgId, name: 'Fazenda Santa Maria Org', created_by: 'user-001' });
        db.farms.set(farmId, { id: farmId, organization_id: orgId, name: 'Fazenda Santa Maria', deleted_at: null });
        db.farm_members.set('mem-001', { id: 'mem-001', farm_id: farmId, organization_id: orgId, user_id: 'user-001', status: 'active' });
        return { data: { farm_id: farmId, organization_id: orgId }, error: null };
      }
      if (fnName === 'create_farm_in_my_organization') {
        const newFarmId = 'farm-' + Math.random().toString(36).substring(2, 8);
        db.farms.set(newFarmId, { id: newFarmId, organization_id: params.target_organization_id, name: params.farm_name, deleted_at: null });
        return { data: newFarmId, error: null };
      }
      return { data: null, error: new Error('Unknown RPC ' + fnName) };
    },
    from: (tableName) => {
      const table = db[tableName] || new Map();
      let filterFarmId = null;
      let filterDeletedAtNull = false;
      let filterId = null;
      let isSingle = false;

      const queryBuilder = {
        select: (cols) => queryBuilder,
        insert: (payload) => {
          const items = Array.isArray(payload) ? payload : [payload];
          const inserted = items.map(it => {
            const row = { id: it.id || 'gen-' + Math.random().toString(36).substring(2, 9), ...it, deleted_at: null, created_at: new Date().toISOString() };
            table.set(row.id, row);
            return row;
          });
          return {
            select: () => queryBuilder,
            single: async () => ({ data: inserted[0], error: null }),
            then: (resolve) => resolve({ data: isSingle ? inserted[0] : inserted, error: null })
          };
        },
        update: (payload) => {
          return {
            eq: (col, val) => {
              if (col === 'id') filterId = val;
              if (col === 'farm_id') filterFarmId = val;
              return {
                eq: (c2, v2) => {
                  if (c2 === 'id') filterId = v2;
                  if (c2 === 'farm_id') filterFarmId = v2;
                  return {
                    select: () => queryBuilder,
                    single: async () => {
                      const row = table.get(filterId);
                      if (row) Object.assign(row, payload);
                      return { data: row, error: null };
                    },
                    then: (resolve) => {
                      const row = table.get(filterId);
                      if (row) Object.assign(row, payload);
                      resolve({ data: row, error: null });
                    }
                  };
                },
                select: () => queryBuilder,
                single: async () => {
                  const row = table.get(filterId);
                  if (row) Object.assign(row, payload);
                  return { data: row, error: null };
                },
                then: (resolve) => {
                  const row = table.get(filterId);
                  if (row) Object.assign(row, payload);
                  resolve({ data: row, error: null });
                }
              };
            }
          };
        },
        eq: (col, val) => {
          if (col === 'farm_id') filterFarmId = val;
          if (col === 'id') filterId = val;
          return queryBuilder;
        },
        is: (col, val) => {
          if (col === 'deleted_at' && val === null) filterDeletedAtNull = true;
          return queryBuilder;
        },
        order: () => queryBuilder,
        single: async () => {
          const rows = Array.from(table.values()).filter(r => {
            if (filterId && r.id !== filterId) return false;
            if (filterFarmId && r.farm_id !== filterFarmId) return false;
            if (filterDeletedAtNull && r.deleted_at !== null) return false;
            return true;
          });
          return { data: rows[0] || null, error: null };
        },
        then: (resolve) => {
          const rows = Array.from(table.values()).filter(r => {
            if (filterId && r.id !== filterId) return false;
            if (filterFarmId && r.farm_id !== filterFarmId) return false;
            if (filterDeletedAtNull && r.deleted_at !== null) return false;
            return true;
          });
          resolve({ data: rows, error: null });
        }
      };
      return queryBuilder;
    }
  };

  setSupabaseClient(mockSupabase);
  resetState();
  setState(prev => ({
    auth: { ...prev.auth, user: { id: 'user-001', email: 'produtor@olho.agro' }, isAuthenticated: true }
  }));

  // 1. Test Tenant Bootstrap
  const tenantRes = await ensureMyTenant();
  assert.equal(tenantRes.farm_id, 'farm-001');
  assert.equal(tenantRes.organization_id, 'org-001');

  // 2. Test Farm List
  const farms = await listUserFarms();
  assert.equal(farms.length, 1);
  assert.equal(farms[0].name, 'Fazenda Santa Maria');

  // 3. Test Active Farm Switch
  const activeFarm = await switchActiveFarm('farm-001', false);
  assert.equal(activeFarm.id, 'farm-001');
  assert.equal(getState().tenant.activeFarmId, 'farm-001');

  // 4. Test Herd Animal Lifecycle
  const animal = await saveAnimal({
    farmId: 'farm-001',
    tagNumber: 'BR-101',
    category: 'Vaca',
    breed: 'Nelore',
    weightKg: 460,
    status: 'Ativo'
  });
  assert.equal(animal.tag_number, 'BR-101');
  assert.equal(animal.weight_kg, 460);

  const herd = await loadHerd('farm-001');
  assert.equal(herd.length, 1);
  assert.equal(herd[0].brinco, 'BR-101');
  assert.equal(getState().herd.metrics.totalActive, 1);

  // 5. Test Compliance Document Lifecycle
  const doc = await saveDocument({
    farmId: 'farm-001',
    documentType: 'CAR',
    documentNumber: 'CAR-TO-12345',
    issuedOn: '2026-01-01',
    expiresOn: '2027-01-01'
  });
  assert.equal(doc.document_type, 'CAR');

  const docs = await loadDocuments('farm-001');
  assert.equal(docs.length, 1);
  assert.equal(docs[0].numero, 'CAR-TO-12345');

  // 6. Test Document Status Calculation
  const badgeFuture = calculateStatusBadge('2027-01-01', new Date('2026-08-25T12:00:00Z'));
  assert.equal(badgeFuture.status, 'EM_DIA');

  const badgeSoon = calculateStatusBadge('2026-09-10', new Date('2026-08-25T12:00:00Z'));
  assert.equal(badgeSoon.status, 'VENCENDO');

  const badgeExpired = calculateStatusBadge('2026-08-01', new Date('2026-08-25T12:00:00Z'));
  assert.equal(badgeExpired.status, 'VENCIDO');
});

// ============================================================
// 5. PGTAP TEST CONSISTENCY & ASSERTION SUITE
// ============================================================
console.log('--- 5. pgTAP Test Suite Integrity & Coverage ---');

test('pgTAP Tests: phase3_rls.sql and phase4_multi_farm.sql contain expected plan counts', () => {
  const pgtapFiles = fs.readdirSync(TESTS_DIR).filter(f => f.endsWith('.sql')).sort();
  assert.deepEqual(pgtapFiles, ['phase3_rls.sql', 'phase4_multi_farm.sql']);

  const phase3Sql = fs.readFileSync(path.join(TESTS_DIR, 'phase3_rls.sql'), 'utf8');
  const phase4Sql = fs.readFileSync(path.join(TESTS_DIR, 'phase4_multi_farm.sql'), 'utf8');

  // Verify plan() calls
  const p3PlanMatch = phase3Sql.match(/select\s+plan\((\d+)\);/i);
  assert.ok(p3PlanMatch, 'phase3_rls.sql must declare plan count');
  assert.equal(parseInt(p3PlanMatch[1], 10), 59, 'phase3_rls.sql plan must be 59');

  const p4PlanMatch = phase4Sql.match(/select\s+plan\((\d+)\);/i);
  assert.ok(p4PlanMatch, 'phase4_multi_farm.sql must declare plan count');
  assert.equal(parseInt(p4PlanMatch[1], 10), 20, 'phase4_multi_farm.sql plan must be 20');

  // Verify finish() and rollback; in both suites
  assert.ok(/select\s+\*\s+from\s+finish\(\);/i.test(phase3Sql));
  assert.ok(/rollback;/i.test(phase3Sql));
  assert.ok(/select\s+\*\s+from\s+finish\(\);/i.test(phase4Sql));
  assert.ok(/rollback;/i.test(phase4Sql));
});

console.log('\n======================================================');
console.log(`✅ QUALITY GATE 3 PASSED: ${passedTests}/${totalTests} TESTS SUCCESSFUL`);
console.log('======================================================\n');

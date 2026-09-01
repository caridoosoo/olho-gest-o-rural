import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const migrationDir = path.join(root, 'supabase', 'migrations');
const files = fs.readdirSync(migrationDir).filter(x => x.endsWith('.sql')).sort();
const sql = files.map(x => fs.readFileSync(path.join(migrationDir, x), 'utf8')).join('\n');
const hardening = fs.readFileSync(path.join(migrationDir, '202603210005_phase3_rls_hardening.sql'), 'utf8');
const tests = fs.readFileSync(path.join(root, 'supabase', 'tests', 'phase3_rls.sql'), 'utf8');
const tables = ['profiles','organizations','farms','farm_members','roles','permissions','role_permissions','role_bindings','parties','finance_categories','finance_category_items','financial_entries','financial_entry_items','animals','documents'];
const errors = [];

for (const table of tables) {
  if (!new RegExp(`alter table public\\.${table} force row level security`, 'i').test(hardening)) errors.push(`FORCE RLS missing: ${table}`);
  if (!new RegExp(`create policy [^;]+ on public\\.${table}\\b`, 'i').test(sql)) errors.push(`No policy: ${table}`);
}
for (const fn of sql.matchAll(/create or replace function\s+public\.([a-z0-9_]+)\([^)]*\)[\s\S]*?\$\$;/gi)) {
  if (/security definer/i.test(fn[0]) && !/set search_path\s*=/i.test(fn[0])) errors.push(`SECURITY DEFINER without fixed search_path: ${fn[1]}`);
}
if (!/create policy profiles_select_self\b/i.test(hardening)) errors.push('Private profile policy missing');
if (/profiles_select_self_or_coworker/i.test(hardening.replace(/drop policy[^;]+;/ig,''))) errors.push('Coworker profile policy recreated');
for (const table of ['parties','finance_categories','finance_category_items','financial_entries','animals','documents']) {
  if (!new RegExp(`${table}[\\s\\S]{0,1200}deleted_at is null`, 'i').test(hardening)) errors.push(`Soft-delete visibility guard missing near ${table}`);
}
for (const phrase of ['membership identity and scope are immutable','farm tenant scope is immutable','Cannot remove or suspend the last active owner']) if (!hardening.includes(phrase)) errors.push(`Guard missing: ${phrase}`);
if (!/select plan\(59\)/i.test(tests)) errors.push('Expected pgTAP plan(59) missing');
for (const subject of ['anon','manager','viewer','soft-deleted','bootstrap','cannot move','cannot escalate','profile']) if (!tests.toLowerCase().includes(subject.toLowerCase())) errors.push(`Test subject missing: ${subject}`);
if ((tests.match(/select (?:is|ok|throws_ok|lives_ok)\(/g) || []).length !== 59) errors.push('Test assertion count does not equal 59');
if (/service_role/i.test(tests)) errors.push('service_role must not be used in assertions');
if (/curl/i.test(fs.readFileSync(path.join(root,'scripts','run-phase3-rls.ps1'),'utf8'))) errors.push('curl prohibited');

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`PASS static: ${files.length} migrations, ${tables.length} FORCE-RLS tables, 59 RLS assertions, fixed definer search_path, no service_role/curl.`);

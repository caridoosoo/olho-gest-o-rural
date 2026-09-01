import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const migrationsDir = path.join(root, 'supabase', 'migrations');
const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
const sql = files.map(f => fs.readFileSync(path.join(migrationsDir, f), 'utf8')).join('\n');
const expectedTables = ['profiles','organizations','farms','farm_members','roles','permissions','role_permissions','role_bindings','parties','finance_categories','finance_category_items','financial_entries','financial_entry_items','animals','documents'];
const errors = [];

for (const table of expectedTables) {
  if (!new RegExp(`create table public\\.${table}\\b`, 'i').test(sql)) errors.push(`Tabela ausente: ${table}`);
  if (!new RegExp(`alter table public\\.${table} enable row level security`, 'i').test(sql)) errors.push(`RLS ausente: ${table}`);
  if (!new RegExp(`create policy [^;]+ on public\\.${table}\\b`, 'i').test(sql)) errors.push(`Policy ausente: ${table}`);
}
for (const match of sql.matchAll(/create or replace function\s+public\.([a-z0-9_]+)\([^)]*\)[\s\S]*?\$\$;/gi)) {
  const body = match[0];
  if (/security definer/i.test(body) && !/set search_path\s*=/i.test(body)) errors.push(`SECURITY DEFINER sem search_path: ${match[1]}`);
}
if (/grant\s+all/i.test(sql)) errors.push('GRANT ALL detectado');
if (/service_role/i.test(fs.readFileSync(path.join(root, 'config.js'), 'utf8'))) errors.push('service_role em config.js');
if (!sql.includes("set search_path = pg_catalog, public, auth")) errors.push('Bootstrap sem search_path fixo');
if (!/revoke all on all tables in schema public from anon, authenticated/i.test(sql)) errors.push('Revogação deny-by-default ausente');

const configContext = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'config.js'), 'utf8'), configContext);
const cfg = configContext.window.OLHO_CONFIG;
if (cfg.SUPABASE_URL !== 'https://zncniqqaneltlerbgxxj.supabase.co') errors.push('SUPABASE_URL incorreta');
if (cfg.SUPABASE_PUBLISHABLE_KEY !== 'sb_publishable_AVvxCKcu8evMrwwtdJPbKg_9VdIyW4P') errors.push('Publishable key incorreta');

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: ${files.length} migrations; ${expectedTables.length} tabelas com RLS/policies; config pública válida.`);

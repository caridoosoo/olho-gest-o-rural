import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadDotEnv() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    return { exists: false, parsed: {} };
  }
  const parsed = {};
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    parsed[key] = val;
    if (!(key in process.env) && val) {
      process.env[key] = val;
    }
  }
  return { exists: true, parsed };
}

function isPlaceholder(val) {
  if (!val || val.trim() === '') return true;
  return /seu-project-ref|sua-anon|sua-service|PREENCHA_AQUI|^0{32,}$/i.test(val.trim());
}

const checkOnly = process.argv.includes('--check-only');
const { exists, parsed } = loadDotEnv();

if (!exists) {
  console.error('[OLHO DB] Arquivo c:/OLHO/.env não encontrado.');
  process.exit(1);
}

const requiredKeys = [
  'SUPABASE_PROJECT_REF',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_DB_PASSWORD',
  'SUPABASE_ACCESS_TOKEN',
];

const missing = requiredKeys.filter((k) => isPlaceholder(process.env[k] ?? parsed[k]));

if (missing.length > 0) {
  console.error('[OLHO DB] Variáveis pendentes de preenchimento em c:/OLHO/.env:');
  for (const k of missing) {
    console.error(`  - ${k}`);
  }
  process.exit(2);
}

console.log('[OLHO DB] Todas as variáveis do Supabase Cloud estão preenchidas em .env!');
if (checkOnly) {
  process.exit(0);
}

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const linkArgs = [
  'supabase',
  'link',
  '--project-ref',
  process.env.SUPABASE_PROJECT_REF,
  '--password',
  process.env.SUPABASE_DB_PASSWORD,
];

console.log('[OLHO DB] 1/2 Vinculando projeto Supabase Cloud...');
execFileSync(npxCmd, linkArgs, { stdio: 'inherit', env: process.env });

console.log('[OLHO DB] 2/2 Aplicando as 10 migrations SQL (Etapas 1 a 8) + seed.sql (24 Categorias LCDPR)...');
execFileSync(
  npxCmd,
  ['supabase', 'db', 'push', '--include-seed', '--password', process.env.SUPABASE_DB_PASSWORD],
  { stdio: 'inherit', env: process.env },
);

console.log('[OLHO DB] Banco Supabase Cloud atualizado com sucesso!');

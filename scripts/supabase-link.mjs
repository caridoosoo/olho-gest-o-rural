import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadDotEnvIfPresent() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const rawVal = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) {
      process.env[key] = rawVal;
    }
  }
}

loadDotEnvIfPresent();

const projectRef = process.argv[2] || process.env.SUPABASE_PROJECT_REF;
if (!projectRef) {
  console.error(
    '[OLHO] Erro: Defina SUPABASE_PROJECT_REF no arquivo .env ou execute: npm run db:link -- <project-ref>',
  );
  process.exit(1);
}

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const args = ['supabase', 'link', '--project-ref', projectRef];
if (process.env.SUPABASE_DB_PASSWORD) {
  args.push('--password', process.env.SUPABASE_DB_PASSWORD);
}

console.log(`[OLHO] Vinculando diretório supabase/ ao projeto ${projectRef}...`);
execFileSync(npxCmd, args, { stdio: 'inherit', env: process.env });

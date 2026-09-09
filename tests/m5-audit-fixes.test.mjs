/**
 * M5 — regressões da auditoria transversal: cada bug encontrado aqui
 * tem um teste que impede seu retorno.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const exists = (p) => fs.existsSync(path.join(root, p));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M5 fix — scaffold supabase-test removido', () => {
  assert.ok(!exists('app/supabase-test'), 'rota debug não existe mais');
  assert.ok(!exists('utils/supabase'), 'cliente duplicado não existe mais');
});

test('M5 fix — autonoma indisponível em produção', () => {
  const src = read('app/api/autonoma/route.ts');
  assert.ok(src.includes("NODE_ENV") && src.includes('production'), 'gate de ambiente existe');
  assert.ok(src.includes('403'), 'produção recebe 403');
});

test('M5 fix — /api/olho protegido no middleware', () => {
  const src = read('lib/supabase/middleware.ts');
  assert.ok(src.includes("startsWith('/api/olho')"), 'olho no caminho protegido');
  assert.ok(src.includes('getUser()'), 'validação server-side do JWT');
});

test('M5 audit — sem marcadores de débito em app/lib', () => {
  const dirs = ['app', 'lib'];
  const hits = [];
  for (const dir of dirs) {
    const walk = (d) => {
      for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
        const rel = `${d}/${e.name}`;
        if (e.isDirectory()) { walk(rel); continue; }
        if (!/\.(ts|tsx)$/.test(e.name)) continue;
        const src = read(rel);
        for (const m of ['TODO', 'FIXME', 'HACK']) {
          if (src.includes(m)) hits.push(`${rel}: ${m}`);
        }
      }
    };
    walk(dir);
  }
  assert.deepEqual(hits, [], `débito encontrado: ${hits.join(', ')}`);
});

test('M5 audit — nenhum mirror .js com sintaxe ESM', () => {
  const bad = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const rel = `${d}/${e.name}`;
      if (e.isDirectory()) { walk(rel); continue; }
      if (!rel.endsWith('.js')) continue;
      const src = read(rel);
      if (/^export |^import /m.test(src)) bad.push(rel);
    }
  };
  walk('lib');
  assert.deepEqual(bad, [], `espelhos ESM: ${bad.join(', ')}`);
});

test('M5 audit — sem XSS sinks em app/', () => {
  const bad = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const rel = `${d}/${e.name}`;
      if (e.isDirectory()) { walk(rel); continue; }
      if (!/\.(ts|tsx)$/.test(e.name)) continue;
      const src = read(rel);
      if (/dangerouslySetInnerHTML|new Function\(|\beval\(/.test(src)) bad.push(rel);
    }
  };
  walk('app');
  walk('components');
  assert.deepEqual(bad, [], `sinks: ${bad.join(', ')}`);
});

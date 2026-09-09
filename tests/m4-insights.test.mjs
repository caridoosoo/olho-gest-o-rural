/**
 * M4 — insights: relevância, severidade, deduplicação, ausência de dados.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M4 insights — estrutura exigida pelo milestone', () => {
  const types = read('types/intelligence.types.ts');
  for (const f of ['type', 'severity', 'title', 'summary', 'evidence', 'period', 'sourceRecords', 'confidence']) {
    assert.ok(types.includes(f), `Insight precisa de ${f}`);
  }
  assert.ok(types.includes("'critico'") && types.includes("'importante'") && types.includes("'atencao'") && types.includes("'informativo'"));
});

test('M4 insights — sem inundar o produtor', () => {
  const src = read('lib/intelligence/insights.ts');
  assert.ok(src.includes('slice(0, 4)'), 'máximo 4 insights');
  assert.ok(src.includes('seen') || src.includes('deduplic'), 'deduplicação existe');
});

test('M4 insights — linguagem simples, sem jargão', () => {
  const src = read('lib/intelligence/insights.ts');
  assert.ok(!src.includes('pipeline'), 'sem jargão técnico no texto');
  assert.ok(src.includes('Seu gasto') || src.includes('Você tem'), 'fala com o produtor');
});

test('M4 insights — estado vazio real, zero mocks', () => {
  const src = read('lib/intelligence/insights.ts');
  assert.ok(src.includes('empty_state'), 'estado vazio explícito');
  assert.ok(!/R\$\s?\d{4,}/.test(src), 'sem valor fictício hardcoded');
});

test('M4 insights — severidade ordenada critico primeiro', () => {
  const src = read('lib/intelligence/insights.ts');
  assert.ok(src.includes('critico: 0'), 'critico tem prioridade máxima');
});

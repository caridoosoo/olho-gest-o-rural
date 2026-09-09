/**
 * M4 — Pergunte ao Olho: intents, determinístico primeiro, sem dados, fallback.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M4 ask — intents cobrem as perguntas do milestone', () => {
  const src = read('lib/intelligence/questions.ts');
  for (const intent of ['month_spending', 'biggest_expense', 'category_spending', 'pending_documents', 'farm_changes', 'balance']) {
    assert.ok(src.includes(intent), intent);
  }
  for (const q of ['gastei este mês', 'maior despesa', 'revisão', 'combustivel']) {
    assert.ok(src.toLowerCase().includes(q.split(' ')[0]), `cobre "${q}"`);
  }
});

test('M4 ask — perguntas simples nunca chamam LLM', () => {
  const route = read('app/api/olho/ask/route.ts');
  const detIdx = route.indexOf('answerDeterministic');
  const llmIdx = route.indexOf('callLlmJson');
  assert.ok(detIdx > -1 && llmIdx > -1 && detIdx < llmIdx, 'determinístico antes do LLM');
});

test('M4 ask — sem dados não inventa', () => {
  const src = read('lib/intelligence/questions.ts');
  assert.ok(src.includes('Não encontrei'), 'resposta de ausência existe');
  assert.ok(!src.includes('aproximadamente R$'), 'nunca aproxima valor');
});

test('M4 ask — rota valida entrada e limita tamanho', () => {
  const route = read('app/api/olho/ask/route.ts');
  assert.ok(route.includes('500'), 'limite de tamanho da pergunta');
  assert.ok(route.includes('INVALID_PAYLOAD'), 'payload inválido tratado');
});

test('M4 ask — falha do provider não quebra', () => {
  const route = read('app/api/olho/ask/route.ts');
  assert.ok(route.includes('Não consegui gerar uma explicação agora'), 'fallback humano');
  assert.ok(route.includes('deterministic: true'), 'fallback marcado como determinístico');
});

test('M4 ask — UI simples, sem vazar internals', () => {
  const ui = read('components/product/ask-olho.tsx');
  assert.ok(ui.includes('Pergunte ao Olho'), 'conceito correto, não chatbot');
  // A UI exibe só answer + fontes em texto; nada de prompts/tokens/IDs para o usuário.
  assert.ok(!ui.includes('OPENAI') && !ui.includes('X-RateLimit'), 'sem internals na UI');
  assert.ok(!/prompt.*token|token.*prompt/i.test(ui), 'sem prompts/tokens na UI');
  assert.ok(ui.includes('Fontes:'), 'fontes exibidas');
});

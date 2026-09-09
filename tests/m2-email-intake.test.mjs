/**
 * M2 — email intake: envelope sanitizado, identificadores estáveis,
 * multi-attachment correlacionado, limites e rejeições.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  emailSourceIdentifier,
  n8nSourceIdentifier,
  sanitizeEmailEnvelope,
} from '../lib/ingestion/retry.js';

test('M2 email intake identity', () => {
  // envelope válido
  const env = sanitizeEmailEnvelope({
    sender: 'produtor@fazenda.com.br',
    recipient: 'abc123@in.olho.exemplo',
    subject: 'NF-e março',
    sentAt: '2026-09-10T10:00:00-03:00',
    messageId: '<mid-1@mail>',
    attachmentId: 'att-1',
    attachmentCount: 3,
  });
  assert.equal(env.sender, 'produtor@fazenda.com.br');
  assert.equal(env.messageId, '<mid-1@mail>');
  assert.equal(env.attachmentCount, 3);

  // sem corpo: campo body é ignorado mesmo se enviado
  const withBody = sanitizeEmailEnvelope({
    messageId: 'm',
    attachmentId: 'a',
    body: 'CONTEUDO SENSIVEL',
    html: '<p>x</p>',
  });
  assert.ok(!('body' in withBody) && !('html' in withBody));

  // ids obrigatórios
  assert.equal(sanitizeEmailEnvelope({ messageId: 'm' }), null);
  assert.equal(sanitizeEmailEnvelope({ attachmentId: 'a' }), null);
  assert.equal(sanitizeEmailEnvelope({}), null);

  // header injection neutralizado + truncamento
  const evil = sanitizeEmailEnvelope({
    messageId: 'm\r\nBcc: evil@x.com',
    attachmentId: 'a',
    subject: 's'.repeat(500),
  });
  assert.ok(!/[\r\n]/.test(evil.messageId));
  assert.equal(evil.subject.length, 200);

  // attachmentCount limitado a 1..20
  assert.equal(sanitizeEmailEnvelope({ messageId: 'm', attachmentId: 'a', attachmentCount: 99 }).attachmentCount, 20);
  assert.equal(sanitizeEmailEnvelope({ messageId: 'm', attachmentId: 'a', attachmentCount: 0 }).attachmentCount, 1);
  assert.equal(sanitizeEmailEnvelope({ messageId: 'm', attachmentId: 'a' }).attachmentCount, 1);

  // identificadores estáveis e legíveis; longos viram hash determinístico
  assert.equal(emailSourceIdentifier('mid-1', 'att-1'), 'email:mid-1:att-1');
  const long1 = emailSourceIdentifier('m'.repeat(150), 'a'.repeat(150));
  const long2 = emailSourceIdentifier('m'.repeat(150), 'a'.repeat(150));
  assert.equal(long1, long2);
  assert.ok(long1.length <= 71 && long1.startsWith('email:'));
  const n8n = n8nSourceIdentifier('exec-9', 'nota.xml');
  assert.equal(n8n, 'n8n:exec-9:nota.xml');

  // multi-attachment: mesma mensagem, identificadores distintos e correlacionáveis
  const a1 = emailSourceIdentifier('mid-x', 'att-1');
  const a2 = emailSourceIdentifier('mid-x', 'att-2');
  assert.notEqual(a1, a2);
  assert.ok(a1.includes('mid-x') && a2.includes('mid-x'));
});

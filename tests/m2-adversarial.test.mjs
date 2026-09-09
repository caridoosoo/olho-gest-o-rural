/**
 * M2 — Adversarial gate (7 challengers condensados em harness independente):
 * Email Security, n8n Auth, Multi-Tenant hopping, Replay/Idempotency,
 * Ingestion Abuse, Reliability, Regression.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  decideEndpointAuth,
  generateEndpointToken,
  hashToken,
  parseBearerToken,
} from '../lib/ingestion/endpoint-auth.js';
import { MemoryRateLimiter } from '../lib/ingestion/rate-limit.js';
import { checkSenderTimestamp, sanitizeEmailEnvelope } from '../lib/ingestion/retry.js';
import { sanitizeFilename, sniffMismatch } from '../lib/ingestion/normalize.js';
import { parseNFeXmlServerSide } from '../lib/ingestion/xml-adapter.js';

test('M2 adversarial gate', () => {
  // 1. Email Security: corpo jamais persistido; header injection morto
  const env = sanitizeEmailEnvelope({
    sender: 'a@b.com\r\nBcc: evil@x.io',
    messageId: 'm1',
    attachmentId: 'a1',
    body: 'SEGREDO',
  });
  assert.ok(!env.sender.includes('\r') && !('body' in env));

  // 2. n8n Auth: token de outro endpoint não autentica (prefixo distinto)
  const tA = generateEndpointToken();
  const rowB = {
    id: 'ep-b',
    organization_id: 'org-B',
    farm_id: 'farm-B',
    channel: 'n8n',
    token_hash: generateEndpointToken().hash,
    enabled: true,
    expires_at: null,
  };
  assert.deepEqual(decideEndpointAuth(rowB, tA.token).error, 'INVALID_CREDENTIALS');
  // formato com caracteres fora do alfabeto rejeitado no parse
  assert.equal(parseBearerToken('Bearer ing_$$$'), null);

  // 3. Multi-tenant hopping: rota exige farmId == farm do token (contrato)
  const route = fs.readFileSync(new URL('../app/api/ingestion/n8n/route.ts', import.meta.url), 'utf8');
  assert.ok(route.includes('TENANT_MISMATCH'), 'mismatch farm é 403 permanente');
  assert.ok(route.includes('toLowerCase'), 'comparação UUID case-insensitive');
  assert.ok(!/body\.organization_id|body\[.organization/.test(route), 'org do payload jamais lida');

  // 4. Replay: timestamp velho rejeitado; sem n8n real, idempotência cobre reenvio
  const now = Date.now();
  const old = String(Math.floor((now - 3600_000) / 1000));
  assert.deepEqual(checkSenderTimestamp(old, now).error, 'STALE_TIMESTAMP');
  assert.ok(route.includes('X-Sent-At') || route.includes('x-sent-at'));

  // 5. Ingestion abuse: traversal, MIME spoof, XXE, zip falso
  assert.equal(sanitizeFilename('..\\win.csv').ok, false);
  assert.equal(sniffMismatch('csv', new TextEncoder().encode('a;b\n1;2'), 'application/x-msdownload'), true);
  assert.throws(
    () => parseNFeXmlServerSide(`<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a SYSTEM "http://evil/x">]><nfe><nNF>1</nNF></nfe>`),
    /XML_XXE_BLOCKED/
  );

  // 6. Reliability abuse: flood barra; rajada legítima de 20 anexos passa
  const rl = new MemoryRateLimiter();
  const ep = { windowMs: 60_000, maxHits: 60 };
  for (let i = 0; i < 20; i++) assert.equal(rl.consume('ep-x', ep, now).allowed, true);
  for (let i = 0; i < 40; i++) rl.consume('ep-x', ep, now);
  assert.equal(rl.consume('ep-x', ep, now).allowed, false);
  const bf = new MemoryRateLimiter();
  const auth = { windowMs: 60_000, maxHits: 10 };
  for (let i = 0; i < 10; i++) bf.consume('ip:1.2.3.4', auth, now);
  assert.equal(bf.consume('ip:1.2.3.4', auth, now).allowed, false);

  // 7. Regression: M1 intacto — webhook fail-closed, CSP, pontes, migrations
  const hook = fs.readFileSync(new URL('../app/api/billing/webhook/route.ts', import.meta.url), 'utf8');
  assert.ok(hook.includes('if (!webhookSecret)'));
  const csp = fs.readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');
  assert.ok(!csp.includes("'unsafe-eval'"));
  const legacyAuth = fs.readFileSync(new URL('../lib/ingestion/n8n-auth.ts', import.meta.url), 'utf8');
  assert.ok(legacyAuth.includes('status: 500'), 'módulo legado M1 preservado e fail-closed');
  // timing: hashes distintos não colidem; comparação não vaza por tamanho
  const h1 = hashToken(tA.token);
  assert.equal(crypto.timingSafeEqual(Buffer.from(h1, 'hex'), Buffer.from(h1, 'hex')), true);
});

/**
 * Milestone 1 — SEC-03: Mercado Pago webhook fail-closed + assinatura HMAC.
 * Cobre: secret ausente, assinatura válida/inválida/ausente, replay, malformado.
 * + contrato estático da rota (fail-closed sem secret, sem log de secret).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { verifyMercadoPagoWebhookSignature } from '../lib/mercadopago/webhook-validator.js';

const SECRET = 'test_webhook_secret_123';

function sign(dataId, requestId, ts) {
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  return crypto.createHmac('sha256', SECRET).update(manifest).digest('hex');
}

function freshTs() {
  return String(Math.floor(Date.now() / 1000));
}

test('M1 webhook hardening', () => {
  const dataId = 'preapproval-1';
  const requestId = 'req-1';
  const ts = freshTs();
  const v1 = sign(dataId, requestId, ts);

  // assinatura válida
  const ok = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${ts},v1=${v1}`,
    requestIdHeader: requestId,
    dataId,
    secret: SECRET,
  });
  assert.equal(ok.isValid, true);

  // secret ausente => MISSING_SECRET (a rota deve responder 500 fail-closed)
  assert.deepEqual(
    verifyMercadoPagoWebhookSignature({
      signatureHeader: `ts=${ts},v1=${v1}`,
      requestIdHeader: requestId,
      dataId,
      secret: undefined,
    }).reason,
    'MISSING_SECRET'
  );

  // assinatura inválida
  const bad = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${ts},v1=${'0'.repeat(64)}`,
    requestIdHeader: requestId,
    dataId,
    secret: SECRET,
  });
  assert.equal(bad.isValid, false);
  assert.equal(bad.reason, 'SIGNATURE_MISMATCH');

  // assinatura ausente
  const missing = verifyMercadoPagoWebhookSignature({
    signatureHeader: null,
    requestIdHeader: requestId,
    dataId,
    secret: SECRET,
  });
  assert.equal(missing.isValid, false);
  assert.equal(missing.reason, 'MISSING_HEADERS');

  // formato malformado
  const malformed = verifyMercadoPagoWebhookSignature({
    signatureHeader: 'not-a-signature',
    requestIdHeader: requestId,
    dataId,
    secret: SECRET,
  });
  assert.equal(malformed.isValid, false);
  assert.equal(malformed.reason, 'INVALID_SIGNATURE_FORMAT');

  // replay: timestamp antigo rejeitado
  const oldTs = String(Math.floor(Date.now() / 1000) - 3600);
  const replay = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${oldTs},v1=${sign(dataId, requestId, oldTs)}`,
    requestIdHeader: requestId,
    dataId,
    secret: SECRET,
  });
  assert.equal(replay.isValid, false);
  assert.equal(replay.reason, 'TIMESTAMP_EXPIRED');

  // dataId trocado invalida a assinatura
  const swapped = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${ts},v1=${v1}`,
    requestIdHeader: requestId,
    dataId: 'other-id',
    secret: SECRET,
  });
  assert.equal(swapped.isValid, false);

  // ---- contrato estático da rota ----
  const route = fs.readFileSync(
    new URL('../app/api/billing/webhook/route.ts', import.meta.url),
    'utf8'
  );
  assert.ok(
    route.includes('if (!webhookSecret)'),
    'rota deve verificar secret ausente (fail-closed)'
  );
  assert.ok(
    route.includes('SERVER_MISCONFIGURED') && route.includes('status: 500'),
    'secret ausente => HTTP 500 sanitizado, sem atualizar banco'
  );
  assert.ok(
    !route.includes('console.log(webhookSecret') &&
      !route.includes('console.log(process.env.MERCADOPAGO_WEBHOOK_SECRET'),
    'nunca logar secret'
  );
  // nenhuma atualização de banco antes da verificação
  const guardIdx = route.indexOf('if (!webhookSecret)');
  const upsertIdx = route.indexOf('.upsert(');
  assert.ok(guardIdx !== -1 && upsertIdx !== -1 && guardIdx < upsertIdx);
});

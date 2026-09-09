/**
 * M2 — n8n endpoint authentication: token válido/inválido/revogado/expirado,
 * tenant incorreto (decisão), formato, entropia e comparação em tempo constante.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  decideEndpointAuth,
  generateEndpointToken,
  generateInboundLocalPart,
  hashToken,
  isTokenExpired,
  parseBearerToken,
  tokenPrefix,
  verifyTokenHash,
  ENDPOINT_TOKEN_PREFIX_LEN,
} from '../lib/ingestion/endpoint-auth.js';

const row = (over = {}) => ({
  id: 'ep-1',
  organization_id: 'org-1',
  farm_id: 'farm-1',
  channel: 'email',
  token_hash: hashToken('ing_' + 'a'.repeat(40)),
  enabled: true,
  expires_at: null,
  ...over,
});

test('M2 n8n endpoint auth', () => {
  // geração: formato, entropia, unicidade
  const t1 = generateEndpointToken();
  const t2 = generateEndpointToken();
  assert.match(t1.token, /^ing_[0-9a-f]{40}$/);
  assert.equal(t1.prefix.length, ENDPOINT_TOKEN_PREFIX_LEN);
  assert.equal(t1.prefix, tokenPrefix(t1.token));
  assert.equal(t1.hash, hashToken(t1.token));
  assert.notEqual(t1.token, t2.token);
  assert.notEqual(t1.hash, t2.hash);
  assert.match(t1.hash, /^[0-9a-f]{64}$/);

  // bearer parsing
  assert.equal(parseBearerToken(`Bearer ${t1.token}`), t1.token);
  assert.equal(parseBearerToken(null), null);
  assert.equal(parseBearerToken('Basic abc'), null);
  assert.equal(parseBearerToken('Bearer '), null);
  assert.equal(parseBearerToken('Bearer a b'), null);

  // verificação em tempo constante
  assert.equal(verifyTokenHash(t1.token, t1.hash), true);
  assert.equal(verifyTokenHash(t1.token, t2.hash), false);
  assert.equal(verifyTokenHash('ing_' + 'b'.repeat(40), t1.hash), false);
  assert.equal(verifyTokenHash(t1.token, 'not-hex'), false);

  // expiração
  assert.equal(isTokenExpired(null), false);
  assert.equal(isTokenExpired(new Date(Date.now() + 3600_000).toISOString()), false);
  assert.equal(isTokenExpired(new Date(Date.now() - 1000).toISOString()), true);
  assert.equal(isTokenExpired('not-a-date'), true);

  // decisão: válido
  const good = row({ token_hash: t1.hash });
  const ok = decideEndpointAuth(good, t1.token);
  assert.equal(ok.ok, true);

  // decisão: ausente / desconhecido / desabilitado / expirado / inválido
  assert.deepEqual(decideEndpointAuth(good, null), { ok: false, error: 'MISSING_CREDENTIALS' });
  assert.deepEqual(decideEndpointAuth(null, t1.token), { ok: false, error: 'UNKNOWN_ENDPOINT' });
  assert.deepEqual(decideEndpointAuth(row({ token_hash: t1.hash, enabled: false }), t1.token), {
    ok: false,
    error: 'ENDPOINT_DISABLED',
  });
  assert.deepEqual(
    decideEndpointAuth(
      row({ token_hash: t1.hash, expires_at: new Date(Date.now() - 1000).toISOString() }),
      t1.token
    ),
    { ok: false, error: 'TOKEN_EXPIRED' }
  );
  assert.deepEqual(decideEndpointAuth(good, t2.token), { ok: false, error: 'INVALID_CREDENTIALS' });

  // inbound local-part: imprevisível, formato restrito
  const lp = generateInboundLocalPart();
  assert.match(lp, /^[a-z0-9]{16}$/);
  assert.notEqual(lp, generateInboundLocalPart());
});

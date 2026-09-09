/**
 * Milestone 1 — SEC-02/SEC-04: CSP revisada e endurecida.
 * Contrato estático de next.config.ts.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';

test('M1 CSP hardening', () => {
  const cfg = fs.readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');

  // removidos do header efetivo (server-side only; menções em comentários são documentação)
  assert.ok(!cfg.includes("'unsafe-eval'"), 'unsafe-eval removido (sem uso em app/ ou lib/)');
  assert.ok(!cfg.includes('https://api.openai.com'), 'api.openai.com fora do connect-src browser');
  assert.ok(
    !cfg.includes('https://api.mercadopago.com'),
    'api.mercadopago.com fora do connect-src browser'
  );

  // preservados (funcionalidade + defesa em profundidade)
  assert.ok(cfg.includes("'unsafe-inline'"), 'unsafe-inline documentado (Next hydration/Tailwind)');
  assert.ok(cfg.includes('https://cdn.jsdelivr.net'), 'jsDelivr preservado');
  assert.ok(cfg.includes('https://api.open-meteo.com'), 'Open-Meteo preservado');
  assert.ok(cfg.includes("object-src 'none'"), 'object-src none preservado');
  assert.ok(cfg.includes("frame-ancestors 'none'"), 'frame-ancestors none preservado');
  assert.ok(cfg.includes('Strict-Transport-Security'), 'HSTS preservado');
  assert.ok(cfg.includes('X-Frame-Options'), 'X-Frame-Options preservado');
  assert.ok(
    cfg.includes('Next.js hydration') || cfg.includes('nonce'),
    'exceção unsafe-inline documentada no código'
  );
});

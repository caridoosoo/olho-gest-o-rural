import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildOlhoApiApp } from './app.js';

describe('@olho/api - Bootstrap Fastify + Zod + OpenAPI', () => {
  it('responde /health validado por Zod e gera documento OpenAPI 3.0', async () => {
    const app = await buildOlhoApiApp();
    try {
      const healthRes = await app.inject({ method: 'GET', url: '/health' });
      assert.equal(healthRes.statusCode, 200);
      const body = healthRes.json<{ status: string; service: string; fiscalProvider: string }>();
      assert.equal(body.status, 'ok');
      assert.equal(body.service, 'olho-api');

      const specRes = await app.inject({ method: 'GET', url: '/openapi.json' });
      assert.equal(specRes.statusCode, 200);
      const spec = specRes.json<{ info: { title: string } }>();
      assert.equal(spec.info.title, 'OLHO - Gestão Rural API');
    } finally {
      await app.close();
    }
  });
});

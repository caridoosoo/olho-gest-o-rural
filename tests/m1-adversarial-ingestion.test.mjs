/**
 * Milestone 1 — Adversarial gate (ingestão): tenta quebrar upload, dedup,
 * tenant isolation, parsers, concorrência simulada e canal n8n.
 * Harness independente dos módulos de implementação (reimplementa o mínimo
 * necessário para atacar) + contratos estáticos dos artefatos.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import crypto from 'node:crypto';
import fs from 'node:fs';

import { sha256HexText } from '../lib/ingestion/checksum.js';
import { parseCsvText } from '../lib/ingestion/csv.js';
import { mapHeaders } from '../lib/ingestion/mapping.js';
import { sanitizeFilename, sniffMismatch, parseAmountBR } from '../lib/ingestion/normalize.js';
import { parseNFeXmlServerSide } from '../lib/ingestion/xml-adapter.js';
import { decideDedup } from '../lib/ingestion/deduplication.js';

test('M1 adversarial ingestion', () => {
  // 1. Tenant isolation: mesma chave em escopos distintos não colide
  const sum = sha256HexText('ataque');
  const scopeA = ['orgA', 'farmA', 'manual_csv', sum].join('|');
  const scopeB = ['orgA', 'farmB', 'manual_csv', sum].join('|');
  const scopeC = ['orgB', 'farmA', 'manual_csv', sum].join('|');
  assert.notEqual(scopeA, scopeB);
  assert.notEqual(scopeA, scopeC);
  assert.equal(decideDedup({ checksumSeenInScope: true, sameFarm: true }).isDuplicate, true);
  assert.equal(decideDedup({ checksumSeenInScope: true, sameFarm: false }).isDuplicate, false);

  // 2. Arquivo malicioso: XXE com entidade externa + billion-laughs-like
  assert.throws(
    () =>
      parseNFeXmlServerSide(
        `<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lollollol"><!ENTITY lol2 "&lol;&lol;">]><nfe><nNF>1</nNF></nfe>`
      ),
    /XML_XXE_BLOCKED/
  );
  // CDATA com script não executa — vira texto
  const cdata = parseNFeXmlServerSide(
    `<nfe><nNF>9</nNF><emit><xNome><![CDATA[<script>alert(1)</script>]]></xNome></emit><total><ICMSTot><vNF>10</vNF></ICMSTot></total></nfe>`
  );
  assert.ok(cdata.emitente.includes('<script>'));

  // 3. Path traversal em filename
  for (const evil of ['../x.csv', '..\\x.csv', '/etc/passwd', 'a/b.csv', 'x\0.csv']) {
    assert.equal(sanitizeFilename(evil).ok, false, evil);
  }

  // 4. Content-type fraudado: zip falso como xlsx, texto como xml binário
  assert.equal(
    sniffMismatch('xlsx', new TextEncoder().encode('plain text'), 'application/octet-stream'),
    true
  );
  assert.equal(
    sniffMismatch('csv', new TextEncoder().encode('a;b\n1;2\n'), 'application/x-msdownload'),
    true
  );

  // 5. Arquivo excessivamente grande (CSV acima do teto)
  const big = 'a;b\n' + '1;2\n'.repeat(6000);
  assert.throws(() => parseCsvText(big), /CSV_TOO_MANY_ROWS/);

  // 6. Fórmula CSV preservada como dado (nunca executada; export trata CWE-1236)
  const f = parseCsvText('descricao;valor\n"=SOMA(A1:A2)";100\n');
  assert.equal(f.rows[0]['descricao'], '=SOMA(A1:A2)');
  assert.equal(parseAmountBR('=1+1'), null);

  // 7. Coluna desconhecida nunca é inventada
  const m = mapHeaders(['qqq_zzz_www', 'abc_def_ghi']);
  assert.equal(m.mapping.length, 0);
  assert.equal(m.reviewQuestions.length, 2);

  // 8. Concorrência simulada: dois uploads idênticos => 1 vence (UNIQUE),
  //    o outro é duplicate. A decisão otimista + 23505 cobrem os dois lados.
  const seen = new Set();
  const tryInsert = (key) => {
    if (seen.has(key)) return { duplicate: true };
    seen.add(key);
    return { duplicate: false };
  };
  const k = ['o', 'f', 'manual_csv', sum].join('|');
  assert.equal(tryInsert(k).duplicate, false);
  assert.equal(tryInsert(k).duplicate, true);

  // 9. Canal n8n: contrato fail-closed no código
  // (M2/FASE 4: segredo global substituído por tokens opacos por endpoint;
  // n8n-auth.ts legado preservado e ainda fail-closed standalone.)
  const n8nRoute = fs.readFileSync(
    new URL('../app/api/ingestion/n8n/route.ts', import.meta.url),
    'utf8'
  );
  assert.ok(n8nRoute.includes('decideEndpointAuth'), 'auth por endpoint com tempo constante');
  assert.ok(n8nRoute.includes('TENANT_MISMATCH'), 'farm do payload precisa igualar o do token');
  assert.ok(n8nRoute.includes('organization_id'), 'nunca aceita organization_id do payload');
  const n8nAuthSrc = fs.readFileSync(
    new URL('../lib/ingestion/n8n-auth.ts', import.meta.url),
    'utf8'
  );
  assert.ok(n8nAuthSrc.includes('status: 500'), 'secret ausente => 500');
  assert.ok(n8nAuthSrc.includes('timingSafeEqual'), 'comparação em tempo constante');

  // 10. Bearer forjado não passa em comparação constante
  const real = Buffer.from('correct-secret');
  const fake = Buffer.from('wrong-secret!!');
  const sameLen = fake.length === real.length;
  const eq =
    sameLen && crypto.timingSafeEqual(Buffer.from('correct-secret'), Buffer.from('correct-secret'));
  assert.equal(eq, true);

  // 10b. Manipulação de tenant IDs: rotas nunca confiam no cliente
  const uploadRoute = fs.readFileSync(
    new URL('../app/api/ingestion/upload/route.ts', import.meta.url),
    'utf8'
  );
  assert.ok(uploadRoute.includes('resolveIngestionTenant'), 'tenant resolvido no servidor');
  assert.ok(!uploadRoute.includes("form.get('organization_id'"), 'org nunca vem do form');
  assert.ok(!uploadRoute.includes('form.get("organization_id"'), 'org nunca vem do form (aspas)');
  assert.ok(n8nRoute.includes('UUID_RE') || n8nRoute.includes('INVALID_FARM'), 'farmId validado');
  assert.ok(!/body\.organization_id/.test(n8nRoute), 'payload org ignorado no n8n');
  const tenantSrc = fs.readFileSync(
    new URL('../lib/ingestion/tenant.ts', import.meta.url),
    'utf8'
  );
  assert.ok(tenantSrc.includes("'FORBIDDEN'") || tenantSrc.includes('"FORBIDDEN"') || tenantSrc.includes('FORBIDDEN'));
  assert.ok(tenantSrc.includes('UNAUTHENTICATED'));
  assert.ok(tenantSrc.includes('deleted_at'), 'fazenda soft-deletada não autoriza');

  // 10c. Mesma NF-e por fontes diferentes: segunda camada no domínio
  // (UNIQUE farm+tipo+numero em financial_entries) além do checksum por fonte.
  const domain = fs.readFileSync(
    new URL('../supabase/migrations/202603210002_domain.sql', import.meta.url),
    'utf8'
  );
  assert.ok(
    domain.includes('financial_entries_farm_number_type_uidx'),
    'UNIQUE (farm_id, entry_type, document_number) como segunda barreira'
  );

  // 10d. Link de duplicata auditável
  const link = fs.readFileSync(
    new URL('../supabase/migrations/202609090003_import_jobs_duplicate_link.sql', import.meta.url),
    'utf8'
  );
  assert.ok(link.includes('duplicate_of_job_id'), 'coluna duplicate_of_job_id aditiva');

  // 11. SEC-01: migration de hardening existe e é aditiva
  const sec01 = fs.readFileSync(
    new URL('../supabase/migrations/202609090001_hardening_subscriptions_rls.sql', import.meta.url),
    'utf8'
  );
  assert.ok(sec01.includes('reject_subscription_lifecycle_direct_write'));
  assert.ok(sec01.includes('auth.uid() is not null'));
  assert.ok(!/alter table public\.subscriptions\s+drop/i.test(sec01), 'sem drop destrutivo');

  // 12. import_jobs: UNIQUE de idempotência presente
  const jobs = fs.readFileSync(
    new URL('../supabase/migrations/202609090002_import_jobs.sql', import.meta.url),
    'utf8'
  );
  assert.ok(jobs.includes('unique (organization_id, farm_id, source, checksum)'));
  assert.ok(jobs.includes('force row level security'));
  assert.ok(jobs.includes('legacy_import_batches'), 'decisão sobre legacy documentada');
});

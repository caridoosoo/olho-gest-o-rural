/**
 * M2 — integration EMAIL → N8N PAYLOAD → API → CORE → PERSIST → AUDIT.
 *
 * TESTADO REALMENTE: envelope→checksum→parse→map→normalize→dedup→ledger→audit,
 * com ledger in-memory que aplica as MESMAS regras UNIQUE do banco
 * (org+farm+source+checksum e farm+source_identifier p/ email/n8n).
 * CONTRATO VALIDADO (sem n8n/Gmail/PG reais aqui): HTTP da rota, workflow n8n,
 * SQL das migrations — verificados estaticamente no adversarial M2.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sha256HexBytes } from '../lib/ingestion/checksum.js';
import { parseCsvText } from '../lib/ingestion/csv.js';
import { mapHeaders, requiredFieldGaps } from '../lib/ingestion/mapping.js';
import { normalizeTabularRows, extensionOf, sanitizeFilename, sniffMismatch } from '../lib/ingestion/normalize.js';
import { decideDedup } from '../lib/ingestion/deduplication.js';
import { parseNFeXmlServerSide, toNormalizedRecords } from '../lib/ingestion/xml-adapter.js';
import { sanitizeEmailEnvelope, emailSourceIdentifier } from '../lib/ingestion/retry.js';

// Ledger fiel às constraints: UNIQUE(org,farm,source,checksum) +
// UNIQUE(farm,source_identifier) parcial p/ email/n8n.
function makeLedger() {
  const jobs = [];
  return {
    jobs,
    insert({ organizationId, farmId, source, sourceIdentifier, checksum, metadata }) {
      const auto = source === 'email' || source === 'n8n';
      const dup = jobs.find(
        (j) =>
          (j.organizationId === organizationId &&
            j.farmId === farmId &&
            j.source === source &&
            j.checksum === checksum) ||
          (auto && j.farmId === farmId && j.sourceIdentifier === sourceIdentifier)
      );
      if (dup) return { duplicate: true, job: dup };
      const job = {
        id: `job-${jobs.length + 1}`,
        organizationId,
        farmId,
        source,
        sourceIdentifier,
        checksum,
        metadata,
        status: 'received',
        counters: null,
      };
      jobs.push(job);
      return { duplicate: false, job };
    },
  };
}

const NFE = `<nfe><ide><nNF>777</nNF><dhEmi>2026-09-01T10:00:00-03:00</dhEmi></ide><emit><xNome>Fazenda Boa</xNome><CNPJ>12345678000195</CNPJ></emit><total><ICMSTot><vNF>200.00</vNF></ICMSTot></total><det nItem="1"><prod><xProd>Ração</xProd><qCom>2</qCom><vUnCom>100</vUnCom><vProd>200</vProd></prod></det></nfe>`;

function runPipeline(bytes, filename, claimedMime) {
  // validate (espelha service.ts)
  if (bytes.byteLength === 0) return { status: 'failed' };
  const sane = sanitizeFilename(filename);
  if (!sane.ok) return { status: 'failed' };
  const ext = extensionOf(sane.name);
  if (!ext) return { status: 'failed' };
  const checksum = sha256HexBytes(bytes);
  if (sniffMismatch(ext, bytes, claimedMime)) return { status: 'failed' };
  if (ext === 'xml') {
    const recs = toNormalizedRecords(parseNFeXmlServerSide(new TextDecoder().decode(bytes)));
    return { status: 'completed', records: recs, mapping: [], review: [], checksum };
  }
  const parsed = parseCsvText(new TextDecoder().decode(bytes));
  const { mapping, reviewQuestions } = mapHeaders(parsed.headers);
  const gaps = requiredFieldGaps(mapping);
  const { records, rejected } = normalizeTabularRows(parsed.rows, mapping);
  return {
    status: reviewQuestions.length || gaps.length ? 'review_required' : 'completed',
    records,
    mapping,
    review: [...reviewQuestions, ...gaps],
    rejected,
    checksum,
  };
}

test('M2 email-to-audit integration', () => {
  const ledger = makeLedger();
  const enc = new TextEncoder();

  // 1. EMAIL com XML válido → n8n payload → pipeline → completed + audit
  const email = { messageId: '<m1@mail>', attachmentId: 'a1', sender: 'p@f.com', subject: 'NF' };
  const env = sanitizeEmailEnvelope(email);
  const sid = emailSourceIdentifier(env.messageId, env.attachmentId);
  const bytes = enc.encode(NFE);
  const out = runPipeline(bytes, 'nota_777.xml', 'text/xml');
  assert.equal(out.status, 'completed');
  assert.equal(out.records[0].documentNumber, '777');
  const ins = ledger.insert({
    organizationId: 'org-A',
    farmId: 'farm-A',
    source: 'email',
    sourceIdentifier: sid,
    checksum: out.checksum,
    metadata: env,
  });
  assert.equal(ins.duplicate, false);
  ins.job.status = out.status;
  ins.job.counters = { detected: 1, imported: 1, rejected: 0 };
  // auditoria responde tudo sem corpo do email
  const audit = ledger.jobs[0];
  assert.equal(audit.metadata.sender, 'p@f.com');
  assert.ok(!('body' in audit.metadata));
  assert.equal(audit.counters.imported, 1);

  // 2. Retry do n8n (mesma mensagem) → duplicate, sem reimportar
  const retry = ledger.insert({
    organizationId: 'org-A',
    farmId: 'farm-A',
    source: 'email',
    sourceIdentifier: sid,
    checksum: out.checksum,
    metadata: env,
  });
  assert.equal(retry.duplicate, true);
  assert.equal(retry.job.id, ins.job.id);
  assert.deepEqual(decideDedup({ checksumSeenInScope: true, sameFarm: true }).isDuplicate, true);

  // 3. Mesmo anexo reenviado com bytes re-codificados (checksum difere),
  //    mas mesmo message+attachment → ainda duplicate (camada mensagem)
  const recoded = enc.encode(NFE.replace('><', '>\n<'));
  const out3 = runPipeline(recoded, 'nota_777.xml', 'text/xml');
  assert.equal(out3.status, 'completed');
  assert.notEqual(out3.checksum, out.checksum);
  const ins3 = ledger.insert({
    organizationId: 'org-A',
    farmId: 'farm-A',
    source: 'email',
    sourceIdentifier: sid,
    checksum: out3.checksum,
    metadata: env,
  });
  assert.equal(ins3.duplicate, true);

  // 4. CSV com coluna desconhecida → review_required + fila estruturada
  const csv = enc.encode('Data;Fornecedor;Valor;XyzQq\n10/09/2026;Agro;100,00;1\n');
  const out4 = runPipeline(csv, 'rel.csv', 'text/csv');
  assert.equal(out4.status, 'review_required');
  assert.equal(out4.review[0].code, 'UNKNOWN_COLUMN');

  // 5. Mesmo arquivo em fazenda distinta → permitido (escopo)
  const ins5 = ledger.insert({
    organizationId: 'org-A',
    farmId: 'farm-B',
    source: 'email',
    sourceIdentifier: sid,
    checksum: out.checksum,
    metadata: env,
  });
  assert.equal(ins5.duplicate, false);

  // 6. Falha parcial multi-attachment: anexo 2 inválido não afeta o 1
  const bad = runPipeline(enc.encode('nao é xml'), 'ruim.xml', 'text/xml');
  assert.equal(bad.status, 'failed');
  assert.equal(ledger.jobs.length, 2);
});

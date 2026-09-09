/**
 * M3 — linguagem do produto: status humanos, fontes, saudação, situação.
 * Nenhum termo técnico pode vazar para a interface.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  farmSituationLine,
  greetingForHour,
  jobStatusLabel,
  jobStatusVariant,
  sourceLabel,
  FORBIDDEN_UI_TERMS,
} from '../lib/product/labels.js';

test('M3 product language', () => {
  // status do documento: 1:1 com o backend, sem vazar o termo técnico
  assert.equal(jobStatusLabel('completed'), 'Registrado');
  assert.equal(jobStatusLabel('review_required'), 'Precisa de revisão');
  assert.equal(jobStatusLabel('failed'), 'Não conseguimos registrar');
  assert.equal(jobStatusLabel('duplicate'), 'Já registrado');
  assert.equal(jobStatusLabel('received'), 'Recebido');
  assert.equal(jobStatusLabel('processing'), 'Processando');
  assert.equal(jobStatusLabel('unknown_future_status'), 'Recebido');

  // variante visual centralizada (componentes não mapeiam literais técnicos)
  assert.equal(jobStatusVariant('completed'), 'ok');
  assert.equal(jobStatusVariant('review_required'), 'warn');
  assert.equal(jobStatusVariant('failed'), 'bad');
  assert.equal(jobStatusVariant('duplicate'), 'neutral');
  assert.equal(jobStatusVariant('whatever'), 'neutral');

  // origens humanas
  assert.equal(sourceLabel('manual_xml'), 'Nota fiscal (XML)');
  assert.equal(sourceLabel('manual_excel'), 'Planilha');
  assert.equal(sourceLabel('manual_csv'), 'Arquivo CSV');
  assert.equal(sourceLabel('email'), 'E-mail');
  assert.equal(sourceLabel('n8n'), 'Automação');
  assert.equal(sourceLabel('carrier_pigeon'), 'Documento');

  // saudação por período
  assert.equal(greetingForHour(5), 'Bom dia');
  assert.equal(greetingForHour(11), 'Bom dia');
  assert.equal(greetingForHour(12), 'Boa tarde');
  assert.equal(greetingForHour(17), 'Boa tarde');
  assert.equal(greetingForHour(18), 'Boa noite');
  assert.equal(greetingForHour(4), 'Boa noite');
  assert.equal(greetingForHour(23), 'Boa noite');

  // situação da fazenda
  assert.equal(farmSituationLine(0), 'Sua fazenda está em dia.');
  assert.equal(farmSituationLine(1), '1 item precisa da sua atenção.');
  assert.equal(farmSituationLine(4), '4 itens precisam da sua atenção.');

  // sentence case: nenhum rótulo em CAIXA ALTA
  const labels = [
    jobStatusLabel('completed'),
    jobStatusLabel('review_required'),
    jobStatusLabel('duplicate'),
    sourceLabel('manual_xml'),
    farmSituationLine(0),
  ];
  for (const label of labels) {
    assert.ok(label !== label.toUpperCase() || label.length < 4, `sentence case: ${label}`);
  }

  // lista de termos proibidos cobre o vocabulário técnico do backend
  const forbidden = [...FORBIDDEN_UI_TERMS];
  for (const term of ['ingest', 'review_required', 'UUID', 'RLS', 'pipeline', 'webhook', 'Copilot']) {
    assert.ok(forbidden.some((f) => term.toLowerCase().includes(f.toLowerCase()) || f.toLowerCase() === term.toLowerCase()), term);
  }
});

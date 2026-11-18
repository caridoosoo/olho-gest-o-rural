import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classificarResultadoSyncOffline, type StoredOfflineMutation } from './offline-db.ts';
import {
  descreverAlertaGalpao,
  descreverJanelaSefazDfe,
  obterExemplosCopilotoCampo,
} from './rural-vocabulary.ts';

describe('Etapa 7 Frontend Helpers — Copiloto Multimodal, Galpão & Janela SEFAZ DFe (cStat 656)', () => {
  it('1. Retorna exemplos práticos de Áudio/WhatsApp e Foto de Recibo adaptados ao perfil da fazenda', () => {
    const pec = obterExemplosCopilotoCampo('pecuaria');
    assert.ok(pec.length >= 3);
    assert.equal(pec[0]?.modalidade, 'audio_transcricao');
    assert.match(pec[0]?.texto ?? '', /sacos|diárias|motosserra/i);

    const rec = pec.find((p) => p.modalidade === 'foto_recibo');
    assert.ok(rec);
    assert.match(rec.texto, /DIESEL|CUPOM/i);
  });

  it('2. Descreve de forma clara a trava obrigatória de 60 min da SEFAZ DFe (proteção cStat 656)', () => {
    const agoraMs = Date.parse('2026-11-04T15:00:00.000Z');
    const livre = descreverJanelaSefazDfe(null, agoraMs);
    assert.equal(livre.bloqueada, false);
    assert.equal(livre.minutosRestantes, 0);

    const futura = '2026-11-04T16:05:00.000Z';
    const travada = descreverJanelaSefazDfe(futura, agoraMs);
    assert.equal(travada.bloqueada, true);
    assert.equal(travada.minutosRestantes, 65);
    assert.match(travada.mensagem, /65 min/i);
  });

  it('3. Descreve alertas de Galpão (Estoque Sombra) com linguagem rural direta', () => {
    const crit = descreverAlertaGalpao('critico', 2, 5, 'SC');
    assert.match(crit, /Repor urgente|Abaixo do mínimo/i);

    const ok = descreverAlertaGalpao('ok', 18, 5, 'SC');
    assert.match(ok, /Abastecido/i);
  });

  it('4. Pausa a fila offline do IndexedDB sem loop de erro quando o Trial de 14 dias expira (SUBSCRIPTION_READ_ONLY)', () => {
    const pendente: StoredOfflineMutation = {
      clientMutationId: '11111111-1111-4111-8111-111111111111',
      propriedadeId: '22222222-2222-4222-8222-222222222222',
      operacao: 'lancamento.criar',
      criadoEmDispositivo: '2026-11-18T12:00:00.000Z',
      payload: { descricao: 'Compra Sal Mineral' },
      descricaoAmigavel: 'Compra Sal Mineral',
      tentativas: 0,
    };

    const classificado = classificarResultadoSyncOffline(
      [pendente],
      [
        {
          clientMutationId: pendente.clientMutationId,
          status: 'error',
          errorCode: 'SUBSCRIPTION_READ_ONLY',
        },
      ],
    );

    assert.equal(classificado.pausadoPorAssinaturaExpirada, true);
    assert.equal(classificado.idsParaRemoverDaFila.length, 0);
    assert.equal(classificado.itensParaAtualizarTentativa.length, 0);
    assert.equal(classificado.itensParaFilaAnalise.length, 0);
  });
});

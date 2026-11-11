import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATEGORIA_IDS } from '@olho/shared';
import {
  DeterministicFieldMultimodalExtractor,
  buildSyntheticDemoPfxBase64,
  inspectCertificatePfxBase64,
  resolveFiscalGatewayAdapter,
} from './index.js';

describe('Etapa 7 TDD — Extrator Multimodal de Campo, Cofre A1 (.pfx) & Nuvem Fiscal Primário', () => {
  it('1. Extrai áudio de compra de milho (Quant x Unit = Total, Pix, Nutrição e Lote Vacas Paridas)', async () => {
    const extractor = new DeterministicFieldMultimodalExtractor();
    const centros = [
      { id: '11111111-1111-4111-8111-000000000001', nome: 'Lote Vacas Paridas', tipo: 'lote_rebanho' },
      { id: '11111111-1111-4111-8111-000000000002', nome: 'Trator MF 292', tipo: 'maquina_implemento' },
    ];

    const draft = await extractor.extractFromFieldInput({
      modalidade: 'audio_transcricao',
      textoTranscritoOuOcr:
        'Comprei 20 sacos de milho na Casa do Fazendeiro por 65 reais cada no Pix para o Lote Vacas Paridas',
      perfilFazenda: 'pecuaria',
      centrosDisponiveis: centros,
    });

    assert.equal(draft.natureza, 'despesa');
    assert.equal(draft.quantidade, 20);
    assert.equal(draft.unidade, 'sc');
    assert.equal(draft.valorUnitario, 65);
    assert.equal(draft.valorTotal, 1300);
    assert.equal(draft.formaPagamento, 'pix');
    assert.equal(draft.categoriaId, CATEGORIA_IDS.NUTRICAO_REBANHO);
    assert.equal(draft.centroOperacionalSugeridoId, '11111111-1111-4111-8111-000000000001');
    assert.equal(draft.geraEntradaEstoque, true);
    assert.match(draft.fornecedorOuParceiro, /Casa do Fazendeiro/i);
  });

  it('2. Extrai áudio de diárias de motosserra pro Jandson na categoria Equipe/Diárias', async () => {
    const extractor = new DeterministicFieldMultimodalExtractor();
    const draft = await extractor.extractFromFieldInput({
      modalidade: 'whatsapp_texto',
      textoTranscritoOuOcr: 'Paguei 10 diárias de motosserra a 430 reais pro Jandson',
      perfilFazenda: 'pecuaria',
      centrosDisponiveis: [],
    });

    assert.equal(draft.natureza, 'despesa');
    assert.equal(draft.quantidade, 10);
    assert.equal(draft.unidade, 'diária');
    assert.equal(draft.valorUnitario, 430);
    assert.equal(draft.valorTotal, 4300);
    assert.equal(draft.categoriaId, CATEGORIA_IDS.EQUIPE_SALARIOS_DIARIAS);
    assert.equal(draft.geraEntradaEstoque, false);
  });

  it('3. Extrai OCR de foto de cupom de Diesel S10 vinculando ao Trator MF 292', async () => {
    const extractor = new DeterministicFieldMultimodalExtractor();
    const centros = [
      { id: '22222222-2222-4222-8222-000000000002', nome: 'Trator MF 292', tipo: 'maquina_implemento' },
    ];

    const draft = await extractor.extractFromFieldInput({
      modalidade: 'foto_recibo',
      textoTranscritoOuOcr:
        'CUPOM FISCAL POSTO ESTRADA - 80 LITROS DIESEL S10 X R$ 6,15 = R$ 492,00 - TRATOR MF 292',
      perfilFazenda: 'misto',
      centrosDisponiveis: centros,
    });

    assert.equal(draft.quantidade, 80);
    assert.equal(draft.unidade, 'L');
    assert.equal(draft.valorUnitario, 6.15);
    assert.equal(draft.valorTotal, 492);
    assert.equal(draft.categoriaId, CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES);
    assert.equal(draft.centroOperacionalSugeridoId, '22222222-2222-4222-8222-000000000002');
  });

  it('4. Inspeciona Certificado Digital A1 (.pfx) sem vazar senha em caso de erro', () => {
    const demoPfx = buildSyntheticDemoPfxBase64({
      documentoTitular: '12345678909',
      nomeRazaoSocial: 'CARLOS EDUARDO PRODUTOR RURAL',
    });

    const meta = inspectCertificatePfxBase64({
      certificadoPfxBase64: demoPfx,
      senhaCertificado: 'SegredoSuperForte2026!',
      documentoTitular: '12345678909',
    });

    assert.equal(meta.status, 'ativo');
    assert.ok(meta.emitidoParaCn.includes('CARLOS EDUARDO'));
    assert.ok(meta.serialNumberHex.length >= 12);
    assert.ok(new Date(meta.validoAte).getTime() > Date.now());

    // Payload corrompido jamais deve ecoar a senha no erro
    assert.throws(
      () =>
        inspectCertificatePfxBase64({
          certificadoPfxBase64: 'NAO_EH_UM_PFX_PKCS12',
          senhaCertificado: 'SegredoJamaisVazado999!',
          documentoTitular: '12345678909',
        }),
      (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        assert.equal(msg.includes('SegredoJamaisVazado999!'), false);
        return true;
      },
    );
  });

  it('5. Resolve NuvemFiscalProvider como primário e faz fallback automático para MockFiscalProvider sem chaves', () => {
    const fallback = resolveFiscalGatewayAdapter({});
    assert.equal(fallback.adapter.providerName, 'mock');
    assert.equal(fallback.fallbackAtivo, true);
    assert.equal(fallback.provedorPrimarioPreferido, 'nuvem_fiscal');

    const nuvem = resolveFiscalGatewayAdapter({
      NUVEM_FISCAL_CLIENT_ID: 'nf_client_id_real',
      NUVEM_FISCAL_CLIENT_SECRET: 'nf_client_secret_real',
    });
    assert.equal(nuvem.adapter.providerName, 'nuvem_fiscal');
    assert.equal(nuvem.fallbackAtivo, false);

    const focus = resolveFiscalGatewayAdapter({
      FISCAL_GATEWAY_PROVIDER: 'focus_nfe',
      FOCUS_NFE_TOKEN: 'focus_TEST_TOKEN_mock',
    });
    assert.equal(focus.adapter.providerName, 'focus_nfe');
    assert.equal(focus.fallbackAtivo, false);
  });
});

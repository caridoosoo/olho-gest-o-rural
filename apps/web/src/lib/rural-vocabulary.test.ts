import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calcularPreviaNfpeTempoReal,
  calcularTotalTempoReal,
  descreverSemaforoRebanho,
  formatarChaveAcesso44,
  formatarDataCurtaBr,
  obterVocabularioPorPerfil,
} from './rural-vocabulary.ts';

describe('@olho/web - Vocabulário Adaptativo "Pé no Barro" & Cálculo Tempo Real', () => {
  it('adapta rótulos automaticamente entre Pecuária, Lavoura e Misto sem contabilês', () => {
    const pec = obterVocabularioPorPerfil('pecuaria');
    const lav = obterVocabularioPorPerfil('lavoura');

    assert.equal(pec.perguntaDestinoOperacional.includes('Pasto'), true);
    assert.equal(lav.perguntaDestinoOperacional.includes('Talhão'), true);
    assert.equal(pec.nomeCaixaMaoCampo.includes('Vaqueiro'), true);
    assert.equal(lav.nomeCaixaMaoCampo.includes('Operador'), true);
  });

  it('calcula Quantidade × Valor Unitário = Total aceitando vírgula decimal brasileira', () => {
    const calc = calcularTotalTempoReal('12,5', '115,40');
    assert.equal(calc.quantidade, 12.5);
    assert.equal(calc.valorUnitario, 115.4);
    assert.equal(calc.valorTotal, 1442.5);
    assert.equal(formatarDataCurtaBr('2026-11-03'), '03/11/2026');
  });

  it('Etapa 6: calcula prévia de NFP-e com FUNRURAL em tempo real e formata chave de 44 dígitos', () => {
    const vendaGado = calcularPreviaNfpeTempoReal({
      tipoOperacao: 'venda_gado',
      quantidadeStr: '10',
      valorUnitarioStr: '4000',
      aliquotaFunruralPct: 1.5,
      descontarFunruralNaNota: true,
    });
    assert.equal(vendaGado.valorBruto, 40000);
    assert.equal(vendaGado.valorFunruralRetido, 600);
    assert.equal(vendaGado.valorLiquidoReceber, 39400);

    const remessa = calcularPreviaNfpeTempoReal({
      tipoOperacao: 'remessa_conserto',
      quantidadeStr: '1',
      valorUnitarioStr: '85000',
      aliquotaFunruralPct: 1.5,
      descontarFunruralNaNota: true,
    });
    assert.equal(remessa.valorFunruralRetido, 0);
    assert.equal(remessa.geraReceitaCaixa, false);

    const chave = '17261112345678000195550010000001011123456789';
    assert.equal(formatarChaveAcesso44(chave).split(' ').length, 11);
    assert.equal(
      descreverSemaforoRebanho('divergente', 14).includes('14'),
      true,
    );
  });
});

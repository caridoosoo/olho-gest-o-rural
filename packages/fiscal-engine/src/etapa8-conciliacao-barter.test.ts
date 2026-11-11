import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATEGORIA_IDS } from '@olho/shared';
import { conciliarExtratoComParcelas } from './engine/conciliacao-inteligente.js';
import { calcularPosicaoContratosBarter } from './engine/contratos-barter.js';
import { parseExtratoBancarioRural } from './parsers/extrato-bancario.parser.js';

const OFX_BB_SICREDI_SICOOB = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<BANKACCTFROM>
<BANKID>748
<ACCTID>99881-2
</BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261103120000[-3:BRT]
<TRNAMT>-2450.00
<FITID>SICREDI-20261103-0001
<MEMO>LIQ BOLETO AGROPECUARIA TOCANTINS SAL MINERAL
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261105100000[-3:BRT]
<TRNAMT>59100.00
<FITID>BB-20261105-FRIG-002
<MEMO>TED RECEBIDA FRIGORIFICO BOI BRASIL
</STMTTRN>
<STMTTRN>
<TRNTYPE>FEE
<DTPOSTED>20261105180000[-3:BRT]
<TRNAMT>-45.90
<FITID>SICOOB-TARIFA-003
<MEMO>TARIFA PACOTE DE SERVICOS CONTA RURAL
</STMTTRN>
</BANKTRANLIST>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

describe('Etapa 8 TDD — Conciliação Bancária Rural (BB/Sicredi/Sicoob) & Contratos/Barter', () => {
  it('1. Faz parse determinístico de OFX Febraban e casa parcela exata, líquido de FUNRURAL (±5 dias) e tarifa avulsa', () => {
    const itens = parseExtratoBancarioRural(OFX_BB_SICREDI_SICOOB, 'ofx', 'sicredi');
    assert.equal(itens.length, 3);
    assert.equal(itens[0]?.fitId, 'SICREDI-20261103-0001');
    assert.equal(itens[0]?.tipoTransacao, 'debito');
    assert.equal(itens[0]?.valor, 2450);
    assert.equal(itens[1]?.tipoTransacao, 'credito');
    assert.equal(itens[1]?.valor, 59100);

    const sugestoes = conciliarExtratoComParcelas({
      extratoItens: itens,
      parcelasPendentes: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          lancamentoId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          descricaoLancamento: 'Sal Mineral 80S Agropecuária Tocantins',
          dataVencimento: '2026-11-03',
          valorParcela: 2450,
          natureza: 'despesa',
          categoriaId: CATEGORIA_IDS.NUTRICAO_REBANHO,
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          lancamentoId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          descricaoLancamento: 'Venda 20 Bois Gordos Frigorífico (Bruto 60.000 - FUNRURAL 900)',
          dataVencimento: '2026-11-02', // 3 dias de diferença -> dentro da janela de ±5 dias
          valorParcela: 60000,
          valorRetencaoImposto: 900, // líquido = 59.100,00!
          natureza: 'receita',
          categoriaId: CATEGORIA_IDS.VENDA_GADO,
        },
      ],
    });

    assert.equal(sugestoes[0]?.confianca, 'exata');
    assert.equal(sugestoes[0]?.parcelaCorrespondenteId, '11111111-1111-4111-8111-111111111111');

    assert.equal(sugestoes[1]?.confianca, 'alta');
    assert.equal(sugestoes[1]?.parcelaCorrespondenteId, '22222222-2222-4222-8222-222222222222');

    assert.equal(sugestoes[2]?.confianca, 'sugestao_avulsa');
    assert.equal(sugestoes[2]?.parcelaCorrespondenteId, null);
    assert.equal(sugestoes[2]?.categoriaSugeridaId, CATEGORIA_IDS.ENERGIA_INTERNET_ESCRITORIO);
  });

  it('2. Faz parse de CSV simplificado de cooperativa (Sicoob/BB) com valores brasileiros', () => {
    const csv = [
      'Data;Histórico;Documento;Valor',
      '04/11/2026;PIX ENVIADO OFICINA DIESEL;-680,50',
      '04/11/2026;CREDITO VENDA LEITE LATICINIO;12.400,00',
    ].join('\n');

    const itens = parseExtratoBancarioRural(csv, 'csv', 'sicoob');
    assert.equal(itens.length, 2);
    assert.equal(itens[0]?.tipoTransacao, 'debito');
    assert.equal(itens[0]?.valor, 680.5);
    assert.equal(itens[1]?.tipoTransacao, 'credito');
    assert.equal(itens[1]?.valor, 12400);
  });

  it('3. Calcula posição consolidada de Contratos de Venda Futura & Barter (livre vs. comprometido)', () => {
    const pos = calcularPosicaoContratosBarter({
      contratos: [
        {
          id: 'c1',
          propriedadeId: 'p1',
          tipo: 'barter_insumo_soja',
          numeroContrato: 'BRT-2026-01',
          parceiroNome: ' Revenda Agro Insumos',
          produtoAgro: 'Soja',
          unidadeFisica: 'sc',
          quantidadeComprometida: 500,
          precoFixadoUnitario: 120,
          dataVencimentoEntrega: '2027-03-30',
          status: 'ativo',
        },
        {
          id: 'c2',
          propriedadeId: 'p1',
          tipo: 'trava_arroba_boi',
          numeroContrato: 'TRV-FRIG-09',
          parceiroNome: 'Frigorífico Tocantins',
          produtoAgro: 'Boi Gordo',
          unidadeFisica: '@',
          quantidadeComprometida: 120,
          precoFixadoUnitario: 310,
          dataVencimentoEntrega: '2026-12-15',
          status: 'ativo',
        },
      ],
      previsaoProducaoOuEstoquePorProduto: {
        Soja: 2000,
        'Boi Gordo': 480,
      },
    });

    assert.equal(pos.contratosAtivosCount, 2);
    assert.equal(pos.valorTotalComprometidoGeral, 500 * 120 + 120 * 310); // 60.000 + 37.200 = 97.200
    const soja = pos.posicaoPorProduto.find((p) => p.produtoAgro === 'Soja');
    assert.equal(soja?.quantidadeTotalComprometida, 500);
    assert.equal(soja?.saldoLivreDisponivel, 1500);
    assert.equal(soja?.percentualComprometido, 25);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  prepararReceitaProntaNfpe,
  gerarArquivoLcdprTxt,
} from './index.js';

describe('Etapa 6 TDD — Emissor NFP-e 3 Toques & Exportador Oficial LCDPR (.txt)', () => {
  it('calcula Venda de Gado com FUNRURAL 1.5% retido separado de desconto e baixa rebanho', () => {
    const draft = prepararReceitaProntaNfpe({
      tipoOperacao: 'venda_gado',
      ufOrigem: 'TO',
      ufDestino: 'TO',
      quantidade: 20,
      valorUnitario: 3800,
      aliquotaFunruralPct: 1.5,
      descontarFunruralNaNota: true,
      categoriaEraRebanho: 'boi_gordo',
    });

    assert.equal(draft.cfop, '5101');
    assert.equal(draft.ncm, '01022990');
    assert.equal(draft.valorBruto, 76000);
    assert.equal(draft.valorFunruralRetido, 1140); // 1.5% de 76.000
    assert.equal(draft.valorLiquidoReceber, 74860);
    assert.equal(draft.geraReceitaFinanceira, true);
    assert.equal(draft.compoeLcdpr, true);
    assert.equal(draft.baixaRebanhoCabecas, 20);
  });

  it('configura Remessa p/ Conserto como isenta de FUNRURAL e fora do Livro Caixa LCDPR', () => {
    const draft = prepararReceitaProntaNfpe({
      tipoOperacao: 'remessa_conserto',
      ufOrigem: 'TO',
      ufDestino: 'GO',
      quantidade: 1,
      valorUnitario: 45000,
      aliquotaFunruralPct: 1.5,
      descontarFunruralNaNota: true,
      categoriaEraRebanho: 'boi_gordo',
    });

    assert.equal(draft.cfop, '6915'); // Interestadual TO -> GO
    assert.equal(draft.valorFunruralRetido, 0);
    assert.equal(draft.geraReceitaFinanceira, false);
    assert.equal(draft.compoeLcdpr, false);
    assert.equal(draft.baixaRebanhoCabecas, 0);
  });

  it('gera arquivo LCDPR oficial (.txt) com blocos 0000, 0040, 0045, 0050, Q100 (centavos sem vírgula e filtro compoeLcdpr), Q200 e 9999', () => {
    const result = gerarArquivoLcdprTxt({
      anoBase: 2026,
      cpfCnpjTitular: '12345678909',
      nomeTitular: 'JOSE DA SILVA PRODUTOR',
      imovel: {
        codigoImovel: '001',
        nome: 'FAZENDA VIDA NOVA',
        uf: 'TO',
        municipio: 'ARAGUAINA',
        cibNirf: '12345678',
        inscricaoEstadual: '290123456',
        tipoExploracao: 'condominio',
        participacaoTitularPct: 60,
        participantesExploracao: [
          {
            cpfCnpj: '98765432100',
            nomeRazaoSocial: 'MARIA DA SILVA SOCIA',
            tipoVinculo: 'condomino',
            percentual: 40,
          },
        ],
      },
      contasBancarias: [
        {
          codigoConta: '001',
          codigoBancoFebraban: '001',
          agencia: '1234',
          contaNumero: '99887-1',
          nome: 'Banco do Brasil Fazenda',
        },
      ],
      movimentosCaixa: [
        {
          dataPagamento: '2026-03-10',
          codigoImovel: '001',
          codigoConta: '001',
          numeroDocumento: 'NFPE-000101',
          tipoDocumento: '1', // Nota Fiscal
          historico: 'Venda de 20 Cabecas Boi Gordo Frigorifico',
          cpfCnpjParticipante: '11222333000181',
          natureza: 'receita',
          valorEfetivoReais: 74860.5, // Deve virar 7486050 centavos sem vírgula!
          compoeLcdpr: true,
          statusParcela: 'pago',
        },
        {
          dataPagamento: '2026-03-18',
          codigoImovel: '001',
          codigoConta: '001',
          numeroDocumento: 'NFE-000845',
          tipoDocumento: '1',
          historico: 'Compra de Sal Mineral 80S',
          cpfCnpjParticipante: '22333444000199',
          natureza: 'despesa',
          valorEfetivoReais: 1250.25, // Deve virar 125025 centavos sem vírgula!
          compoeLcdpr: true,
          statusParcela: 'pago',
        },
        {
          // Suprimento de caixa (compoeLcdpr = false) NÃO pode entrar no Q100!
          dataPagamento: '2026-03-20',
          codigoImovel: '001',
          codigoConta: '001',
          numeroDocumento: 'SUP-01',
          tipoDocumento: '6',
          historico: 'Suprimento de Caixa p/ Vaqueiro',
          cpfCnpjParticipante: '12345678909',
          natureza: 'transferencia_interna',
          valorEfetivoReais: 2000.0,
          compoeLcdpr: false,
          statusParcela: 'pago',
        },
        {
          // Boleto ainda pendente NÃO pode entrar no Regime de Caixa do LCDPR!
          dataPagamento: '2026-04-15',
          codigoImovel: '001',
          codigoConta: '001',
          numeroDocumento: 'NFE-000999',
          tipoDocumento: '1',
          historico: 'Diesel S10 a prazo ainda nao pago',
          cpfCnpjParticipante: '33444555000177',
          natureza: 'despesa',
          valorEfetivoReais: 5400.0,
          compoeLcdpr: true,
          statusParcela: 'pendente',
        },
      ],
    });

    const lines = result.conteudoTxt.trim().split('\r\n');
    assert.ok(lines[0]?.startsWith('|0000|LCDPR|'));
    assert.ok(lines.some((l) => l.startsWith('|0040|001|')));
    assert.ok(lines.some((l) => l.startsWith('|0045|001|') && l.includes('98765432100')));
    assert.ok(lines.some((l) => l.startsWith('|0050|001|')));

    const q100Lines = lines.filter((l) => l.startsWith('|Q100|'));
    assert.equal(q100Lines.length, 2, 'Apenas os 2 lançamentos pagos com compoeLcdpr=true entram no Q100');
    assert.ok(q100Lines[0]?.includes('|7486050|'), 'Receita em centavos inteiros sem vírgula');
    assert.ok(q100Lines[1]?.includes('|125025|'), 'Despesa em centavos inteiros sem vírgula');
    assert.ok(!q100Lines.some((l) => l.includes('Suprimento')), 'Suprimento jamais entra no Q100');

    const q200Lines = lines.filter((l) => l.startsWith('|Q200|'));
    assert.equal(q200Lines.length, 1);
    assert.ok(q200Lines[0]?.includes('|032026|7486050|125025|'));

    const lastLine = lines[lines.length - 1]!;
    assert.equal(lastLine, `|9999|${lines.length}|`);
    assert.equal(result.resumo.registrosIgnoradosForaLcdpr, 2);
  });

  it('sanitiza caracteres acentuados e diacríticos para ASCII/ISO-8859-1 puro compatível com o PVA da Receita Federal', () => {
    const result = gerarArquivoLcdprTxt({
      anoBase: 2026,
      cpfCnpjTitular: '123.456.789-09',
      nomeTitular: 'JOÃO GONÇALVES D’ÁVILA — PRODUTOR',
      imovel: {
        codigoImovel: '001',
        nome: 'ESTÂNCIA SÃO JOSÉ DO CORAÇÃO',
        uf: 'to',
        municipio: 'ARAGUAÍNA',
        cibNirf: '12345678',
        inscricaoEstadual: '290123456',
        tipoExploracao: 'individual',
        participacaoTitularPct: 100,
        participantesExploracao: [],
      },
      contasBancarias: [],
      movimentosCaixa: [
        {
          dataPagamento: '2026-05-12',
          codigoImovel: '001',
          codigoConta: '001',
          numeroDocumento: 'NF-99',
          tipoDocumento: '1',
          historico: 'Manutenção de poço artesiano e nutrição de precisão',
          cpfCnpjParticipante: '11222333000181',
          natureza: 'despesa',
          valorEfetivoReais: 850.0,
          compoeLcdpr: true,
          statusParcela: 'pago',
        },
      ],
    });

    assert.ok(result.conteudoTxt.includes('JOAO GONCALVES D AVILA'));
    assert.ok(result.conteudoTxt.includes('ESTANCIA SAO JOSE DO CORACAO'));
    assert.ok(result.conteudoTxt.includes('ARAGUAINA'));
    assert.ok(result.conteudoTxt.includes('Manutencao de poco artesiano e nutricao de precisao'));
    // Garante que cada caractere do arquivo possui código <= 126 (1 byte em UTF-8 e ISO-8859-1)
    assert.equal(
      Buffer.byteLength(result.conteudoTxt, 'utf8'),
      result.conteudoTxt.length,
    );
  });
});

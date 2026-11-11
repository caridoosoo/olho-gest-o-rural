import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATEGORIA_IDS } from '@olho/shared';
import {
  MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML,
  MockEmailInboundProvider,
  MockFiscalProvider,
  XmlSecurityError,
  buildDemoSandboxNfeXmls,
  calcularJanelaSegurancaSefazDfe,
  parseNfeXml,
  verifyInboundWebhookAuth,
} from './index.js';

describe('@olho/fiscal-engine - Parser XML NF-e, Inbound E-mail e Trava SEFAZ', () => {
  it('extrai chave de 44 dígitos, itens com Estoque Sombra, duplicatas <dup> e resumo amigável', () => {
    const parsed = parseNfeXml(MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML, {
      perfilFazenda: 'pecuaria',
    });

    assert.equal(parsed.chaveAcesso, '17261112345678000199550010000048211000482117');
    assert.equal(parsed.chaveAcesso.length, 44);
    assert.equal(parsed.numeroNota, 4821);
    assert.equal(parsed.emitente.documento, '12345678000199');
    assert.equal(parsed.destinatario.tipoDocumento, 'CPF');
    assert.equal(parsed.destinatario.documento, '11122233344');
    assert.equal(parsed.valores.valorTotal, 5000);
    assert.equal(parsed.itens.length, 2);

    // Item 1: Sal Mineral -> Nutrição Rebanho + Estoque Sombra ativo
    assert.equal(parsed.itens[0]?.categoriaSugeridaId, CATEGORIA_IDS.NUTRICAO_REBANHO);
    assert.equal(parsed.itens[0]?.geraEntradaEstoque, true);

    // Item 2: Dectomax -> Veterinária e Manejo + Estoque Sombra ativo
    assert.equal(parsed.itens[1]?.categoriaSugeridaId, CATEGORIA_IDS.VETERINARIA_MANEJO);
    assert.equal(parsed.itens[1]?.geraEntradaEstoque, true);

    // Boletos / Duplicatas extraídas do <cobr><dup>
    assert.equal(parsed.duplicatas.length, 2);
    assert.equal(parsed.duplicatas[0]?.dataVencimento, '2026-12-02');
    assert.equal(parsed.duplicatas[0]?.valorParcela, 2500);
    assert.equal(parsed.categoriaPrincipalSugeridaId, CATEGORIA_IDS.NUTRICAO_REBANHO);
  });

  it('normaliza Webhooks de Inbound E-mail (Cloudflare e Postmark) extraindo slug da fazenda e NF-e', () => {
    const emailSim = new MockEmailInboundProvider();

    const cfNormalized = emailSim.simularRecebimento(
      emailSim.criarPayloadCompraAgropecuaria('fazenda-vida-nova'),
    );
    assert.equal(cfNormalized.emailInboundSlug, 'fazenda-vida-nova');
    assert.equal(cfNormalized.fiscalAttachments.length, 1);
    assert.equal(
      cfNormalized.fiscalAttachments[0]?.parsedNfe?.chaveAcesso,
      '17261112345678000199550010000048211000482117',
    );

    const pmNormalized = emailSim.simularRecebimento(
      emailSim.criarPayloadCompraDieselPostmark('fazenda-vida-nova'),
    );
    assert.equal(pmNormalized.provider, 'postmark');
    assert.equal(pmNormalized.emailInboundSlug, 'fazenda-vida-nova');
    assert.equal(
      pmNormalized.fiscalAttachments[0]?.parsedNfe?.categoriaPrincipalSugeridaId,
      CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES,
    );
  });

  it('aplica trava de 65 minutos para cStat 656 ou quando ultimoNsu alcança maxNsu', () => {
    const agora = new Date('2026-11-02T15:00:00.000Z');
    const bloqueio = calcularJanelaSegurancaSefazDfe({
      cStat: '656',
      ultimoNsu: '000000000000010',
      maxNsu: '000000000000050',
      agora,
    });
    assert.equal(bloqueio.aguardarMinutos, 65);
    assert.equal(bloqueio.statusConectorSugerido, 'aguardando_janela_sefaz');

    const temMaisPaginas = calcularJanelaSegurancaSefazDfe({
      cStat: '138',
      ultimoNsu: '000000000000010',
      maxNsu: '000000000000050',
      agora,
    });
    assert.equal(temMaisPaginas.aguardarMinutos, 0);
  });

  it('emite NFP-e (CPF + IE) e consulta Distribuição DFe via MockFiscalProvider', async () => {
    const provider = new MockFiscalProvider();
    const emissao = await provider.emitirNfpe({
      ambiente: 'homologacao',
      naturezaOperacao: 'VENDA DE BOVINOS PARA ABATE',
      serie: 1,
      numeroNota: 15,
      emitente: {
        tipoDocumento: 'CPF',
        documento: '11122233344',
        inscricaoEstadual: '299887766',
        nomeRazaoSocial: 'CARLOS EDUARDO PRODUTOR RURAL',
        uf: 'TO',
      },
      destinatario: {
        tipoDocumento: 'CNPJ',
        documento: '33444555000188',
        nomeRazaoSocial: 'FRIGORIFICO TOCANTINS S/A',
        uf: 'TO',
      },
      regimeFunrural: 'comercializacao',
      numeroGta: 'TO-889911',
      itens: [
        {
          numeroItem: 1,
          codigoProduto: 'BOI-GORDO',
          descricao: 'BOVINO MACHO PARA ABATE ACIMA DE 36 MESES',
          ncm: '01022990',
          cfop: '5101',
          unidade: 'CAB',
          quantidade: 36,
          valorUnitario: 4800,
          valorTotal: 172_800,
        },
      ],
    });

    assert.equal(emissao.statusSefaz, 'autorizada');
    assert.equal(emissao.chaveAcesso?.length, 44);

    const dfe = await provider.consultarDistribuicaoDfe({
      ambiente: 'homologacao',
      documentoInteressado: '11122233344',
      ufAutor: 'TO',
      ultimoNsu: '000000000000000',
    });
    assert.equal(dfe.documentos.length, 2);
  });

  it('bloqueia payloads XML maliciosos com XXE / Billion Laughs (AppSec)', () => {
    const xxeXml = `<?xml version="1.0"?>
<!DOCTYPE foo [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
<nfeProc><NFe><infNFe Id="NFe17261112345678000199550010000048211000482117">&xxe;</infNFe></NFe></nfeProc>`;

    assert.throws(() => parseNfeXml(xxeXml), XmlSecurityError);
  });

  it('valida autenticação constante de Webhook e gera XMLs da Fazenda Modelo', () => {
    assert.equal(
      verifyInboundWebhookAuth({
        expectedSecret: 'segredo-forte-olho',
        providedSecretHeader: 'segredo-forte-olho',
      }),
      true,
    );
    assert.equal(
      verifyInboundWebhookAuth({
        expectedSecret: 'segredo-forte-olho',
        providedSecretHeader: 'segredo-invasor',
      }),
      false,
    );

    const demo = buildDemoSandboxNfeXmls('prop-123');
    const sal = parseNfeXml(demo.salMineralXml);
    const diesel = parseNfeXml(demo.dieselS10Xml);
    assert.equal(sal.itens[0]?.quantidadeComercial, 10);
    assert.equal(sal.valores.valorTotal, 1150);
    assert.equal(diesel.itens[0]?.quantidadeComercial, 600);
    assert.equal(diesel.valores.valorTotal, 3660);
  });
});

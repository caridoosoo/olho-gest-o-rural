import type {
  ConsultarDistribuicaoDfeInput,
  ConsultarDistribuicaoDfeOutput,
  EmitirNfpeInput,
  EmitirNfpeOutput,
  FiscalGatewayAdapter,
  ManifestarDestinatarioInput,
  SincronizarProdutorCertificadoInput,
  SincronizarProdutorCertificadoOutput,
} from '../ports/fiscal-gateway.port.js';

export const MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe17261112345678000199550010000048211000482117" versao="4.00">
      <ide>
        <cUF>17</cUF>
        <natOp>VENDA DE INSUMOS AGROPECUARIOS</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>4821</nNF>
        <dhEmi>2026-11-02T10:15:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>12345678000199</CNPJ>
        <xNome>AGROPECUARIA BOI FORTE COMERCIO DE INSUMOS LTDA</xNome>
        <xFant>AGRO BOI FORTE</xFant>
        <enderEmit>
          <xMun>ARAGUAINA</xMun>
          <UF>TO</UF>
        </enderEmit>
        <IE>290123456</IE>
      </emit>
      <dest>
        <CPF>11122233344</CPF>
        <xNome>CARLOS EDUARDO PRODUTOR RURAL</xNome>
        <enderDest>
          <xMun>ARAGUAINA</xMun>
          <UF>TO</UF>
        </enderDest>
        <IE>299887766</IE>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>MAT-30</cProd>
          <cEAN>7891234567890</cEAN>
          <xProd>SAL MINERAL MATSUDA FOSBOVI REPRODUCAO 30KG</xProd>
          <NCM>23099090</NCM>
          <CFOP>5102</CFOP>
          <uCom>SC</uCom>
          <qCom>40.0000</qCom>
          <vUnCom>115.000000</vUnCom>
          <vProd>4600.00</vProd>
        </prod>
      </det>
      <det nItem="2">
        <prod>
          <cProd>VAC-DECT</cProd>
          <cEAN>SEM GTIN</cEAN>
          <xProd>VERMIFUGO DECTOMAX FRASCO 500ML</xProd>
          <NCM>30049099</NCM>
          <CFOP>5102</CFOP>
          <uCom>FR</uCom>
          <qCom>2.0000</qCom>
          <vUnCom>250.000000</vUnCom>
          <vProd>500.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>5100.00</vProd>
          <vFrete>0.00</vFrete>
          <vSeg>0.00</vSeg>
          <vDesc>100.00</vDesc>
          <vNF>5000.00</vNF>
        </ICMSTot>
      </total>
      <cobr>
        <dup>
          <nDup>001</nDup>
          <dVenc>2026-12-02</dVenc>
          <vDup>2500.00</vDup>
        </dup>
        <dup>
          <nDup>002</nDup>
          <dVenc>2027-01-02</dVenc>
          <vDup>2500.00</vDup>
        </dup>
      </cobr>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <chNFe>17261112345678000199550010000048211000482117</chNFe>
      <nProt>117260000998877</nProt>
      <cStat>100</cStat>
      <xMotivo>Autorizado o uso da NF-e</xMotivo>
    </infProt>
  </protNFe>
</nfeProc>`;

export const MOCK_NFE_DIESEL_POSTO_XML = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe17261198765432000110550010000192001001920014" versao="4.00">
      <ide>
        <cUF>17</cUF>
        <natOp>VENDA DE COMBUSTIVEL A CONSUMIDOR</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>19200</nNF>
        <dhEmi>2026-11-02T14:20:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>98765432000110</CNPJ>
        <xNome>AUTO POSTO ESTRADA DO BOI LTDA</xNome>
        <xFant>POSTO ESTRADA DO BOI</xFant>
        <enderEmit>
          <xMun>ARAGUAINA</xMun>
          <UF>TO</UF>
        </enderEmit>
        <IE>290654321</IE>
      </emit>
      <dest>
        <CPF>11122233344</CPF>
        <xNome>CARLOS EDUARDO PRODUTOR RURAL</xNome>
        <enderDest>
          <xMun>ARAGUAINA</xMun>
          <UF>TO</UF>
        </enderDest>
        <IE>299887766</IE>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>S10</cProd>
          <cEAN>SEM GTIN</cEAN>
          <xProd>OLEO DIESEL B S10</xProd>
          <NCM>27101921</NCM>
          <CFOP>5656</CFOP>
          <uCom>L</uCom>
          <qCom>500.0000</qCom>
          <vUnCom>6.100000</vUnCom>
          <vProd>3050.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>3050.00</vProd>
          <vFrete>0.00</vFrete>
          <vSeg>0.00</vSeg>
          <vDesc>0.00</vDesc>
          <vNF>3050.00</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <chNFe>17261198765432000110550010000192001001920014</chNFe>
      <nProt>117260000998901</nProt>
      <cStat>100</cStat>
      <xMotivo>Autorizado o uso da NF-e</xMotivo>
    </infProt>
  </protNFe>
</nfeProc>`;

/**
 * Gera os 2 XMLs da "Fazenda Modelo" (Sandbox Instantâneo no Onboarding):
 * 1) Compra de 10 sc de Sal Mineral Matsuda 30kg (R$ 1.150,00)
 * 2) Compra de 600 L de Óleo Diesel B S10 (R$ 3.660,00)
 * As chaves de 44 dígitos recebem sufixo numérico derivado do `seedKey` da fazenda para evitar colisão.
 */
export function buildDemoSandboxNfeXmls(seedKey: string): {
  salMineralXml: string;
  dieselS10Xml: string;
} {
  let hashNum = 0;
  for (let i = 0; i < seedKey.length; i++) {
    hashNum = (hashNum * 31 + seedKey.charCodeAt(i)) % 1_000_000_000;
  }
  const suffix9 = String(Math.abs(hashNum)).padStart(9, '0');
  const chaveSal = `17261112345678000199550010000010101${suffix9}`; // 35 + 9 = 44 dígitos
  const chaveDiesel = `17261198765432000110550010000020201${suffix9}`; // 35 + 9 = 44 dígitos

  const salMineralXml = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe${chaveSal}" versao="4.00">
      <ide>
        <cUF>17</cUF>
        <natOp>VENDA DE INSUMOS AGROPECUARIOS</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>1010</nNF>
        <dhEmi>2026-11-03T08:30:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>12345678000199</CNPJ>
        <xNome>AGROPECUARIA BOI FORTE COMERCIO DE INSUMOS LTDA</xNome>
        <xFant>AGRO BOI FORTE</xFant>
        <enderEmit><xMun>ARAGUAINA</xMun><UF>TO</UF></enderEmit>
        <IE>290123456</IE>
      </emit>
      <dest>
        <CPF>11122233344</CPF>
        <xNome>FAZENDA MODELO OLHO (DEMONSTRACAO)</xNome>
        <enderDest><xMun>ARAGUAINA</xMun><UF>TO</UF></enderDest>
        <IE>299887766</IE>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>MAT-30</cProd>
          <cEAN>7891234567890</cEAN>
          <xProd>SAL MINERAL MATSUDA FOSBOVI 30KG</xProd>
          <NCM>23099090</NCM>
          <CFOP>5102</CFOP>
          <uCom>SC</uCom>
          <qCom>10.0000</qCom>
          <vUnCom>115.000000</vUnCom>
          <vProd>1150.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>1150.00</vProd>
          <vFrete>0.00</vFrete>
          <vSeg>0.00</vSeg>
          <vDesc>0.00</vDesc>
          <vNF>1150.00</vNF>
        </ICMSTot>
      </total>
      <cobr>
        <dup>
          <nDup>001</nDup>
          <dVenc>2026-12-03</dVenc>
          <vDup>1150.00</vDup>
        </dup>
      </cobr>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <chNFe>${chaveSal}</chNFe>
      <nProt>117260000101001</nProt>
      <cStat>100</cStat>
      <xMotivo>Autorizado o uso da NF-e</xMotivo>
    </infProt>
  </protNFe>
</nfeProc>`;

  const dieselS10Xml = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe${chaveDiesel}" versao="4.00">
      <ide>
        <cUF>17</cUF>
        <natOp>VENDA DE COMBUSTIVEL</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>2020</nNF>
        <dhEmi>2026-11-03T09:15:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>98765432000110</CNPJ>
        <xNome>AUTO POSTO ESTRADA DO BOI LTDA</xNome>
        <xFant>POSTO ESTRADA DO BOI</xFant>
        <enderEmit><xMun>ARAGUAINA</xMun><UF>TO</UF></enderEmit>
        <IE>290654321</IE>
      </emit>
      <dest>
        <CPF>11122233344</CPF>
        <xNome>FAZENDA MODELO OLHO (DEMONSTRACAO)</xNome>
        <enderDest><xMun>ARAGUAINA</xMun><UF>TO</UF></enderDest>
        <IE>299887766</IE>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>S10</cProd>
          <cEAN>SEM GTIN</cEAN>
          <xProd>OLEO DIESEL B S10</xProd>
          <NCM>27101921</NCM>
          <CFOP>5656</CFOP>
          <uCom>L</uCom>
          <qCom>600.0000</qCom>
          <vUnCom>6.100000</vUnCom>
          <vProd>3660.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>3660.00</vProd>
          <vFrete>0.00</vFrete>
          <vSeg>0.00</vSeg>
          <vDesc>0.00</vDesc>
          <vNF>3660.00</vNF>
        </ICMSTot>
      </total>
      <cobr>
        <dup>
          <nDup>001</nDup>
          <dVenc>2026-11-18</dVenc>
          <vDup>1830.00</vDup>
        </dup>
        <dup>
          <nDup>002</nDup>
          <dVenc>2026-12-18</dVenc>
          <vDup>1830.00</vDup>
        </dup>
      </cobr>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <chNFe>${chaveDiesel}</chNFe>
      <nProt>117260000202002</nProt>
      <cStat>100</cStat>
      <xMotivo>Autorizado o uso da NF-e</xMotivo>
    </infProt>
  </protNFe>
</nfeProc>`;

  return { salMineralXml, dieselS10Xml };
}

/**
 * Adapter Fiscal 100% Local (Zero Custo) para desenvolvimento e testes ponta a ponta
 * sem depender de credenciais da Nuvem Fiscal, Focus NFe ou SEFAZ em homologação.
 */
export class MockFiscalProvider implements FiscalGatewayAdapter {
  public readonly providerName = 'mock' as const;
  private readonly notasEmitidas = new Map<string, EmitirNfpeOutput>();

  async sincronizarProdutorCertificado(
    input: SincronizarProdutorCertificadoInput,
  ): Promise<SincronizarProdutorCertificadoOutput> {
    const validade = new Date(Date.now() + 365 * 24 * 60 * 60_000).toISOString();
    return {
      provider: 'mock',
      gatewayExternalId: `mock-emp-${input.documento}-${input.uf.toLowerCase()}`,
      certificadoValidoAte: validade,
    };
  }

  async emitirNfpe(input: EmitirNfpeInput): Promise<EmitirNfpeOutput> {
    const doc14 = input.emitente.documento.replace(/\D/g, '').padStart(14, '0');
    const serie3 = String(input.serie).padStart(3, '0');
    const num9 = String(input.numeroNota).padStart(9, '0');
    // Monta chave sintética determinística de 44 dígitos
    const chaveAcesso = `172611${doc14}55${serie3}${num9}1000000019`.slice(0, 44);
    const gatewayExternalId = `mock-nfpe-${input.serie}-${input.numeroNota}`;
    const total = input.itens.reduce((acc, item) => acc + item.valorTotal, 0);

    const output: EmitirNfpeOutput = {
      provider: 'mock',
      gatewayExternalId,
      statusSefaz: 'autorizada',
      chaveAcesso,
      protocoloAutorizacao: `11726${String(Date.now()).slice(-10)}`,
      danfePdfUrl: `https://mock.olho.agro/danfe/${chaveAcesso}.pdf`,
      mensagemSefaz: `Autorizado o uso da NFP-e (Simulador Local OLHO - Total R$ ${total.toFixed(2)})`,
    };

    this.notasEmitidas.set(gatewayExternalId, output);
    return output;
  }

  async consultarNfpe(gatewayExternalId: string): Promise<EmitirNfpeOutput> {
    const found = this.notasEmitidas.get(gatewayExternalId);
    if (!found) {
      return {
        provider: 'mock',
        gatewayExternalId,
        statusSefaz: 'rejeitada',
        mensagemSefaz: 'Nota não localizada no MockFiscalProvider.',
      };
    }
    return found;
  }

  async cancelarNfpe(params: {
    gatewayExternalId: string;
    chaveAcesso: string;
    justificativa: string;
  }): Promise<{ cancelada: boolean; protocolo?: string; mensagemSefaz?: string }> {
    if (params.justificativa.trim().length < 15) {
      return {
        cancelada: false,
        mensagemSefaz: 'A SEFAZ exige justificativa de cancelamento com pelo menos 15 caracteres.',
      };
    }
    const atual = this.notasEmitidas.get(params.gatewayExternalId);
    if (atual) {
      this.notasEmitidas.set(params.gatewayExternalId, {
        ...atual,
        statusSefaz: 'cancelada',
      });
    }
    return {
      cancelada: true,
      protocolo: `13526${String(Date.now()).slice(-10)}`,
      mensagemSefaz: 'Cancelamento de NFP-e homologado (Mock).',
    };
  }

  async consultarDistribuicaoDfe(
    input: ConsultarDistribuicaoDfeInput,
  ): Promise<ConsultarDistribuicaoDfeOutput> {
    const cursorAtual = Number(input.ultimoNsu.replace(/\D/g, '') || '0');
    if (cursorAtual >= 2) {
      return {
        cStat: '137',
        xMotivo: 'Nenhum documento localizado para o destinatário',
        ultimoNsu: '000000000000002',
        maxNsu: '000000000000002',
        documentos: [],
      };
    }

    return {
      cStat: '138',
      xMotivo: 'Documento(s) localizado(s)',
      ultimoNsu: '000000000000002',
      maxNsu: '000000000000002',
      documentos: [
        {
          nsu: '000000000000001',
          schema: 'procNFe',
          chaveAcesso: '17261112345678000199550010000048211000482117',
          emitenteDocumento: '12345678000199',
          emitenteNome: 'AGROPECUARIA BOI FORTE COMERCIO DE INSUMOS LTDA',
          valorTotal: 5000.0,
          dataEmissao: '2026-11-02T10:15:00-03:00',
          xmlConteudo: MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML,
        },
        {
          nsu: '000000000000002',
          schema: 'procNFe',
          chaveAcesso: '17261198765432000110550010000192001001920014',
          emitenteDocumento: '98765432000110',
          emitenteNome: 'AUTO POSTO ESTRADA DO BOI LTDA',
          valorTotal: 3050.0,
          dataEmissao: '2026-11-02T14:20:00-03:00',
          xmlConteudo: MOCK_NFE_DIESEL_POSTO_XML,
        },
      ],
    };
  }

  async manifestarDestinatario(
    input: ManifestarDestinatarioInput,
  ): Promise<{ registrado: boolean; protocolo?: string; mensagemSefaz?: string }> {
    return {
      registrado: true,
      protocolo: `89126${input.chaveAcesso.slice(-10)}`,
      mensagemSefaz: `Evento ${input.tipoManifestacao} vinculado à NF-e (Mock).`,
    };
  }
}

import type {
  ParticipanteExploracaoInput,
  TipoExploracaoImovel,
  TipoVinculoParticipanteLcdpr,
} from '@olho/shared';

export interface LcdprImovelInput {
  codigoImovel: string; // Ex.: '001'
  nome: string;
  uf: string;
  municipio: string;
  cibNirf?: string | null;
  inscricaoEstadual?: string | null;
  tipoExploracao: TipoExploracaoImovel;
  participacaoTitularPct: number;
  participantesExploracao: ParticipanteExploracaoInput[];
}

export interface LcdprContaBancariaInput {
  codigoConta: string; // Ex.: '001'
  codigoBancoFebraban?: string | null;
  agencia?: string | null;
  contaNumero?: string | null;
  nome: string;
}

export interface LcdprMovimentoCaixaInput {
  dataPagamento: string; // YYYY-MM-DD
  codigoImovel: string;
  codigoConta: string;
  numeroDocumento: string;
  tipoDocumento: '1' | '2' | '3' | '4' | '5' | '6'; // 1=NF, 2=Fatura, 3=Recibo, 4=Contrato, 5=Folha, 6=Outros
  historico: string;
  cpfCnpjParticipante: string;
  natureza: 'receita' | 'despesa' | 'transferencia_interna';
  valorEfetivoReais: number;
  compoeLcdpr: boolean;
  statusParcela: 'pendente' | 'pago' | 'cancelado';
}

export interface GerarArquivoLcdprParams {
  anoBase: number;
  cpfCnpjTitular: string;
  nomeTitular: string;
  imovel: LcdprImovelInput;
  contasBancarias: LcdprContaBancariaInput[];
  movimentosCaixa: LcdprMovimentoCaixaInput[];
}

export interface ArquivoLcdprResult {
  nomeArquivo: string;
  conteudoTxt: string;
  resumo: {
    anoBase: number;
    totalLinhas: number;
    quantidadeQ100: number;
    quantidadeQ200: number;
    registrosIgnoradosForaLcdpr: number;
    totalEntradasCentavos: number;
    totalSaidasCentavos: number;
    saldoFinalCentavos: number;
  };
}

function apenasDigitos(val: string | null | undefined): string {
  return (val ?? '').replace(/\D/g, '');
}

/**
 * Sanitiza campos alfanuméricos do LCDPR removendo pipes, quebras de linha e
 * diacríticos/acentos multi-byte UTF-8 para garantir 100% de compatibilidade
 * byte-a-byte com o PVA da Receita Federal (padrão ASCII / ISO-8859-1 / Windows-1252).
 */
export function sanitizarTextoAsciiLcdpr(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\|/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 200);
}

function limparPipe(texto: string): string {
  return sanitizarTextoAsciiLcdpr(texto);
}

/** Converte R$ para centavos inteiros sem vírgula nem ponto (padrão Receita Federal LCDPR) */
export function reaisParaCentavosLcdpr(valorReais: number): number {
  return Math.max(0, Math.round(Math.abs(valorReais) * 100));
}

/** Formata percentual para 5 dígitos inteiros (ex.: 100,00% -> 10000; 60,00% -> 06000) */
function formatarPercentualLcdpr(pct: number): string {
  const centesimos = Math.round(pct * 100);
  return String(centesimos).padStart(5, '0');
}

function formatarDataDdmmaaaa(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  return `${d ?? '01'}${m ?? '01'}${y ?? '2026'}`;
}

function codigoTipoExploracaoRf(tipo: TipoExploracaoImovel): string {
  const map: Record<TipoExploracaoImovel, string> = {
    individual: '1',
    condominio: '2',
    arrendamento: '3',
    parceria: '4',
    comodato: '5',
  };
  return map[tipo] ?? '1';
}

function codigoVinculoTerceiroRf(vinculo: TipoVinculoParticipanteLcdpr): string {
  const map: Record<TipoVinculoParticipanteLcdpr, string> = {
    condomino: '1',
    arrendador: '2',
    parceiro_outorgante: '3',
    parceiro_outorgado: '3',
    comodante: '4',
  };
  return map[vinculo] ?? '1';
}

/**
 * Gerador Determinístico do Livro Caixa Digital do Produtor Rural (LCDPR v1.3 Receita Federal)
 * Blocos: |0000|, |0010|, |0030|, |0040|, |0045|, |0050|, |Q100|, |Q200| e |9999|.
 */
export function gerarArquivoLcdprTxt(params: GerarArquivoLcdprParams): ArquivoLcdprResult {
  const docTitular = apenasDigitos(params.cpfCnpjTitular) || '00000000000';
  const nomeTitular = limparPipe(params.nomeTitular || 'PRODUTOR RURAL TITULAR');
  const dtIni = `0101${params.anoBase}`;
  const dtFin = `3112${params.anoBase}`;

  const linhas: string[] = [];

  // Bloco 0000 — Abertura do Arquivo Digital e Identificação da Pessoa Física
  linhas.push(`|0000|LCDPR|0013|${docTitular}|${nomeTitular}|0|00000|${dtIni}|${dtFin}|`);
  // Bloco 0010 — Forma de Apuração (1 = Livro Caixa)
  linhas.push(`|0010|1|`);
  // Bloco 0030 — Dados Cadastrais Simplificados
  linhas.push(
    `|0030|ZONA RURAL|SN|SEDE|${limparPipe(params.imovel.municipio)}|${params.imovel.uf.toUpperCase()}|00000000|0000000000|fiscal@olho.agro|`,
  );

  // Bloco 0040 — Cadastro dos Imóveis Rurais
  const codImovel = params.imovel.codigoImovel.padStart(3, '0');
  const nirf = apenasDigitos(params.imovel.cibNirf).padStart(8, '0').slice(0, 8);
  const ie = apenasDigitos(params.imovel.inscricaoEstadual) || 'ISENTO';
  const tpExpl = codigoTipoExploracaoRf(params.imovel.tipoExploracao);
  const partTitular = formatarPercentualLcdpr(params.imovel.participacaoTitularPct);

  linhas.push(
    `|0040|${codImovel}|BR|BRL|${nirf}|0000000000000|${ie}|${limparPipe(params.imovel.nome)}|ZONA RURAL|SN||SEDE|${params.imovel.uf.toUpperCase()}|${limparPipe(params.imovel.municipio)}|00000000|${tpExpl}|${partTitular}|`,
  );

  // Bloco 0045 — Cadastro de Terceiros (Condomínio / Parceria / Arrendamento)
  for (const part of params.imovel.participantesExploracao) {
    linhas.push(
      `|0045|${codImovel}|${codigoVinculoTerceiroRf(part.tipoVinculo)}|${apenasDigitos(part.cpfCnpj)}|${limparPipe(part.nomeRazaoSocial)}|${formatarPercentualLcdpr(part.percentual)}|`,
    );
  }

  // Bloco 0050 — Cadastro das Contas Bancárias do Produtor Rural
  const contasEfetivas =
    params.contasBancarias.length > 0
      ? params.contasBancarias
      : [
          {
            codigoConta: '001',
            codigoBancoFebraban: '001',
            agencia: '0001',
            contaNumero: '000010',
            nome: 'Conta Principal Fazenda',
          },
        ];

  for (const c of contasEfetivas) {
    const codConta = c.codigoConta.padStart(3, '0');
    const febraban = (apenasDigitos(c.codigoBancoFebraban) || '001').padStart(3, '0').slice(0, 3);
    const ag = (apenasDigitos(c.agencia) || '0001').padStart(4, '0').slice(0, 4);
    const numConta = apenasDigitos(c.contaNumero) || '000001';
    linhas.push(`|0050|${codConta}|BR|${febraban}|${limparPipe(c.nome)}|${ag}|${numConta}|`);
  }

  // Filtragem estrita do Regime de Caixa do LCDPR:
  // 1) statusParcela === 'pago'
  // 2) dentro do anoBase
  // 3) compoeLcdpr === true e natureza in ('receita', 'despesa') — exclui Suprimento e gastos pessoais!
  let registrosIgnoradosForaLcdpr = 0;
  const elegiveis = params.movimentosCaixa.filter((m) => {
    const anoPagto = Number(m.dataPagamento.slice(0, 4));
    const valido =
      m.statusParcela === 'pago' &&
      anoPagto === params.anoBase &&
      m.compoeLcdpr === true &&
      (m.natureza === 'receita' || m.natureza === 'despesa');
    if (!valido) registrosIgnoradosForaLcdpr++;
    return valido;
  });

  elegiveis.sort((a, b) => a.dataPagamento.localeCompare(b.dataPagamento));

  let saldoAcumuladoCentavos = 0;
  let totalEntradasCentavos = 0;
  let totalSaidasCentavos = 0;

  // Mapa mensal MMAAAA -> { entradas, saidas }
  const resumoMensal = new Map<string, { entradas: number; saidas: number }>();

  for (const mov of elegiveis) {
    const centavos = reaisParaCentavosLcdpr(mov.valorEfetivoReais);
    const tipoLanc = mov.natureza === 'receita' ? '1' : '2'; // 1=Receita, 2=Despesa Custeio/Investimento
    const vlEntrada = mov.natureza === 'receita' ? centavos : 0;
    const vlSaida = mov.natureza === 'despesa' ? centavos : 0;

    totalEntradasCentavos += vlEntrada;
    totalSaidasCentavos += vlSaida;
    saldoAcumuladoCentavos += vlEntrada - vlSaida;

    const natSaldo = saldoAcumuladoCentavos >= 0 ? 'P' : 'N';
    const saldoAbsCentavos = Math.abs(saldoAcumuladoCentavos);
    const docPart = apenasDigitos(mov.cpfCnpjParticipante) || docTitular;

    linhas.push(
      `|Q100|${formatarDataDdmmaaaa(mov.dataPagamento)}|${mov.codigoImovel.padStart(3, '0')}|${mov.codigoConta.padStart(3, '0')}|${limparPipe(mov.numeroDocumento || 'SN')}|${mov.tipoDocumento}|${limparPipe(mov.historico)}|${docPart}|${tipoLanc}|${vlEntrada}|${vlSaida}|${saldoAbsCentavos}|${natSaldo}|`,
    );

    const mesAno = `${mov.dataPagamento.slice(5, 7)}${mov.dataPagamento.slice(0, 4)}`;
    const bucket = resumoMensal.get(mesAno) ?? { entradas: 0, saidas: 0 };
    bucket.entradas += vlEntrada;
    bucket.saidas += vlSaida;
    resumoMensal.set(mesAno, bucket);
  }

  // Bloco Q200 — Resumo Mensal do Demonstrativo do Resultado da Atividade Rural
  let acumuladoQ200 = 0;
  let quantidadeQ200 = 0;
  for (const [mesAno, valores] of resumoMensal.entries()) {
    acumuladoQ200 += valores.entradas - valores.saidas;
    const natMes = acumuladoQ200 >= 0 ? 'P' : 'N';
    linhas.push(
      `|Q200|${mesAno}|${valores.entradas}|${valores.saidas}|${Math.abs(acumuladoQ200)}|${natMes}|`,
    );
    quantidadeQ200++;
  }

  // Bloco 9999 — Encerramento do Arquivo Digital (inclui a própria linha 9999 na contagem!)
  const totalLinhas = linhas.length + 1;
  linhas.push(`|9999|${totalLinhas}|`);

  const conteudoTxt = `${linhas.join('\r\n')}\r\n`;
  const nomeArquivo = `LCDPR_${params.anoBase}_${docTitular}.txt`;

  return {
    nomeArquivo,
    conteudoTxt,
    resumo: {
      anoBase: params.anoBase,
      totalLinhas,
      quantidadeQ100: elegiveis.length,
      quantidadeQ200,
      registrosIgnoradosForaLcdpr,
      totalEntradasCentavos,
      totalSaidasCentavos,
      saldoFinalCentavos: saldoAcumuladoCentavos,
    },
  };
}

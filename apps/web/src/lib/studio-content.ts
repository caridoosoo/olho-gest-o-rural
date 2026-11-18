import type {
  CentroOperacionalView,
  EspelhoRebanhoView,
  InsumoEstoqueView,
  ItemExtratoPersistidoView,
  LancamentoView,
  NotaCard1ToqueView,
  PainelContratosBarterView,
  PainelCustosOperacionaisView,
  PropriedadeView,
  ResumoCaixaView,
  StatusFiscalPropriedadeView,
} from './types';

/* ------------------------------------------------------------------ */
/* Fotografias reais (Unsplash License, uso comercial permitido)       */
/* ------------------------------------------------------------------ */

function unsplash(id: string, largura: number): string {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${largura}&q=75`;
}

export interface FotoRural {
  src: string;
  alt: string;
}

export const FOTOS: Record<
  'heroGado' | 'trator' | 'campo' | 'rebanho' | 'lavoura' | 'milho' | 'login',
  FotoRural
> = {
  heroGado: {
    src: unsplash('photo-1596733430284-f7437764b1a9', 1600),
    alt: 'Gado Nelore branco em pasto verde aberto sob céu claro na fazenda',
  },
  trator: {
    src: unsplash('photo-1594771804886-a933bb2d609b', 1200),
    alt: 'Trator agrícola trabalhando em campo aberto sob céu claro',
  },
  campo: {
    src: unsplash('photo-1605000797499-95a51c5269ae', 900),
    alt: 'Equipe de campo caminhando entre as fileiras da lavoura no início da manhã',
  },
  rebanho: {
    src: unsplash('photo-1500595046743-cd271d694d30', 1100),
    alt: 'Gado de corte reunido no pasto ao entardecer com luz dourada no horizonte',
  },
  lavoura: {
    src: unsplash('photo-1560493676-04071c5f467b', 1200),
    alt: 'Linhas verdes de plantio em talhão de lavoura comercial sob céu limpo',
  },
  milho: {
    src: unsplash('photo-1625246333195-78d9c38ad449', 900),
    alt: 'Plantas de milho jovens alinhadas no talhão vistas rente ao solo',
  },
  login: {
    src: unsplash('photo-1500382017468-9049fed747ef', 1400),
    alt: 'Pasto dourado ao pôr do sol com raios solares cruzando o horizonte da fazenda',
  },
};

/* ------------------------------------------------------------------ */
/* Planos comerciais (valores de referência do programa piloto)        */
/* ------------------------------------------------------------------ */

export interface PlanoComercial {
  id: 'essencial' | 'completa' | 'contador';
  nome: string;
  publico: string;
  preco: string;
  periodo: string;
  destaque: boolean;
  itens: string[];
}

export const PLANOS: PlanoComercial[] = [
  {
    id: 'essencial',
    nome: 'Essencial',
    publico: 'Para pequenas e médias propriedades',
    preco: 'R$ 59',
    periodo: '/mês',
    destaque: false,
    itens: [
      'Recebimento automático de NF-e (SEFAZ)',
      'Lançamento por áudio e foto de recibo',
      'Livro-caixa, galpão e rebanho',
      'Conciliação bancária OFX e CSV',
    ],
  },
  {
    id: 'completa',
    nome: 'Gestão Completa',
    publico: 'Operação fiscal, bancária e pecuária completa',
    preco: 'R$ 189',
    periodo: '/mês',
    destaque: true,
    itens: [
      'Tudo do plano Essencial',
      'Emissor de NFP-e em 45 segundos',
      'Contratos de grãos e trava de barter',
      'Acesso do contador e exportação LCDPR',
    ],
  },
  {
    id: 'contador',
    nome: 'Parceiro Contábil',
    publico: 'Para escritórios e contadores rurais',
    preco: 'R$ 0',
    periodo: '/mês',
    destaque: false,
    itens: [
      'Acesso dedicado somente leitura',
      'Auditoria fiscal e malha fina rural',
      'Download do arquivo oficial LCDPR (.txt)',
      'Painel multi-fazenda para clientes',
    ],
  },
];

export const GARANTIAS_COMERCIAIS: string[] = [
  'Cancelamento imediato dentro do próprio painel.',
  'Sem fidelidade, sem taxa de implantação e sem cobrança oculta.',
  'Preço fixo por propriedade, com impostos já incluídos.',
  'Seus dados pertencem à fazenda: exportação completa em JSON (LGPD) a qualquer momento.',
];

/* ------------------------------------------------------------------ */
/* Navegação do Command Center                                         */
/* ------------------------------------------------------------------ */

export type VistaDashboard =
  | 'visao'
  | 'notas'
  | 'copiloto'
  | 'rebanho'
  | 'custos'
  | 'conciliacao'
  | 'lcdpr'
  | 'fazenda';

export interface ItemNavegacao {
  id: VistaDashboard;
  rotulo: string;
}

export interface GrupoNavegacao {
  titulo: string;
  itens: ItemNavegacao[];
}

export const GRUPOS_NAVEGACAO: GrupoNavegacao[] = [
  {
    titulo: 'Operação diária',
    itens: [
      { id: 'visao', rotulo: 'Visão Geral & Caixa' },
      { id: 'notas', rotulo: 'Notas Fiscais Recebidas' },
      { id: 'copiloto', rotulo: 'Áudio & Foto no Campo' },
    ],
  },
  {
    titulo: 'Produção & campo',
    itens: [
      { id: 'rebanho', rotulo: 'Rebanho & Emissor NFP-e' },
      { id: 'custos', rotulo: 'Custos, Tratores & Galpão' },
    ],
  },
  {
    titulo: 'Financeiro & fiscal',
    itens: [
      { id: 'conciliacao', rotulo: 'Conciliação & Barter' },
      { id: 'lcdpr', rotulo: 'Contador & LCDPR' },
      { id: 'fazenda', rotulo: 'Fazenda & Privacidade' },
    ],
  },
];

export function localizarItemNavegacao(
  id: VistaDashboard,
): { grupo: string; rotulo: string } {
  for (const g of GRUPOS_NAVEGACAO) {
    const item = g.itens.find((i) => i.id === id);
    if (item) return { grupo: g.titulo, rotulo: item.rotulo };
  }
  return { grupo: 'Operação diária', rotulo: 'Visão Geral & Caixa' };
}

/* ------------------------------------------------------------------ */
/* Agregações visuais do dashboard (somente dados já carregados)       */
/* ------------------------------------------------------------------ */

const MESES_ABREV = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez',
] as const;

export interface FluxoMensal {
  mes: string;
  rotulo: string;
  receitas: number;
  despesas: number;
}

export function agruparFluxoMensal(
  lancamentos: LancamentoView[],
  maximoMeses = 6,
): FluxoMensal[] {
  const mapa = new Map<string, FluxoMensal>();

  for (const l of lancamentos) {
    if (l.natureza === 'transferencia_interna') continue;
    const p1 = l.parcelas[0];
    const data = (p1?.dataPagamento ?? p1?.dataVencimento ?? '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(data)) continue;

    const mesNumero = Number(data.slice(5, 7));
    const atual = mapa.get(data) ?? {
      mes: data,
      rotulo: `${MESES_ABREV[mesNumero - 1] ?? data.slice(5)}/${data.slice(2, 4)}`,
      receitas: 0,
      despesas: 0,
    };
    if (l.natureza === 'receita') atual.receitas += l.valorTotal;
    else atual.despesas += l.valorTotal;
    mapa.set(data, atual);
  }

  return [...mapa.values()]
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .slice(-maximoMeses)
    .map((m) => ({
      ...m,
      receitas: Number(m.receitas.toFixed(2)),
      despesas: Number(m.despesas.toFixed(2)),
    }));
}

export interface ParcelaComposicao {
  nome: string;
  total: number;
  percentual: number;
}

export function agruparDespesasPorCategoria(
  lancamentos: LancamentoView[],
  nomeDaCategoria: (categoriaId: string) => string,
  maximoItens = 6,
): ParcelaComposicao[] {
  const mapa = new Map<string, number>();
  let totalGeral = 0;

  for (const l of lancamentos) {
    if (l.natureza !== 'despesa') continue;
    const nome = nomeDaCategoria(l.categoriaId);
    mapa.set(nome, (mapa.get(nome) ?? 0) + l.valorTotal);
    totalGeral += l.valorTotal;
  }
  if (totalGeral <= 0) return [];

  return [...mapa.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maximoItens)
    .map(([nome, total]) => ({
      nome,
      total: Number(total.toFixed(2)),
      percentual: Number(((total / totalGeral) * 100).toFixed(1)),
    }));
}

/** Largura (0 a 100) de uma barra proporcional ao maior valor da série. */
export function percentualDaBarra(valor: number, maximo: number): number {
  if (!Number.isFinite(valor) || !Number.isFinite(maximo) || maximo <= 0 || valor <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(2, Math.round((valor / maximo) * 100)));
}

export interface FluxoBifurcado {
  percentualEntrou: number;
  percentualSaiu: number;
  /** Espessura (0 a 1) de cada ramo em relação à barra de origem. */
  alturaEntrou: number;
  alturaSaiu: number;
}

/** Divide a barra de origem entre o que entrou e o que saiu (soma sempre 100). */
export function calcularFluxoBifurcado(entrou: number, saiu: number): FluxoBifurcado {
  const e = Number.isFinite(entrou) && entrou > 0 ? entrou : 0;
  const s = Number.isFinite(saiu) && saiu > 0 ? saiu : 0;
  const total = e + s;
  if (total <= 0) {
    return { percentualEntrou: 0, percentualSaiu: 0, alturaEntrou: 0.5, alturaSaiu: 0.5 };
  }
  const percentualEntrou = Math.round((e / total) * 100);
  const percentualSaiu = 100 - percentualEntrou;
  return {
    percentualEntrou,
    percentualSaiu,
    alturaEntrou: Math.max(0.08, e / total),
    alturaSaiu: Math.max(0.08, s / total),
  };
}

/* ------------------------------------------------------------------ */
/* Tradutor de erros de rede + Snapshot Offline-First da Fazenda Demo  */
/* ------------------------------------------------------------------ */

export const UFS_BRASIL: readonly string[] = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function traduzirErroRede(err: unknown): string {
  if (err instanceof Error) {
    if (/failed to fetch|networkerror|load failed|fetch/i.test(err.message)) {
      return 'Sem resposta do servidor local. Você pode entrar direto na Fazenda Modelo offline agora mesmo.';
    }
    return err.message;
  }
  return 'Não foi possível completar a solicitação agora. Tente novamente ou use a Fazenda Modelo.';
}

export interface SnapshotFazendaModeloLocal {
  accessToken: string;
  propriedade: PropriedadeView;
  resumoCaixa: ResumoCaixaView;
  notasPendentes: NotaCard1ToqueView[];
  centros: CentroOperacionalView[];
  lancamentos: LancamentoView[];
  itensEstoque: InsumoEstoqueView[];
  espelhoRebanho: EspelhoRebanhoView;
  custosOperacionais: PainelCustosOperacionaisView;
  statusFiscal: StatusFiscalPropriedadeView;
  contaConciliacaoId: string;
  itensConciliacaoPendentes: ItemExtratoPersistidoView[];
  painelBarter: PainelContratosBarterView;
}

export function criarSnapshotFazendaModeloLocal(custom?: {
  nomePropriedade?: string;
  municipio?: string;
  uf?: string;
  perfilProdutivo?: 'pecuaria' | 'lavoura' | 'misto';
}): SnapshotFazendaModeloLocal {
  const propId = 'prop-vida-nova-demo';
  const tenantId = 'tenant-vida-nova';
  const contaBancoId = 'conta-sicredi-principal';
  const contaMaoId = 'conta-mao-vaqueiro';
  const nomeProp = custom?.nomePropriedade?.trim() || 'Fazenda Vida Nova';
  const munProp = custom?.municipio?.trim() || 'Araguaína';
  const ufProp = custom?.uf?.trim() || 'TO';
  const perfilProp = custom?.perfilProdutivo ?? 'misto';

  const propriedade: PropriedadeView = {
    id: propId,
    tenantId,
    nome: nomeProp,
    municipio: munProp,
    uf: ufProp,
    areaTotalHa: 320,
    perfilProdutivo: perfilProp,
    modoInterface: 'completo',
    emailInboundSlug: 'vida-nova',
    emailInboundEndereco: 'vida-nova@notas.olho.agro',
    modeloDemonstracao: true,
    estoqueAtivo: true,
    estoqueConferenciaInicialPendente: false,
  };

  const resumoCaixa: ResumoCaixaView = {
    propriedadeId: propId,
    receitaBruta: 119382.74,
    impostosRetidosFonte: 1790.74,
    entradasLiquidasCaixa: 117592.0,
    saidasAtividadeRural: 17639.0,
    saidasNaoDedutiveisPessoais: 0,
    resultadoLiquidoFazenda: 99953.0,
    contas: [
      {
        id: contaBancoId,
        tenantId,
        propriedadeId: propId,
        nome: 'Conta Banco Principal (Sicredi)',
        tipo: 'banco',
        saldoInicial: 45000.0,
        saldoAtualEstimado: 144953.0,
      },
      {
        id: contaMaoId,
        tenantId,
        propriedadeId: propId,
        nome: 'Suprimento de Caixa na Mão do Gerente',
        tipo: 'suprimento_caixa',
        saldoInicial: 1500.0,
        saldoAtualEstimado: 1500.0,
      },
    ],
  };

  const centros: CentroOperacionalView[] = [
    {
      id: 'centro-mombaca-01',
      tenantId,
      propriedadeId: propId,
      nome: 'Pasto Mombaça 01',
      tipo: 'pasto',
      areaHa: 140,
    },
    {
      id: 'centro-talhao-soja',
      tenantId,
      propriedadeId: propId,
      nome: 'Talhão Cerrado 02 (Soja/Milho)',
      tipo: 'talhao_lavoura',
      areaHa: 180,
    },
    {
      id: 'centro-trator-jd',
      tenantId,
      propriedadeId: propId,
      nome: 'Trator John Deere 6125J',
      tipo: 'maquina_implemento',
      areaHa: null,
    },
    {
      id: 'centro-trator-mf-292',
      tenantId,
      propriedadeId: propId,
      nome: 'Trator MF 292',
      tipo: 'maquina_implemento',
      areaHa: null,
    },
  ];

  const notasPendentes: NotaCard1ToqueView[] = [
    {
      id: 'nota-sal-mineral-01',
      tenantId,
      propriedadeId: propId,
      chaveAcesso: '17261104123456000199550010000048121000481219',
      numeroNota: 4812,
      serie: 1,
      dataEmissao: '2026-11-08',
      emitenteNome: 'Casa do Fazendeiro Agro TO',
      emitenteDocumento: '04123456000199',
      valorTotal: 4800.0,
      statusTriagem: 'aguardando_confirmacao',
      canalCaptura: 'inbound_email',
      categoriaPrincipalSugeridaId: '11111111-1111-4111-8111-111111111101',
      resumoAmigavel: {
        tituloCurto: '40 sc Sal Mineral 80 Fosfatado (30kg)',
        textoExplicativo: 'Compra de suplemento mineral classificada em Nutrição do Rebanho.',
        categoriaPrincipalNome: 'Sal Mineral, Ração e Nutrição',
        quantidadeParcelas: 1,
        primeiroVencimento: '2026-11-25',
      },
    },
    {
      id: 'nota-diesel-02',
      tenantId,
      propriedadeId: propId,
      chaveAcesso: '17261107987654000122550010000091201000912014',
      numeroNota: 9120,
      serie: 1,
      dataEmissao: '2026-11-09',
      emitenteNome: 'Auto Posto Rodoviário Araguaína',
      emitenteDocumento: '08987654000122',
      valorTotal: 3420.0,
      statusTriagem: 'aguardando_confirmacao',
      canalCaptura: 'sefaz_dfe',
      categoriaPrincipalSugeridaId: '11111111-1111-4111-8111-111111111104',
      resumoAmigavel: {
        tituloCurto: '600 L Óleo Diesel B S10 Aditivado',
        textoExplicativo: 'Abastecimento do tanque sede para Trator John Deere e caminhonete.',
        categoriaPrincipalNome: 'Diesel, Combustível e Lubrificantes',
        quantidadeParcelas: 1,
        primeiroVencimento: '2026-11-20',
      },
    },
  ];

  const lancamentos: LancamentoView[] = [
    {
      id: 'lanc-venda-boi-01',
      propriedadeId: propId,
      natureza: 'receita',
      categoriaId: '11111111-1111-4111-8111-111111111201',
      descricao: 'Venda de 22 bois gordos · Frigorífico Boi Dourado (398 @)',
      valorTotal: 119382.74,
      compoeLcdpr: true,
      parcelas: [
        {
          id: 'parc-venda-boi-01',
          lancamentoId: 'lanc-venda-boi-01',
          propriedadeId: propId,
          numeroParcela: 1,
          totalParcelas: 1,
          dataVencimento: '2026-11-06',
          dataPagamento: '2026-11-06',
          valorParcela: 119382.74,
          jurosMulta: 0,
          desconto: 0,
          valorRetencaoImposto: 1790.74,
          valorPago: 117592.0,
          status: 'pago',
          contaCaixaId: contaBancoId,
          contaDestinoSuprimentoId: null,
        },
      ],
    },
    {
      id: 'lanc-nutricao-02',
      propriedadeId: propId,
      natureza: 'despesa',
      categoriaId: '11111111-1111-4111-8111-111111111101',
      descricao: 'Suplemento proteico de águas · Cooperativa Agro TO',
      valorTotal: 9840.0,
      compoeLcdpr: true,
      parcelas: [
        {
          id: 'parc-nutricao-02',
          lancamentoId: 'lanc-nutricao-02',
          propriedadeId: propId,
          numeroParcela: 1,
          totalParcelas: 1,
          dataVencimento: '2026-11-04',
          dataPagamento: '2026-11-04',
          valorParcela: 9840.0,
          jurosMulta: 0,
          desconto: 0,
          valorRetencaoImposto: 0,
          valorPago: 9840.0,
          status: 'pago',
          contaCaixaId: contaBancoId,
          contaDestinoSuprimentoId: null,
        },
      ],
    },
    {
      id: 'lanc-diesel-03',
      propriedadeId: propId,
      natureza: 'despesa',
      categoriaId: '11111111-1111-4111-8111-111111111104',
      descricao: 'Abastecimento diesel S10 e filtros · Trator John Deere 6125J',
      valorTotal: 4899.0,
      compoeLcdpr: true,
      parcelas: [
        {
          id: 'parc-diesel-03',
          lancamentoId: 'lanc-diesel-03',
          propriedadeId: propId,
          numeroParcela: 1,
          totalParcelas: 1,
          dataVencimento: '2026-10-28',
          dataPagamento: '2026-10-28',
          valorParcela: 4899.0,
          jurosMulta: 0,
          desconto: 0,
          valorRetencaoImposto: 0,
          valorPago: 4899.0,
          status: 'pago',
          contaCaixaId: contaBancoId,
          contaDestinoSuprimentoId: null,
        },
      ],
    },
    {
      id: 'lanc-vacina-04',
      propriedadeId: propId,
      natureza: 'despesa',
      categoriaId: '11111111-1111-4111-8111-111111111102',
      descricao: 'Vacina clostridiose + vermífugo de manejo · Pasto Mombaça 01',
      valorTotal: 2900.0,
      compoeLcdpr: true,
      parcelas: [
        {
          id: 'parc-vacina-04',
          lancamentoId: 'lanc-vacina-04',
          propriedadeId: propId,
          numeroParcela: 1,
          totalParcelas: 1,
          dataVencimento: '2026-10-19',
          dataPagamento: '2026-10-19',
          valorParcela: 2900.0,
          jurosMulta: 0,
          desconto: 0,
          valorRetencaoImposto: 0,
          valorPago: 2900.0,
          status: 'pago',
          contaCaixaId: contaBancoId,
          contaDestinoSuprimentoId: null,
        },
      ],
    },
  ];

  const itensEstoque: InsumoEstoqueView[] = [
    {
      id: 'ins-sal-80',
      propriedadeId: propId,
      categoriaId: '11111111-1111-4111-8111-111111111101',
      nome: 'Sal Mineral 80 Fosfatado (30kg)',
      codigoNcmPadrao: '23099090',
      unidadeControle: 'sc',
      saldoAtual: 18,
      custoMedioUnitario: 118.0,
    },
    {
      id: 'ins-diesel-s10',
      propriedadeId: propId,
      categoriaId: '11111111-1111-4111-8111-111111111104',
      nome: 'Óleo Diesel B S10 (Tanque Sede)',
      codigoNcmPadrao: '27101921',
      unidadeControle: 'L',
      saldoAtual: 840,
      custoMedioUnitario: 5.68,
    },
  ];

  const espelhoRebanho: EspelhoRebanhoView = {
    propriedadeId: propId,
    totalPastoReal: 212,
    totalFichaAdapec: 198,
    divergenciaTotal: 14,
    semaforoGeral: 'divergente',
    categorias: [
      {
        categoriaEra: 'bezerro',
        nomeExibicao: 'Bezerros (0 a 12 meses)',
        saldoPastoReal: 54,
        saldoFichaAdapec: 40,
        divergenciaCabecas: 14,
        semaforo: 'divergente',
      },
      {
        categoriaEra: 'garrote',
        nomeExibicao: 'Garrotes / Novilhos (13 a 24 meses)',
        saldoPastoReal: 68,
        saldoFichaAdapec: 68,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
      {
        categoriaEra: 'boi_gordo',
        nomeExibicao: 'Bois Magros / Engorda (25 a 36 meses)',
        saldoPastoReal: 42,
        saldoFichaAdapec: 42,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
      {
        categoriaEra: 'vaca',
        nomeExibicao: 'Matrizes / Vacas (> 36 meses)',
        saldoPastoReal: 48,
        saldoFichaAdapec: 48,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
    ],
    ultimosEventos: [
      {
        id: 'ev-nasc-01',
        propriedadeId: propId,
        tipoEvento: 'nascimento',
        categoriaEra: 'bezerro',
        direcaoMovimento: 1,
        quantidadeCabecas: 14,
        afetaSaldoFisico: true,
        afetaSaldoAdapec: false,
        dataEvento: '2026-11-05',
        observacoes: '14 bezerros nascidos no Pasto Mombaça 01 (aguardando declaração ADAPEC).',
      },
    ],
  };

  const custosOperacionais: PainelCustosOperacionaisView = {
    propriedadeId: propId,
    pecuaria: {
      cabecasAtivasPasto: 212,
      custoTotalPecuaria: 12740.0,
      custoPorCabecaMes: 60.09,
      ganhoArrobasMesReferencia: 148,
      custoEstimadoPorArroba: 86.08,
    },
    terra: {
      areaTotalHa: 320,
      custoOperacionalTotal: 17639.0,
      custoPorHectare: 55.12,
      centrosArea: [
        {
          centroId: 'centro-mombaca-01',
          nome: 'Pasto Mombaça 01',
          tipo: 'pasto',
          areaHa: 140,
          gastoTotal: 12740.0,
          custoPorHa: 91.0,
        },
        {
          centroId: 'centro-talhao-soja',
          nome: 'Talhão Cerrado 02 (Soja/Milho)',
          tipo: 'talhao_lavoura',
          areaHa: 180,
          gastoTotal: 4899.0,
          custoPorHa: 27.22,
        },
      ],
    },
    raioXMaquinas: [
      {
        centroId: 'centro-trator-mf-292',
        nome: 'Trator MF 292',
        tipo: 'maquina_implemento',
        gastoCombustivelLubrificante: 2840.0,
        gastoPecasOficina: 1100.0,
        gastoOutros: 0,
        gastoTotal: 3940.0,
        percentualCombustivel: 72.1,
      },
      {
        centroId: 'centro-trator-jd',
        nome: 'Trator John Deere 6125J',
        tipo: 'maquina_implemento',
        gastoCombustivelLubrificante: 3420.0,
        gastoPecasOficina: 1479.0,
        gastoOutros: 0,
        gastoTotal: 4899.0,
        percentualCombustivel: 69.8,
      },
    ],
    alertasGalpao: [
      {
        insumoId: 'ins-sal-80',
        nome: 'Sal Mineral 80 Fosfatado (30kg)',
        unidadeControle: 'sc',
        saldoAtual: 18,
        estoqueMinimo: 25,
        custoMedioUnitario: 118.0,
        valorImobilizado: 2124.0,
        abaixoDoMinimo: true,
        nivel: 'critico',
      },
      {
        insumoId: 'ins-diesel-s10',
        nome: 'Óleo Diesel B S10 (Tanque Sede)',
        unidadeControle: 'L',
        saldoAtual: 840,
        estoqueMinimo: 400,
        custoMedioUnitario: 5.68,
        valorImobilizado: 4771.2,
        abaixoDoMinimo: false,
        nivel: 'ok',
      },
    ],
  };

  const statusFiscal: StatusFiscalPropriedadeView = {
    propriedadeId: propId,
    certificado: {
      id: 'cert-demo-01',
      documentoTitular: '12345678000190',
      inscricaoEstadual: '291234567',
      nomeRazaoSocial: 'FAZENDA VIDA NOVA AGROPECUARIA',
      ambienteSefaz: 'homologacao',
      emitidoParaCn: 'FAZENDA VIDA NOVA:12345678000190',
      serialNumberHex: '4A8F9901C2',
      validoDe: '2026-08-15T00:00:00.000Z',
      validoAte: '2027-08-15T23:59:59.000Z',
      status: 'ativo',
      criptografiaCofre: 'AES-256-GCM',
    },
    gatewayAtivo: 'mock',
    provedorPrimarioPreferido: 'nuvem_fiscal',
    fallbackLocalAtivo: true,
    conectorSefazDfe: {
      status: 'ativo',
      ultimoNsu: '000000000000412',
      maxNsu: '000000000000414',
      proximaConsultaPermitidaEm: null,
      ultimaExecucaoEm: '2026-11-10T11:00:00.000Z',
    },
  };

  const itensConciliacaoPendentes: ItemExtratoPersistidoView[] = [
    {
      id: 'ext-item-1',
      contaCaixaId: contaBancoId,
      bancoOrigem: 'sicredi',
      fitId: 'SICREDI-20261106-001',
      dataTransacao: '2026-11-06',
      tipoTransacao: 'credito',
      valor: 117592.0,
      memo: 'TED RECEBIDA FRIGORIFICO BOI DOURADO LIQ FUNRURAL',
      documentoReferencia: 'NFPE-104',
      statusConciliacao: 'pendente',
      sugestaoMatch: {
        fitId: 'SICREDI-20261106-001',
        dataTransacao: '2026-11-06',
        tipoTransacao: 'credito',
        valor: 117592.0,
        memo: 'TED RECEBIDA FRIGORIFICO BOI DOURADO LIQ FUNRURAL',
        parcelaCorrespondenteId: 'parc-venda-boi-01',
        descricaoParcela: 'Venda de 22 bois gordos · Frigorífico Boi Dourado',
        confianca: 'alta',
        motivoMatch: 'Valor líquido e data coincidem exatamente com a NFP-e #104.',
        categoriaSugeridaId: '11111111-1111-4111-8111-111111111201',
      },
    },
  ];

  const painelBarter: PainelContratosBarterView = {
    propriedadeId: propId,
    contratos: [
      {
        id: 'ctr-barter-01',
        propriedadeId: propId,
        tipo: 'trava_arroba_boi',
        numeroContrato: 'CTR-BOI-2026-01',
        parceiroNome: 'Frigorífico Boi Dourado S/A',
        produtoAgro: 'Boi Gordo',
        unidadeFisica: '@',
        quantidadeComprometida: 450,
        precoFixadoUnitario: 310.0,
        valorTotalEstimado: 139500.0,
        dataVencimentoEntrega: '2026-12-15',
        status: 'ativo',
        observacoes: 'Trava de arroba para lote de engorda Pasto Mombaça 01.',
      },
      {
        id: 'ctr-barter-02',
        propriedadeId: propId,
        tipo: 'barter_insumo_soja',
        numeroContrato: 'BARTER-SOJA-2026-04',
        parceiroNome: 'Cooperativa Agroindustrial Tocantins',
        produtoAgro: 'Soja em Grão',
        unidadeFisica: 'sc 60kg',
        quantidadeComprometida: 3000,
        precoFixadoUnitario: 125.0,
        valorTotalEstimado: 375000.0,
        dataVencimentoEntrega: '2027-03-30',
        status: 'ativo',
        observacoes: 'Permuta de adubo MAP + Sementes Certificadas Soja IPRO.',
      },
    ],
    posicao: {
      contratosAtivosCount: 2,
      valorTotalComprometidoGeral: 514500.0,
      posicaoPorProduto: [
        {
          produtoAgro: 'Boi Gordo',
          unidadeFisica: '@',
          quantidadeTotalComprometida: 450,
          valorTotalFixadoEstimado: 139500.0,
          quantidadePrevisaoSafraOuRebanho: 1400,
          saldoLivreDisponivel: 950,
          percentualComprometido: 32.1,
        },
        {
          produtoAgro: 'Soja em Grão',
          unidadeFisica: 'sc 60kg',
          quantidadeTotalComprometida: 3000,
          valorTotalFixadoEstimado: 375000.0,
          quantidadePrevisaoSafraOuRebanho: 10800,
          saldoLivreDisponivel: 7800,
          percentualComprometido: 27.8,
        },
      ],
    },
  };

  return {
    accessToken: 'demo-local-offline-token',
    propriedade,
    resumoCaixa,
    notasPendentes,
    centros,
    lancamentos,
    itensEstoque,
    espelhoRebanho,
    custosOperacionais,
    statusFiscal,
    contaConciliacaoId: contaBancoId,
    itensConciliacaoPendentes,
    painelBarter,
  };
}

export function criarSnapshotFazendaZeradaLocal(custom?: {
  nomePropriedade?: string;
  municipio?: string;
  uf?: string;
  perfilProdutivo?: 'pecuaria' | 'lavoura' | 'misto';
  allowSupportAccess?: boolean;
}): SnapshotFazendaModeloLocal {
  const propId = '11111111-1111-4111-8111-000000000001';
  const tenantId = '22222222-2222-4222-8222-000000000001';
  const contaBancoId = '33333333-3333-4333-8333-000000000001';
  const contaMaoId = '33333333-3333-4333-8333-000000000002';
  const nomeProp = custom?.nomePropriedade?.trim() || 'Minha Fazenda';
  const munProp = custom?.municipio?.trim() || null;
  const ufProp = custom?.uf?.trim() || 'TO';
  const perfilProp = custom?.perfilProdutivo ?? 'misto';
  const slug =
    nomeProp
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'minha-fazenda';

  const propriedade: PropriedadeView = {
    id: propId,
    tenantId,
    nome: nomeProp,
    municipio: munProp,
    uf: ufProp,
    areaTotalHa: null,
    perfilProdutivo: perfilProp,
    modoInterface: 'completo',
    emailInboundSlug: slug,
    emailInboundEndereco: `${slug}@notas.olho.agro`,
    modeloDemonstracao: false,
    estoqueAtivo: true,
    estoqueConferenciaInicialPendente: true,
    allowSupportAccess: custom?.allowSupportAccess ?? true,
  };

  const resumoCaixa: ResumoCaixaView = {
    propriedadeId: propId,
    receitaBruta: 0,
    impostosRetidosFonte: 0,
    entradasLiquidasCaixa: 0,
    saidasAtividadeRural: 0,
    saidasNaoDedutiveisPessoais: 0,
    resultadoLiquidoFazenda: 0,
    contas: [
      {
        id: contaBancoId,
        tenantId,
        propriedadeId: propId,
        nome: 'Conta Banco Principal',
        tipo: 'banco',
        saldoInicial: 0,
        saldoAtualEstimado: 0,
      },
      {
        id: contaMaoId,
        tenantId,
        propriedadeId: propId,
        nome: 'Caixa na Mão do Gerente/Vaqueiro',
        tipo: 'suprimento_caixa',
        saldoInicial: 0,
        saldoAtualEstimado: 0,
      },
    ],
  };

  const espelhoRebanho: EspelhoRebanhoView = {
    propriedadeId: propId,
    totalPastoReal: 0,
    totalFichaAdapec: 0,
    divergenciaTotal: 0,
    semaforoGeral: 'sincronizado',
    categorias: [
      {
        categoriaEra: 'bezerro',
        nomeExibicao: 'Bezerros (0 a 12 meses)',
        saldoPastoReal: 0,
        saldoFichaAdapec: 0,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
      {
        categoriaEra: 'garrote',
        nomeExibicao: 'Garrotes / Novilhos (13 a 24 meses)',
        saldoPastoReal: 0,
        saldoFichaAdapec: 0,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
      {
        categoriaEra: 'boi_gordo',
        nomeExibicao: 'Bois Magros / Engorda (25 a 36 meses)',
        saldoPastoReal: 0,
        saldoFichaAdapec: 0,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
      {
        categoriaEra: 'vaca',
        nomeExibicao: 'Matrizes / Vacas (> 36 meses)',
        saldoPastoReal: 0,
        saldoFichaAdapec: 0,
        divergenciaCabecas: 0,
        semaforo: 'sincronizado',
      },
    ],
    ultimosEventos: [],
  };

  const custosOperacionais: PainelCustosOperacionaisView = {
    propriedadeId: propId,
    pecuaria: {
      cabecasAtivasPasto: 0,
      custoTotalPecuaria: 0,
      custoPorCabecaMes: 0,
      ganhoArrobasMesReferencia: 0,
      custoEstimadoPorArroba: 0,
    },
    terra: {
      areaTotalHa: 0,
      custoOperacionalTotal: 0,
      custoPorHectare: 0,
      centrosArea: [],
    },
    raioXMaquinas: [],
    alertasGalpao: [],
  };

  const statusFiscal: StatusFiscalPropriedadeView = {
    propriedadeId: propId,
    certificado: null,
    gatewayAtivo: 'mock',
    provedorPrimarioPreferido: 'nuvem_fiscal',
    fallbackLocalAtivo: true,
    conectorSefazDfe: {
      status: 'ativo',
      ultimoNsu: '000000000000000',
      maxNsu: '000000000000000',
      proximaConsultaPermitidaEm: null,
      ultimaExecucaoEm: null,
    },
  };

  const painelBarter: PainelContratosBarterView = {
    propriedadeId: propId,
    contratos: [],
    posicao: {
      contratosAtivosCount: 0,
      valorTotalComprometidoGeral: 0,
      posicaoPorProduto: [],
    },
  };

  return {
    accessToken: 'real-local-offline-token',
    propriedade,
    resumoCaixa,
    notasPendentes: [],
    centros: [],
    lancamentos: [],
    itensEstoque: [],
    espelhoRebanho,
    custosOperacionais,
    statusFiscal,
    contaConciliacaoId: contaBancoId,
    itensConciliacaoPendentes: [],
    painelBarter,
  };
}

/* ------------------------------------------------------------------ */
/* LGPD: consentimento, exportação e solicitação de exclusão           */
/* ------------------------------------------------------------------ */

export const VERSAO_TERMOS = '2026-11-04';
export const CANAL_PRIVACIDADE_EMAIL = 'privacidade@olho.agro';
const CHAVE_CONSENTIMENTO = 'olho:consentimento:v1';
const CHAVE_SOLICITACAO_EXCLUSAO = 'olho:lgpd:exclusao:v1';

export interface RegistroConsentimento {
  versaoTermos: string;
  aceitoEm: string;
  comunicacoesOptIn: boolean;
}

type ArmazenamentoMinimo = Pick<Storage, 'getItem' | 'setItem'>;

function armazenamentoPadrao(): ArmazenamentoMinimo | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function criarRegistroConsentimento(
  agoraIso: string,
  comunicacoesOptIn: boolean,
): RegistroConsentimento {
  return { versaoTermos: VERSAO_TERMOS, aceitoEm: agoraIso, comunicacoesOptIn };
}

export function salvarConsentimento(
  registro: RegistroConsentimento,
  armazenamento: ArmazenamentoMinimo | null = armazenamentoPadrao(),
): boolean {
  if (!armazenamento) return false;
  try {
    armazenamento.setItem(CHAVE_CONSENTIMENTO, JSON.stringify(registro));
    return true;
  } catch {
    return false;
  }
}

export function lerConsentimento(
  armazenamento: ArmazenamentoMinimo | null = armazenamentoPadrao(),
): RegistroConsentimento | null {
  if (!armazenamento) return null;
  try {
    const bruto = armazenamento.getItem(CHAVE_CONSENTIMENTO);
    if (!bruto) return null;
    const dado = JSON.parse(bruto) as Partial<RegistroConsentimento>;
    if (
      typeof dado.versaoTermos === 'string' &&
      typeof dado.aceitoEm === 'string' &&
      typeof dado.comunicacoesOptIn === 'boolean'
    ) {
      return dado as RegistroConsentimento;
    }
    return null;
  } catch {
    return null;
  }
}

export interface DadosParaExportacao {
  geradoEm: string;
  propriedade: PropriedadeView;
  resumoCaixa: ResumoCaixaView | null;
  lancamentos: LancamentoView[];
  notasPendentes: NotaCard1ToqueView[];
  centros: CentroOperacionalView[];
  estoque: InsumoEstoqueView[];
  rebanho: EspelhoRebanhoView | null;
  custos: PainelCustosOperacionaisView | null;
  contratos: PainelContratosBarterView | null;
  consentimento: RegistroConsentimento | null;
}

export interface ExportacaoLgpd {
  formato: 'olho-exportacao-lgpd/1';
  geradoEm: string;
  observacoes: string[];
  consentimento: RegistroConsentimento | null;
  propriedade: PropriedadeView;
  dados: {
    resumoCaixa: ResumoCaixaView | null;
    lancamentos: LancamentoView[];
    notasPendentes: NotaCard1ToqueView[];
    centrosOperacionais: CentroOperacionalView[];
    estoque: InsumoEstoqueView[];
    rebanho: EspelhoRebanhoView | null;
    custosOperacionais: PainelCustosOperacionaisView | null;
    contratosEBarter: PainelContratosBarterView | null;
  };
}

/** Whitelist explícita: tokens de sessão e segredos jamais entram na cópia. */
export function montarExportacaoLgpd(dados: DadosParaExportacao): ExportacaoLgpd {
  return {
    formato: 'olho-exportacao-lgpd/1',
    geradoEm: dados.geradoEm,
    observacoes: [
      'Cópia gerada no seu aparelho a partir dos dados carregados no painel.',
      'Não inclui credenciais de acesso nem o arquivo privado do Certificado Digital A1.',
    ],
    consentimento: dados.consentimento,
    propriedade: dados.propriedade,
    dados: {
      resumoCaixa: dados.resumoCaixa,
      lancamentos: dados.lancamentos,
      notasPendentes: dados.notasPendentes,
      centrosOperacionais: dados.centros,
      estoque: dados.estoque,
      rebanho: dados.rebanho,
      custosOperacionais: dados.custos,
      contratosEBarter: dados.contratos,
    },
  };
}

export function serializarExportacaoLgpd(exportacao: ExportacaoLgpd): string {
  return JSON.stringify(exportacao, null, 2);
}

export function nomeArquivoExportacao(nomeFazenda: string, agoraIso: string): string {
  const slug = nomeFazenda
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `olho-meus-dados-${slug || 'fazenda'}-${agoraIso.slice(0, 10)}.json`;
}

export interface SolicitacaoExclusao {
  protocolo: string;
  solicitadaEm: string;
  propriedadeId: string;
}

export function gerarProtocoloExclusao(agoraIso: string, propriedadeId: string): string {
  let hash = 5381;
  for (const ch of `${agoraIso}|${propriedadeId}`) {
    hash = ((hash << 5) + hash + ch.charCodeAt(0)) >>> 0;
  }
  const sufixo = hash.toString(36).toUpperCase().padStart(6, '0').slice(-6);
  return `EXC-${agoraIso.slice(0, 10).replace(/-/g, '')}-${sufixo}`;
}

export function registrarSolicitacaoExclusao(
  solicitacao: SolicitacaoExclusao,
  armazenamento: ArmazenamentoMinimo | null = armazenamentoPadrao(),
): boolean {
  if (!armazenamento) return false;
  try {
    armazenamento.setItem(CHAVE_SOLICITACAO_EXCLUSAO, JSON.stringify(solicitacao));
    return true;
  } catch {
    return false;
  }
}

export function lerSolicitacaoExclusao(
  armazenamento: ArmazenamentoMinimo | null = armazenamentoPadrao(),
): SolicitacaoExclusao | null {
  if (!armazenamento) return null;
  try {
    const bruto = armazenamento.getItem(CHAVE_SOLICITACAO_EXCLUSAO);
    return bruto ? (JSON.parse(bruto) as SolicitacaoExclusao) : null;
  } catch {
    return null;
  }
}

export function montarMailtoExclusao(params: {
  protocolo: string;
  nomeFazenda: string;
  propriedadeId: string;
}): string {
  const assunto = `Solicitação de exclusão definitiva de conta (${params.protocolo})`;
  const corpo = [
    'Olá, equipe de privacidade do OLHO Gestão Rural.',
    '',
    'Solicito a exclusão definitiva da minha conta e dos dados associados (LGPD, art. 18, VI).',
    '',
    `Protocolo: ${params.protocolo}`,
    `Propriedade: ${params.nomeFazenda}`,
    `Identificador: ${params.propriedadeId}`,
    '',
    'Confirmo que sou o titular da conta.',
  ].join('\n');
  return `mailto:${CANAL_PRIVACIDADE_EMAIL}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
}

/* ------------------------------------------------------------------ */
/* Transparência, Termos & Privacidade (conteúdo da gaveta LGPD)       */
/* ------------------------------------------------------------------ */

export interface SecaoTransparencia {
  id: string;
  titulo: string;
  paragrafos: string[];
}

export const SECOES_TRANSPARENCIA: SecaoTransparencia[] = [
  {
    id: 'termos',
    titulo: 'Termos de Uso, em resumo',
    paragrafos: [
      'O OLHO organiza o caixa, as notas fiscais, o rebanho e os arquivos fiscais da sua fazenda. As informações lançadas continuam sendo suas.',
      'Você é responsável por conferir os dados antes de entregá-los à Receita Federal, à SEFAZ ou à ADAPEC. O sistema sugere e valida, mas não substitui o seu contador.',
      'Acesso de contador é somente leitura: ele consegue consultar e baixar, nunca alterar.',
    ],
  },
  {
    id: 'privacidade',
    titulo: 'Privacidade e retenção',
    paragrafos: [
      'Coletamos apenas o necessário para operar a conta: identificação, dados da propriedade, lançamentos, notas fiscais e arquivos que você enviar.',
      'Base legal: execução do contrato de uso e cumprimento de obrigações fiscais. Comunicações de novidades só acontecem se você marcar essa opção, e ela pode ser desfeita a qualquer momento.',
      'Retenção: os dados ficam enquanto a conta estiver ativa. Após a exclusão, o que a lei fiscal exigir que seja guardado fica bloqueado pelo prazo legal e depois é apagado.',
    ],
  },
  {
    id: 'ia',
    titulo: 'Nenhuma venda de dados. Nenhum treinamento de IA.',
    paragrafos: [
      'Seus dados não são vendidos nem compartilhados para publicidade.',
      'Seus dados fiscais e financeiros não são usados para treinar modelos de inteligência artificial de terceiros. Quando o Copiloto usa um provedor de IA, ele recebe somente o trecho de texto, áudio transcrito ou recibo que você enviou naquele momento, para devolver o card sugerido.',
    ],
  },
  {
    id: 'cancelamento',
    titulo: 'Cancelamento e reembolso',
    paragrafos: [
      'Cancele em 1 clique, na aba Fazenda, sem ligar para ninguém e sem multa.',
      'Se houver cobrança de um período que você não usou, o valor proporcional é devolvido por solicitação ao canal de privacidade e atendimento.',
    ],
  },
  {
    id: 'direitos',
    titulo: 'Seus direitos (LGPD, art. 18)',
    paragrafos: [
      'Na aba Fazenda você baixa uma cópia completa dos seus dados em JSON e pode solicitar a exclusão definitiva da conta.',
      `Dúvidas, correções ou reclamações: ${CANAL_PRIVACIDADE_EMAIL}.`,
    ],
  },
];

export interface Suboperador {
  nome: string;
  funcao: string;
  condicao: string;
}

export const SUBOPERADORES: Suboperador[] = [
  {
    nome: 'Supabase',
    funcao: 'Banco de dados, autenticação e isolamento por fazenda (RLS).',
    condicao: 'Ativo quando a conta está em nuvem.',
  },
  {
    nome: 'Nuvem Fiscal ou Focus NFe',
    funcao: 'Emissão de NFP-e e distribuição de notas pela SEFAZ.',
    condicao: 'Opcional, conforme o provedor fiscal configurado.',
  },
  {
    nome: 'Google Gemini API',
    funcao: 'Interpretação de áudio transcrito e foto de recibo no Copiloto.',
    condicao: 'Opcional. Sem a chave, o OLHO usa o leitor local do aparelho.',
  },
  {
    nome: 'Vercel e provedor da API',
    funcao: 'Hospedagem do aplicativo e dos servidores de aplicação.',
    condicao: 'Conforme o ambiente de produção contratado.',
  },
];

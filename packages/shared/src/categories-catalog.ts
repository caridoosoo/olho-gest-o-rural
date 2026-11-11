import type {
  EscopoProdutivoCategoria,
  NaturezaFinanceira,
  PerfilProdutivoFazenda,
} from './enums.js';

export const CATEGORIA_IDS = {
  NUTRICAO_REBANHO: '00000000-0000-4000-8000-000000000101',
  VETERINARIA_MANEJO: '00000000-0000-4000-8000-000000000102',
  INSEMINACAO_REPRODUCAO: '00000000-0000-4000-8000-000000000103',
  PASTAGENS_REFORMA: '00000000-0000-4000-8000-000000000104',
  INSUMOS_LAVOURA: '00000000-0000-4000-8000-000000000105',
  CERCAS_CURRAL_CONSTRUCOES: '00000000-0000-4000-8000-000000000106',
  MAQUINAS_PECAS_CONSERTO: '00000000-0000-4000-8000-000000000107',
  VEICULOS_FRETES: '00000000-0000-4000-8000-000000000108',
  COMBUSTIVEIS_LUBRIFICANTES: '00000000-0000-4000-8000-000000000109',
  EQUIPE_SALARIOS_DIARIAS: '00000000-0000-4000-8000-000000000110',
  ENERGIA_INTERNET_ESCRITORIO: '00000000-0000-4000-8000-000000000111',
  ARRENDAMENTO_PARCERIAS: '00000000-0000-4000-8000-000000000112',
  CONSULTORIAS_ANALISES: '00000000-0000-4000-8000-000000000113',
  IMPOSTOS_TAXAS_ADAPEC: '00000000-0000-4000-8000-000000000114',
  COMPRA_ANIMAIS: '00000000-0000-4000-8000-000000000115',
  FERRAMENTAS_GERAIS_GALPAO: '00000000-0000-4000-8000-000000000116',
  AMORTIZACAO_FINANCIAMENTO: '00000000-0000-4000-8000-000000000198',
  RETIRADA_PESSOAL_DONO: '00000000-0000-4000-8000-000000000199',
  VENDA_GADO: '00000000-0000-4000-8000-000000000201',
  VENDA_LEITE: '00000000-0000-4000-8000-000000000202',
  VENDA_GRAOS_SAFRA: '00000000-0000-4000-8000-000000000203',
  ADIANTAMENTO_ENTREGA_FUTURA: '00000000-0000-4000-8000-000000000204',
  CREDITO_FINANCIAMENTO_APORTE: '00000000-0000-4000-8000-000000000299',
  SUPRIMENTO_CAIXA_GERENTE: '00000000-0000-4000-8000-000000000301',
} as const;

export interface CategoriaPadraoOlho {
  id: string;
  codigoReferencia: string;
  nomeExibicao: string;
  natureza: NaturezaFinanceira;
  escopoProdutivo: EscopoProdutivoCategoria;
  pedeQuantidadeUnidade: boolean;
  unidadeSugerida: string | null;
  sugereEntradaEstoque: boolean;
  compoeLcdpr: boolean;
  lcdprTipoRegistro: 1 | 2 | 3 | null;
}

export const CATEGORIAS_PADRAO_OLHO: readonly CategoriaPadraoOlho[] = [
  {
    id: CATEGORIA_IDS.NUTRICAO_REBANHO,
    codigoReferencia: '01',
    nomeExibicao: 'Sal, Ração e Nutrição do Rebanho',
    natureza: 'despesa',
    escopoProdutivo: 'pecuaria',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'sc',
    sugereEntradaEstoque: true,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.VETERINARIA_MANEJO,
    codigoReferencia: '02',
    nomeExibicao: 'Vacinas, Remédios e Manejo',
    natureza: 'despesa',
    escopoProdutivo: 'pecuaria',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'un',
    sugereEntradaEstoque: true,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.PASTAGENS_REFORMA,
    codigoReferencia: '04',
    nomeExibicao: 'Pastagens, Reforma e Limpeza',
    natureza: 'despesa',
    escopoProdutivo: 'pecuaria',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'kg',
    sugereEntradaEstoque: true,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.INSUMOS_LAVOURA,
    codigoReferencia: '05',
    nomeExibicao: 'Sementes, Adubos e Defensivos (Lavoura)',
    natureza: 'despesa',
    escopoProdutivo: 'lavoura',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'kg',
    sugereEntradaEstoque: true,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.CERCAS_CURRAL_CONSTRUCOES,
    codigoReferencia: '08',
    nomeExibicao: 'Cercas, Curral e Construções',
    natureza: 'despesa',
    escopoProdutivo: 'todos',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'un',
    sugereEntradaEstoque: true,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.MAQUINAS_PECAS_CONSERTO,
    codigoReferencia: '11',
    nomeExibicao: 'Peças e Conserto de Máquinas/Tratores',
    natureza: 'despesa',
    escopoProdutivo: 'todos',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'un',
    sugereEntradaEstoque: false,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES,
    codigoReferencia: '12',
    nomeExibicao: 'Diesel, Gasolina e Lubrificantes',
    natureza: 'despesa',
    escopoProdutivo: 'todos',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'L',
    sugereEntradaEstoque: true,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.EQUIPE_SALARIOS_DIARIAS,
    codigoReferencia: '15',
    nomeExibicao: 'Peões, Vaqueiros, Salários e Diárias',
    natureza: 'despesa',
    escopoProdutivo: 'todos',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'diária',
    sugereEntradaEstoque: false,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO,
    codigoReferencia: '14',
    nomeExibicao: 'Ferramentas e Despesas Gerais do Galpão',
    natureza: 'despesa',
    escopoProdutivo: 'todos',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'un',
    sugereEntradaEstoque: false,
    compoeLcdpr: true,
    lcdprTipoRegistro: 2,
  },
  {
    id: CATEGORIA_IDS.VENDA_GADO,
    codigoReferencia: '27',
    nomeExibicao: 'Venda de Gado / Animais',
    natureza: 'receita',
    escopoProdutivo: 'pecuaria',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'cabeça',
    sugereEntradaEstoque: false,
    compoeLcdpr: true,
    lcdprTipoRegistro: 1,
  },
  {
    id: CATEGORIA_IDS.VENDA_GRAOS_SAFRA,
    codigoReferencia: '27G',
    nomeExibicao: 'Venda de Grãos e Colheita (Soja/Milho/Outros)',
    natureza: 'receita',
    escopoProdutivo: 'lavoura',
    pedeQuantidadeUnidade: true,
    unidadeSugerida: 'sc',
    sugereEntradaEstoque: false,
    compoeLcdpr: true,
    lcdprTipoRegistro: 1,
  },
  {
    id: CATEGORIA_IDS.SUPRIMENTO_CAIXA_GERENTE,
    codigoReferencia: '25',
    nomeExibicao: 'Suprimento de Caixa p/ Gerente ou Vaqueiro',
    natureza: 'transferencia_interna',
    escopoProdutivo: 'todos',
    pedeQuantidadeUnidade: false,
    unidadeSugerida: null,
    sugereEntradaEstoque: false,
    compoeLcdpr: false,
    lcdprTipoRegistro: null,
  },
];

export function filtrarCategoriasPorPerfil(
  perfil: PerfilProdutivoFazenda,
  categorias: readonly CategoriaPadraoOlho[] = CATEGORIAS_PADRAO_OLHO,
): CategoriaPadraoOlho[] {
  if (perfil === 'misto') return [...categorias];
  return categorias.filter(
    (c) => c.escopoProdutivo === 'todos' || c.escopoProdutivo === perfil,
  );
}

/**
 * Classificador heurístico rápido de 1ª passagem (antes/sem custo de IA)
 * baseado no NCM e na descrição do item do XML da NF-e.
 */
export function sugerirCategoriaPorItemFiscal(params: {
  ncm?: string | null;
  descricao: string;
  perfilFazenda?: PerfilProdutivoFazenda;
}): { categoriaId: string; geraEntradaEstoque: boolean; confianca: 'alta' | 'media' | 'baixa' } {
  const ncmLimpo = (params.ncm ?? '').replace(/\D/g, '');
  const desc = params.descricao
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const perfil = params.perfilFazenda ?? 'pecuaria';

  // Combustíveis e lubrificantes (Capítulo 27 NCM: Diesel, Gasolina, Óleos)
  if (
    ncmLimpo.startsWith('2710') ||
    /\b(DIESEL|GASOLINA|LUBRIFICANTE|GRAXA|HIDRAULICO|15W40|RIMULA)\b/.test(desc)
  ) {
    return {
      categoriaId: CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES,
      geraEntradaEstoque: true,
      confianca: 'alta',
    };
  }

  // Equipe, Vaqueiros, Peões e Diárias de Serviço no Campo (antes de palavras de ferramentas)
  if (
    /\b(DIARIA|DIARIAS|EMPREITA|MAO DE OBRA|VAQUEIRO|PEAO|PEOES|SALARIO|SALARIOS)\b/.test(desc)
  ) {
    return {
      categoriaId: CATEGORIA_IDS.EQUIPE_SALARIOS_DIARIAS,
      geraEntradaEstoque: false,
      confianca: 'alta',
    };
  }

  // Nutrição Animal: Sal mineral, Rações, Proteinados, Milho/Sorgo de trato (2309, 2501, 1005)
  if (
    ncmLimpo.startsWith('2309') ||
    ncmLimpo.startsWith('2501') ||
    /\b(SAL MINERAL|NUTRIBEM|MATSUDA|PROTEINADO|RACAO|FARELO|SILAGEM)\b/.test(desc) ||
    (perfil !== 'lavoura' && /\b(MILHO|SORGO)\b/.test(desc))
  ) {
    return {
      categoriaId: CATEGORIA_IDS.NUTRICAO_REBANHO,
      geraEntradaEstoque: true,
      confianca: 'alta',
    };
  }

  // Medicamentos Veterinários e Vacinas (Capítulo 30 NCM)
  if (
    ncmLimpo.startsWith('3002') ||
    ncmLimpo.startsWith('3004') ||
    /\b(VACINA|AFTOSA|BRUCELOSE|VERMIFUGO|DECTOMAX|MATA BICHEIRA|ANTIBIOTICO|SERINGA|BRINCO)\b/.test(
      desc,
    )
  ) {
    return {
      categoriaId: CATEGORIA_IDS.VETERINARIA_MANEJO,
      geraEntradaEstoque: true,
      confianca: 'alta',
    };
  }

  // Fertilizantes, Calcário, Defensivos e Sementes (Capítulos 31, 3808, 1201, 1209)
  if (
    ncmLimpo.startsWith('310') ||
    ncmLimpo.startsWith('3808') ||
    ncmLimpo.startsWith('1209') ||
    /\b(HERBICIDA|2,4-D|PICLORAM|GLIFOSATO|UREIA|MAP|CALCARIO|BRACHIARIA|MOMBACA|FUNGICIDA)\b/.test(
      desc,
    )
  ) {
    return {
      categoriaId:
        perfil === 'pecuaria' ? CATEGORIA_IDS.PASTAGENS_REFORMA : CATEGORIA_IDS.INSUMOS_LAVOURA,
      geraEntradaEstoque: true,
      confianca: 'alta',
    };
  }

  // Cercas, Arame, Porteiras, Curral (7217, 7313)
  if (
    ncmLimpo.startsWith('7313') ||
    ncmLimpo.startsWith('7217') ||
    /\b(ARAME|ESTACA|PORTEIRA|DOBRADICA|CURRAL|BEBEDOURO|FERROLHO|TELHA)\b/.test(desc)
  ) {
    return {
      categoriaId: CATEGORIA_IDS.CERCAS_CURRAL_CONSTRUCOES,
      geraEntradaEstoque: true,
      confianca: 'media',
    };
  }

  // Peças de Máquinas e Tratores (84, 8708)
  if (
    ncmLimpo.startsWith('8708') ||
    ncmLimpo.startsWith('8409') ||
    ncmLimpo.startsWith('8421') ||
    /\b(TRATOR|FILTRO|ROLAMENTO|CORREIA|BENDIX|ALTERNADOR|PULVERIZADOR|MOTOSSERRA)\b/.test(desc)
  ) {
    return {
      categoriaId: CATEGORIA_IDS.MAQUINAS_PECAS_CONSERTO,
      geraEntradaEstoque: false,
      confianca: 'media',
    };
  }

  return {
    categoriaId: CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO,
    geraEntradaEstoque: false,
    confianca: 'baixa',
  };
}

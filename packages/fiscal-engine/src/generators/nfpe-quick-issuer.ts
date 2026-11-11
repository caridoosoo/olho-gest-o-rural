import { CATEGORIA_IDS, type CategoriaEraRebanho, type TipoReceitaProntaNfpe } from '@olho/shared';

export interface PrepararNfpeRapidaParams {
  tipoOperacao: TipoReceitaProntaNfpe;
  ufOrigem: string;
  ufDestino: string;
  quantidade: number;
  valorUnitario: number;
  aliquotaFunruralPct: number;
  descontarFunruralNaNota: boolean;
  categoriaEraRebanho: CategoriaEraRebanho;
  descricaoItemCustom?: string;
}

export interface NfpeRapidaDraft {
  tipoOperacao: TipoReceitaProntaNfpe;
  naturezaOperacao: string;
  cfop: string;
  ncm: string;
  unidadeComercial: string;
  descricaoItem: string;
  categoriaFinanceiraId: string;
  valorBruto: number;
  valorFunruralRetido: number;
  valorLiquidoReceber: number;
  geraReceitaFinanceira: boolean;
  compoeLcdpr: boolean;
  baixaRebanhoCabecas: number;
}

const LABELS_ERA: Record<CategoriaEraRebanho, string> = {
  bezerro: 'Bezerro Macho (0-12m)',
  bezerra: 'Bezerra Fêmea (0-12m)',
  garrote: 'Garrote (13-24m)',
  novilha: 'Novilha (13-24m)',
  boi_magro: 'Boi Magro p/ Engorda',
  boi_gordo: 'Bovino Gordo p/ Abate',
  vaca: 'Vaca Adulta / Descarte',
  touro: 'Touro Reprodutor',
};

/**
 * Motor "Receitas Prontas em 3 Toques": traduz a operação cotidiana do produtor
 * em CFOP, NCM, retenção de FUNRURAL/SENAR e reflexos automáticos no Caixa + Rebanho.
 */
export function prepararReceitaProntaNfpe(params: PrepararNfpeRapidaParams): NfpeRapidaDraft {
  const interestadual =
    params.ufOrigem.trim().toUpperCase() !== params.ufDestino.trim().toUpperCase();
  const prefixoCfop = interestadual ? '6' : '5';
  const valorBruto = Math.round(params.quantidade * params.valorUnitario * 100) / 100;

  if (params.tipoOperacao === 'remessa_conserto') {
    return {
      tipoOperacao: 'remessa_conserto',
      naturezaOperacao: 'REMESSA DE BEM DO ATIVO IMOBILIZADO PARA CONSERTO OU REPARO',
      cfop: `${prefixoCfop}915`,
      ncm: '87019300',
      unidadeComercial: 'UN',
      descricaoItem:
        params.descricaoItemCustom?.trim() ||
        'Trator / Implemento Agrícola — Remessa p/ Manutenção Externa (Sem Incidência ICMS/FUNRURAL)',
      categoriaFinanceiraId: CATEGORIA_IDS.MAQUINAS_PECAS_CONSERTO,
      valorBruto,
      valorFunruralRetido: 0,
      valorLiquidoReceber: 0,
      geraReceitaFinanceira: false,
      compoeLcdpr: false,
      baixaRebanhoCabecas: 0,
    };
  }

  const aliquotaEfetiva = params.descontarFunruralNaNota
    ? Math.max(0, params.aliquotaFunruralPct)
    : 0;
  const valorFunruralRetido =
    Math.round(valorBruto * (aliquotaEfetiva / 100) * 100) / 100;
  const valorLiquidoReceber =
    Math.max(0, Math.round((valorBruto - valorFunruralRetido) * 100) / 100);

  if (params.tipoOperacao === 'venda_gado') {
    const cabecasInteiras = Math.max(1, Math.round(params.quantidade));
    return {
      tipoOperacao: 'venda_gado',
      naturezaOperacao: 'VENDA DE PRODUCAO DO ESTABELECIMENTO RURAL - BOVINOS',
      cfop: `${prefixoCfop}101`,
      ncm: '01022990',
      unidadeComercial: 'CAB',
      descricaoItem:
        params.descricaoItemCustom?.trim() ||
        `Venda de ${cabecasInteiras} cab ${LABELS_ERA[params.categoriaEraRebanho]}`,
      categoriaFinanceiraId: CATEGORIA_IDS.VENDA_GADO,
      valorBruto,
      valorFunruralRetido,
      valorLiquidoReceber,
      geraReceitaFinanceira: true,
      compoeLcdpr: true,
      baixaRebanhoCabecas: cabecasInteiras,
    };
  }

  // venda_graos
  return {
    tipoOperacao: 'venda_graos',
    naturezaOperacao: 'VENDA DE PRODUCAO AGRICOLA DO ESTABELECIMENTO - GRAOS',
    cfop: `${prefixoCfop}101`,
    ncm: '12019000',
    unidadeComercial: 'SC',
    descricaoItem:
      params.descricaoItemCustom?.trim() ||
      `Venda de Produção Agrícola (${params.quantidade} sc Soja / Milho em Grãos)`,
    categoriaFinanceiraId: CATEGORIA_IDS.VENDA_GRAOS_SAFRA,
    valorBruto,
    valorFunruralRetido,
    valorLiquidoReceber,
    geraReceitaFinanceira: true,
    compoeLcdpr: true,
    baixaRebanhoCabecas: 0,
  };
}

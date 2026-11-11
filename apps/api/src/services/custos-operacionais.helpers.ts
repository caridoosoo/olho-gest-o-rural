import { CATEGORIA_IDS, type TipoCentroOperacional } from '@olho/shared';
import type {
  AlertaGalpaoItemDto,
  CentroOperacionalDto,
  InsumoEstoqueDto,
  PainelCustosOperacionaisDto,
  RaioXMaquinaDto,
} from '../repositories/olho.repository.js';

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function resolveEstoqueMinimoEfetivo(
  unidadeControle: string,
  estoqueMinimoCustom?: number | null,
): number {
  if (typeof estoqueMinimoCustom === 'number' && estoqueMinimoCustom > 0) {
    return estoqueMinimoCustom;
  }
  const u = unidadeControle.trim().toUpperCase();
  if (u === 'L' || u === 'LT' || u === 'LITRO' || u === 'LITROS') return 150;
  if (u === 'KG') return 50;
  return 5;
}

/**
 * Calculadora pura de Unit Economics da Fazenda (Etapa 7 — Bloco 2):
 * 1) Custo por Cabeça / Mês e Custo Estimado por @ Produzida;
 * 2) Custo por Hectare (R$/ha) e por Pasto/Talhão;
 * 3) Raio-X de Máquinas e Frota (Diesel S10 / Lubrificantes vs. Peças / Oficina);
 * 4) Alerta do Galpão (Estoque Sombra abaixo do mínimo).
 */
export function calcularPainelCustosOperacionais(params: {
  propriedadeId: string;
  areaTotalHa: number | null;
  cabecasAtivasPasto: number;
  centros: CentroOperacionalDto[];
  lancamentosDespesa: Array<{
    categoriaId: string;
    centroOperacionalId: string | null;
    valorTotal: number;
    compoeLcdpr: boolean;
  }>;
  insumos: InsumoEstoqueDto[];
}): PainelCustosOperacionaisDto {
  const { propriedadeId, cabecasAtivasPasto, centros, lancamentosDespesa, insumos } = params;

  const despesasOperacionais = lancamentosDespesa.filter((l) => l.compoeLcdpr !== false);
  const custoOperacionalTotal = round2(
    despesasOperacionais.reduce((acc, l) => acc + l.valorTotal, 0),
  );

  // 1. Pecuária: considera despesas de categorias pecuárias ou rateadas em pastos/lotes/apoio rural
  const categoriasExclusivasLavoura = new Set<string>([CATEGORIA_IDS.INSUMOS_LAVOURA]);
  const centrosLavouraIds = new Set(
    centros.filter((c) => c.tipo === 'talhao_lavoura').map((c) => c.id),
  );

  const custoTotalPecuaria = round2(
    despesasOperacionais
      .filter(
        (l) =>
          !categoriasExclusivasLavoura.has(l.categoriaId) &&
          (!l.centroOperacionalId || !centrosLavouraIds.has(l.centroOperacionalId)),
      )
      .reduce((acc, l) => acc + l.valorTotal, 0),
  );

  const custoPorCabecaMes =
    cabecasAtivasPasto > 0 ? round2(custoTotalPecuaria / cabecasAtivasPasto) : 0;
  // Referência zootécnica conservadora a pasto suplementado (~0,75 @/cabeça/mês de ganho médio)
  const ganhoArrobasMesReferencia = round2(cabecasAtivasPasto * 0.75);
  const custoEstimadoPorArroba =
    ganhoArrobasMesReferencia > 0
      ? round2(custoTotalPecuaria / ganhoArrobasMesReferencia)
      : 0;

  // 2. Terra & Pastos/Talhões
  const tiposArea: Set<TipoCentroOperacional> = new Set([
    'pasto',
    'talhao_lavoura',
    'lote_rebanho',
    'safra_cultura',
  ]);
  const centrosArea = centros
    .filter((c) => tiposArea.has(c.tipo))
    .map((c) => {
      const gastoTotal = round2(
        despesasOperacionais
          .filter((l) => l.centroOperacionalId === c.id)
          .reduce((acc, l) => acc + l.valorTotal, 0),
      );
      const areaHa = c.areaHa && c.areaHa > 0 ? c.areaHa : null;
      const custoPorHa = areaHa ? round2(gastoTotal / areaHa) : 0;
      return {
        centroId: c.id,
        nome: c.nome,
        tipo: c.tipo,
        areaHa,
        gastoTotal,
        custoPorHa,
      };
    });

  const somaAreasCentros = centrosArea.reduce((acc, c) => acc + (c.areaHa ?? 0), 0);
  const areaEfetiva =
    params.areaTotalHa && params.areaTotalHa > 0 ? params.areaTotalHa : somaAreasCentros;
  const custoPorHectare = areaEfetiva > 0 ? round2(custoOperacionalTotal / areaEfetiva) : 0;

  // 3. Raio-X de Máquinas e Frota
  const raioXMaquinas: RaioXMaquinaDto[] = centros
    .filter((c) => c.tipo === 'maquina_implemento')
    .map((m) => {
      const lancsMaquina = despesasOperacionais.filter((l) => l.centroOperacionalId === m.id);
      let gastoCombustivelLubrificante = 0;
      let gastoPecasOficina = 0;
      let gastoOutros = 0;

      for (const l of lancsMaquina) {
        if (l.categoriaId === CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES) {
          gastoCombustivelLubrificante += l.valorTotal;
        } else if (l.categoriaId === CATEGORIA_IDS.MAQUINAS_PECAS_CONSERTO) {
          gastoPecasOficina += l.valorTotal;
        } else {
          gastoOutros += l.valorTotal;
        }
      }

      const comb = round2(gastoCombustivelLubrificante);
      const pecas = round2(gastoPecasOficina);
      const outros = round2(gastoOutros);
      const total = round2(comb + pecas + outros);

      return {
        centroId: m.id,
        nome: m.nome,
        tipo: m.tipo,
        gastoCombustivelLubrificante: comb,
        gastoPecasOficina: pecas,
        gastoOutros: outros,
        gastoTotal: total,
        percentualCombustivel: total > 0 ? Math.round((comb / total) * 100) : 0,
      };
    });

  // 4. Alerta do Galpão (Estoque Sombra)
  const alertasGalpao: AlertaGalpaoItemDto[] = insumos
    .map((ins) => {
      const estoqueMinimo = resolveEstoqueMinimoEfetivo(
        ins.unidadeControle,
        ins.estoqueMinimo,
      );
      const saldoAtual = round2(ins.saldoAtual);
      const custoMedioUnitario = round2(ins.custoMedioUnitario);
      const valorImobilizado = round2(Math.max(saldoAtual, 0) * custoMedioUnitario);
      const abaixoDoMinimo = saldoAtual <= estoqueMinimo;
      const nivel: 'critico' | 'atencao' | 'ok' =
        saldoAtual <= 0 || saldoAtual <= estoqueMinimo * 0.5
          ? 'critico'
          : abaixoDoMinimo
            ? 'atencao'
            : 'ok';

      return {
        insumoId: ins.id,
        nome: ins.nome,
        unidadeControle: ins.unidadeControle,
        saldoAtual,
        estoqueMinimo,
        custoMedioUnitario,
        valorImobilizado,
        abaixoDoMinimo,
        nivel,
      };
    })
    .sort((a, b) => {
      if (a.abaixoDoMinimo !== b.abaixoDoMinimo) {
        return a.abaixoDoMinimo ? -1 : 1;
      }
      return b.valorImobilizado - a.valorImobilizado;
    });

  return {
    propriedadeId,
    pecuaria: {
      cabecasAtivasPasto,
      custoTotalPecuaria,
      custoPorCabecaMes,
      ganhoArrobasMesReferencia,
      custoEstimadoPorArroba,
    },
    terra: {
      areaTotalHa: round2(areaEfetiva),
      custoOperacionalTotal,
      custoPorHectare,
      centrosArea,
    },
    raioXMaquinas,
    alertasGalpao,
  };
}

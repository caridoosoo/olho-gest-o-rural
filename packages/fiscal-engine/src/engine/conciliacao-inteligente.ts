import { CATEGORIA_IDS, type ItemExtratoBancario, type MatchConciliacaoSugestao } from '@olho/shared';

export interface ParcelaParaConciliacao {
  id: string;
  lancamentoId: string;
  descricaoLancamento: string;
  dataVencimento: string;
  valorParcela: number;
  valorRetencaoImposto?: number;
  natureza: 'despesa' | 'receita';
  categoriaId: string;
}

function calcularDiferencaDias(data1: string, data2: string): number {
  const d1 = new Date(`${data1}T00:00:00Z`).getTime();
  const d2 = new Date(`${data2}T00:00:00Z`).getTime();
  return Math.abs(Math.round((d1 - d2) / (1000 * 60 * 60 * 24)));
}

export function conciliarExtratoComParcelas(params: {
  extratoItens: ItemExtratoBancario[];
  parcelasPendentes: ParcelaParaConciliacao[];
}): MatchConciliacaoSugestao[] {
  const sugestoes: MatchConciliacaoSugestao[] = [];
  const parcelasUsadas = new Set<string>();

  for (const item of params.extratoItens) {
    const naturezaEsperada = item.tipoTransacao === 'debito' ? 'despesa' : 'receita';

    // 1. Tenta achar parcela pendente da mesma natureza com valor exato (ou líquido de retenção FUNRURAL)
    const candidatas = params.parcelasPendentes.filter(
      (p) => !parcelasUsadas.has(p.id) && p.natureza === naturezaEsperada,
    );

    let melhorMatch: { parcela: ParcelaParaConciliacao; confianca: 'exata' | 'alta'; motivo: string } | null = null;

    for (const cand of candidatas) {
      const valorBruto = Number(cand.valorParcela.toFixed(2));
      const retencao = Number((cand.valorRetencaoImposto ?? 0).toFixed(2));
      const valorLiquido = Number((valorBruto - retencao).toFixed(2));

      const valorMatch =
        Math.abs(item.valor - valorBruto) < 0.01 ||
        (retencao > 0 && Math.abs(item.valor - valorLiquido) < 0.01);

      if (valorMatch) {
        const diffDias = calcularDiferencaDias(item.dataTransacao, cand.dataVencimento);
        if (diffDias <= 5) {
          const isExato = diffDias === 0;
          const confianca = isExato ? 'exata' : 'alta';
          const motivo = isExato
            ? `Valor exato (R$ ${item.valor.toFixed(2)}) e vencimento no mesmo dia`
            : `Valor correspondente (R$ ${item.valor.toFixed(2)}) com vencimento há ${diffDias} dia(s)`;

          melhorMatch = { parcela: cand, confianca, motivo };
          break;
        }
      }
    }

    if (melhorMatch) {
      parcelasUsadas.add(melhorMatch.parcela.id);
      sugestoes.push({
        fitId: item.fitId,
        dataTransacao: item.dataTransacao,
        tipoTransacao: item.tipoTransacao,
        valor: item.valor,
        memo: item.memo,
        parcelaCorrespondenteId: melhorMatch.parcela.id,
        descricaoParcela: melhorMatch.parcela.descricaoLancamento,
        confianca: melhorMatch.confianca,
        motivoMatch: melhorMatch.motivo,
        categoriaSugeridaId: melhorMatch.parcela.categoriaId,
      });
      continue;
    }

    // 2. Classificação de Lançamentos Avulsos Automáticos (Tarifas, PIX, etc.)
    const memoUpper = item.memo.toUpperCase();
    if (/TARIFA|IOF|PACOTE DE SERVICO|MANUT.*CONTA|TAXA BANC/i.test(memoUpper)) {
      sugestoes.push({
        fitId: item.fitId,
        dataTransacao: item.dataTransacao,
        tipoTransacao: item.tipoTransacao,
        valor: item.valor,
        memo: item.memo,
        parcelaCorrespondenteId: null,
        descricaoParcela: null,
        confianca: 'sugestao_avulsa',
        motivoMatch: 'Tarifa/Taxa Bancária detectada no extrato',
        categoriaSugeridaId: CATEGORIA_IDS.ENERGIA_INTERNET_ESCRITORIO, // despesa administrativa/bancária
      });
    } else if (/PIX|TED|DOC|TRANSF/i.test(memoUpper)) {
      sugestoes.push({
        fitId: item.fitId,
        dataTransacao: item.dataTransacao,
        tipoTransacao: item.tipoTransacao,
        valor: item.valor,
        memo: item.memo,
        parcelaCorrespondenteId: null,
        descricaoParcela: null,
        confianca: 'sugestao_avulsa',
        motivoMatch: 'Movimento bancário avulso (PIX / Transferência)',
        categoriaSugeridaId:
          item.tipoTransacao === 'credito'
            ? CATEGORIA_IDS.VENDA_GRAOS_SAFRA
            : CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO,
      });
    } else {
      sugestoes.push({
        fitId: item.fitId,
        dataTransacao: item.dataTransacao,
        tipoTransacao: item.tipoTransacao,
        valor: item.valor,
        memo: item.memo,
        parcelaCorrespondenteId: null,
        descricaoParcela: null,
        confianca: 'sem_correspondencia',
        motivoMatch: 'Nenhum boleto ou parcela pendente correspondente',
        categoriaSugeridaId: null,
      });
    }
  }

  return sugestoes;
}

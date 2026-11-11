export interface ContratoBarterItem {
  id: string;
  propriedadeId: string;
  tipo:
    | 'venda_futura_graos'
    | 'trava_arroba_boi'
    | 'barter_insumo_soja'
    | 'barter_insumo_milho'
    | 'outro';
  numeroContrato: string;
  parceiroNome: string;
  produtoAgro: string;
  unidadeFisica: string;
  quantidadeComprometida: number;
  precoFixadoUnitario?: number;
  valorTotalEstimado?: number;
  dataVencimentoEntrega: string;
  status: 'ativo' | 'liquidado' | 'cancelado';
  observacoes?: string;
}

export interface PosicaoProdutoBarter {
  produtoAgro: string;
  unidadeFisica: string;
  quantidadeTotalComprometida: number;
  valorTotalFixadoEstimado: number;
  quantidadePrevisaoSafraOuRebanho?: number;
  saldoLivreDisponivel?: number;
  percentualComprometido?: number;
}

export interface PainelPosicaoBarterResult {
  contratosAtivosCount: number;
  valorTotalComprometidoGeral: number;
  posicaoPorProduto: PosicaoProdutoBarter[];
}

export function calcularPosicaoContratosBarter(params: {
  contratos: ContratoBarterItem[];
  previsaoProducaoOuEstoquePorProduto?: Record<string, number>;
}): PainelPosicaoBarterResult {
  const ativos = params.contratos.filter((c) => c.status === 'ativo');

  const porProduto = new Map<
    string,
    {
      produtoAgro: string;
      unidadeFisica: string;
      quantidadeTotal: number;
      valorTotal: number;
    }
  >();

  let valorGeral = 0;

  for (const c of ativos) {
    const key = `${c.produtoAgro.trim().toLowerCase()}_${c.unidadeFisica.trim().toLowerCase()}`;
    const existente = porProduto.get(key) ?? {
      produtoAgro: c.produtoAgro,
      unidadeFisica: c.unidadeFisica,
      quantidadeTotal: 0,
      valorTotal: 0,
    };

    const valorContrato =
      c.valorTotalEstimado ??
      (c.precoFixadoUnitario ? c.precoFixadoUnitario * c.quantidadeComprometida : 0);

    existente.quantidadeTotal += c.quantidadeComprometida;
    existente.valorTotal += valorContrato;
    valorGeral += valorContrato;

    porProduto.set(key, existente);
  }

  const posicaoPorProduto: PosicaoProdutoBarter[] = Array.from(porProduto.values()).map(
    (item) => {
      const prev =
        params.previsaoProducaoOuEstoquePorProduto?.[item.produtoAgro] ??
        params.previsaoProducaoOuEstoquePorProduto?.[item.produtoAgro.toLowerCase()];

      const saldoLivre =
        prev !== undefined ? Math.max(0, prev - item.quantidadeTotal) : undefined;
      const pct =
        prev && prev > 0
          ? Number(((item.quantidadeTotal / prev) * 100).toFixed(1))
          : undefined;

      return {
        produtoAgro: item.produtoAgro,
        unidadeFisica: item.unidadeFisica,
        quantidadeTotalComprometida: Number(item.quantidadeTotal.toFixed(2)),
        valorTotalFixadoEstimado: Number(item.valorTotal.toFixed(2)),
        quantidadePrevisaoSafraOuRebanho: prev,
        saldoLivreDisponivel: saldoLivre !== undefined ? Number(saldoLivre.toFixed(2)) : undefined,
        percentualComprometido: pct,
      };
    },
  );

  return {
    contratosAtivosCount: ativos.length,
    valorTotalComprometidoGeral: Number(valorGeral.toFixed(2)),
    posicaoPorProduto,
  };
}

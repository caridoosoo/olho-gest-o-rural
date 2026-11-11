import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CATEGORIA_IDS,
  PropriedadeCreateSchema,
  calcularLiquidoParcela,
  filtrarCategoriasPorPerfil,
  sugerirCategoriaPorItemFiscal,
} from './index.js';

describe('@olho/shared - Regras de Domínio Rural', () => {
  it('valida soma de 100% no Bloco 0045 do LCDPR para condomínio e parceria', () => {
    const valido = PropriedadeCreateSchema.safeParse({
      nome: 'Fazenda Boa Esperança',
      uf: 'TO',
      perfilProdutivo: 'pecuaria',
      modoInterface: 'essencial',
      emailInboundSlug: 'fazenda-boa-esperanca',
      tipoExploracao: 'condominio',
      participacaoTitularPct: 60,
      participantesExploracao: [
        {
          cpfCnpj: '123.456.789-01',
          nomeRazaoSocial: 'João da Silva',
          tipoVinculo: 'condomino',
          percentual: 40,
        },
      ],
    });
    assert.equal(valido.success, true);

    const invalido = PropriedadeCreateSchema.safeParse({
      nome: 'Fazenda Incompleta',
      uf: 'MT',
      emailInboundSlug: 'fazenda-incompleta',
      tipoExploracao: 'parceria',
      participacaoTitularPct: 50,
      participantesExploracao: [
        {
          cpfCnpj: '12345678901',
          nomeRazaoSocial: 'Sócio Parceiro',
          tipoVinculo: 'parceiro_outorgado',
          percentual: 30,
        },
      ],
    });
    assert.equal(invalido.success, false);
  });

  it('separa retenção de FUNRURAL/SENAR na fonte de desconto comercial no cálculo líquido', () => {
    const liquido = calcularLiquidoParcela({
      valorParcela: 100_000,
      desconto: 500,
      valorRetencaoImposto: 1_500, // 1.5% FUNRURAL + SENAR PF
    });
    assert.equal(liquido, 98_000);
  });

  it('classifica NCM e descrição de insumos adaptando Pecuária vs. Lavoura', () => {
    const sal = sugerirCategoriaPorItemFiscal({
      ncm: '2309.90.90',
      descricao: 'SAL MINERAL MATSUDA FOSBOVI 30KG',
      perfilFazenda: 'pecuaria',
    });
    assert.equal(sal.categoriaId, CATEGORIA_IDS.NUTRICAO_REBANHO);
    assert.equal(sal.geraEntradaEstoque, true);

    const herbicidaPasto = sugerirCategoriaPorItemFiscal({
      ncm: '3808.93.29',
      descricao: 'HERBICIDA 2,4-D + PICLORAM',
      perfilFazenda: 'pecuaria',
    });
    assert.equal(herbicidaPasto.categoriaId, CATEGORIA_IDS.PASTAGENS_REFORMA);

    const herbicidaSoja = sugerirCategoriaPorItemFiscal({
      ncm: '3808.93.29',
      descricao: 'HERBICIDA GLIFOSATO SAFRA SOJA',
      perfilFazenda: 'lavoura',
    });
    assert.equal(herbicidaSoja.categoriaId, CATEGORIA_IDS.INSUMOS_LAVOURA);
  });

  it('filtra categorias exibidas conforme o perfil produtivo da propriedade', () => {
    const catsPecuaria = filtrarCategoriasPorPerfil('pecuaria');
    assert.equal(
      catsPecuaria.some((c) => c.id === CATEGORIA_IDS.VENDA_GRAOS_SAFRA),
      false,
    );
    assert.equal(
      catsPecuaria.some((c) => c.id === CATEGORIA_IDS.VENDA_GADO),
      true,
    );
  });
});

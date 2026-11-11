import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classificarResultadoSyncOffline, type StoredOfflineMutation } from './offline-db.ts';
import {
  FOTOS,
  GRUPOS_NAVEGACAO,
  PLANOS,
  agruparDespesasPorCategoria,
  agruparFluxoMensal,
  calcularFluxoBifurcado,
  criarRegistroConsentimento,
  criarSnapshotFazendaModeloLocal,
  gerarProtocoloExclusao,
  lerConsentimento,
  localizarItemNavegacao,
  montarExportacaoLgpd,
  montarMailtoExclusao,
  nomeArquivoExportacao,
  percentualDaBarra,
  salvarConsentimento,
  serializarExportacaoLgpd,
  traduzirErroRede,
} from './studio-content.ts';

function lanc(
  natureza: 'despesa' | 'receita' | 'transferencia_interna',
  valorTotal: number,
  data: string,
  categoriaId = 'cat-a',
) {
  return {
    id: `${natureza}-${valorTotal}-${data}`,
    propriedadeId: 'p1',
    natureza,
    categoriaId,
    descricao: 'x',
    valorTotal,
    compoeLcdpr: true,
    parcelas: [
      {
        id: 'pc',
        lancamentoId: 'l',
        propriedadeId: 'p1',
        numeroParcela: 1,
        totalParcelas: 1,
        dataVencimento: data,
        dataPagamento: data,
        valorParcela: valorTotal,
        jurosMulta: 0,
        desconto: 0,
        valorRetencaoImposto: 0,
        valorPago: valorTotal,
        status: 'pago' as const,
        contaCaixaId: null,
        contaDestinoSuprimentoId: null,
      },
    ],
  };
}

describe('Studio — conteúdo comercial e acessibilidade', () => {
  it('toda fotografia tem texto alternativo descritivo e URL https estável', () => {
    for (const foto of Object.values(FOTOS)) {
      assert.match(foto.src, /^https:\/\/images\.unsplash\.com\/photo-/);
      assert.ok(foto.alt.length >= 30, `alt curto demais: ${foto.alt}`);
    }
  });

  it('planos são 3, com exatamente um destaque e sem preço vazio', () => {
    assert.equal(PLANOS.length, 3);
    assert.equal(PLANOS.filter((p) => p.destaque).length, 1);
    assert.ok(PLANOS.every((p) => p.preco.startsWith('R$') && p.itens.length >= 4));
  });

  it('navegação cobre as 8 vistas exigidas, sem repetição', () => {
    const ids = GRUPOS_NAVEGACAO.flatMap((g) => g.itens.map((i) => i.id));
    assert.equal(ids.length, 8);
    assert.equal(new Set(ids).size, 8);
    assert.equal(localizarItemNavegacao('conciliacao').grupo, 'Financeiro & fiscal');
  });
});

describe('Studio — agregações do dashboard', () => {
  it('agrupa fluxo por mês ignorando transferências internas e mantém ordem cronológica', () => {
    const fluxo = agruparFluxoMensal([
      lanc('receita', 1000, '2026-11-03'),
      lanc('despesa', 400, '2026-11-05'),
      lanc('transferencia_interna', 999, '2026-11-06'),
      lanc('despesa', 100, '2026-09-10'),
    ]);
    assert.deepEqual(
      fluxo.map((m) => [m.rotulo, m.receitas, m.despesas]),
      [
        ['set/26', 0, 100],
        ['nov/26', 1000, 400],
      ],
    );
  });

  it('compõe despesas por categoria com percentuais que somam ~100% e barra mínima visível', () => {
    const comp = agruparDespesasPorCategoria(
      [
        lanc('despesa', 300, '2026-11-01', 'a'),
        lanc('despesa', 100, '2026-11-02', 'b'),
        lanc('receita', 9999, '2026-11-02', 'a'),
      ],
      (id) => `Categoria ${id}`,
    );
    assert.equal(comp[0]?.nome, 'Categoria a');
    assert.equal(comp[0]?.percentual, 75);
    assert.equal(percentualDaBarra(1, 1000), 2);
    assert.equal(percentualDaBarra(0, 1000), 0);
    assert.equal(percentualDaBarra(500, 1000), 50);
  });
});

describe('Studio — LGPD', () => {
  it('registra consentimento com timestamp e versão, e recusa JSON corrompido', () => {
    const memoria = new Map<string, string>();
    const store = {
      getItem: (k: string) => memoria.get(k) ?? null,
      setItem: (k: string, v: string) => void memoria.set(k, v),
    };
    const registro = criarRegistroConsentimento('2026-11-04T18:00:00.000Z', false);
    assert.equal(salvarConsentimento(registro, store), true);
    assert.deepEqual(lerConsentimento(store), registro);
    memoria.set('olho:consentimento:v1', '{"quebrado":true}');
    assert.equal(lerConsentimento(store), null);
  });

  it('cópia dos dados é whitelist: nunca carrega token, senha ou chave', () => {
    const exportacao = montarExportacaoLgpd({
      geradoEm: '2026-11-04T18:00:00.000Z',
      propriedade: {
        id: 'p1',
        tenantId: 't1',
        nome: 'Fazenda Vida Nova',
        municipio: 'Araguaína',
        uf: 'TO',
        perfilProdutivo: 'misto',
        modoInterface: 'completo',
        emailInboundSlug: 'vida-nova',
        emailInboundEndereco: 'vida-nova@notas.olho.agro',
        modeloDemonstracao: true,
        estoqueAtivo: true,
        estoqueConferenciaInicialPendente: false,
      },
      resumoCaixa: null,
      lancamentos: [],
      notasPendentes: [],
      centros: [],
      estoque: [],
      rebanho: null,
      custos: null,
      contratos: null,
      consentimento: null,
    });
    const json = serializarExportacaoLgpd(exportacao);
    assert.doesNotMatch(json, /accessToken|senha|password|pfx|secret/i);
    assert.equal(exportacao.formato, 'olho-exportacao-lgpd/1');
    assert.equal(
      nomeArquivoExportacao('Fazenda São João', '2026-11-04T18:00:00.000Z'),
      'olho-meus-dados-fazenda-sao-joao-2026-11-04.json',
    );
  });

  it('protocolo de exclusão é determinístico e o mailto leva o protocolo codificado', () => {
    const a = gerarProtocoloExclusao('2026-11-04T18:00:00.000Z', 'p1');
    const b = gerarProtocoloExclusao('2026-11-04T18:00:00.000Z', 'p1');
    assert.equal(a, b);
    assert.match(a, /^EXC-20261104-[0-9A-Z]{6}$/);
    const mailto = montarMailtoExclusao({
      protocolo: a,
      nomeFazenda: 'Fazenda Vida Nova',
      propriedadeId: 'p1',
    });
    assert.ok(mailto.startsWith('mailto:privacidade@olho.agro?subject='));
    assert.ok(mailto.includes(encodeURIComponent(a)));
  });
});

describe('Studio — fluxo bifurcado do resultado e resiliência offline', () => {
  it('divide a barra em entrou e saiu somando sempre 100%', () => {
    const f = calcularFluxoBifurcado(85, 15);
    assert.equal(f.percentualEntrou, 85);
    assert.equal(f.percentualSaiu, 15);
    assert.equal(f.percentualEntrou + f.percentualSaiu, 100);
  });

  it('sem movimento ou valores inválidos mantém ramos simétricos e visíveis', () => {
    const vazio = calcularFluxoBifurcado(0, Number.NaN);
    assert.equal(vazio.percentualEntrou, 0);
    assert.equal(vazio.alturaEntrou, 0.5);
    assert.ok(calcularFluxoBifurcado(1000, 1).alturaSaiu >= 0.08);
  });

  it('traduz Failed to fetch em mensagem clara em português rural', () => {
    const msg = traduzirErroRede(new TypeError('Failed to fetch'));
    assert.doesNotMatch(msg, /Failed to fetch/i);
    assert.match(msg, /Sem resposta do servidor local/i);
  });

  it('gera snapshot local completo da Fazenda Vida Nova (+R$ 99.953,00 e 212 cabeças)', () => {
    const snap = criarSnapshotFazendaModeloLocal();
    assert.equal(snap.propriedade.nome, 'Fazenda Vida Nova');
    assert.equal(snap.resumoCaixa.resultadoLiquidoFazenda, 99953);
    assert.equal(snap.notasPendentes.length, 2);
    assert.equal(snap.espelhoRebanho.totalPastoReal, 212);
    assert.equal(snap.espelhoRebanho.totalFichaAdapec, 198);
    const fluxo = calcularFluxoBifurcado(
      snap.resumoCaixa.entradasLiquidasCaixa,
      snap.resumoCaixa.saidasAtividadeRural,
    );
    assert.equal(fluxo.percentualEntrou, 87);
    assert.equal(fluxo.percentualSaiu, 13);
  });

  it('desvia mutação offline com erro para a fila de análise após 3 tentativas (anti-poison-pill)', () => {
    const base: StoredOfflineMutation = {
      clientMutationId: '11111111-1111-4111-8111-111111111111',
      propriedadeId: '22222222-2222-4222-8222-222222222222',
      operacao: 'lancamento.criar',
      criadoEmDispositivo: '2026-11-10T10:00:00.000Z',
      payload: {},
      descricaoAmigavel: 'Gasto com Diesel S10',
      tentativas: 1,
    };

    // 2ª falha (tentativas passa de 1 -> 2): continua na fila ativa com tentativas=2
    const r2 = classificarResultadoSyncOffline(
      [base],
      [{ clientMutationId: base.clientMutationId, status: 'error', errorCode: 'VALIDATION_ERROR' }],
    );
    assert.equal(r2.idsParaRemoverDaFila.length, 0);
    assert.equal(r2.itensParaFilaAnalise.length, 0);
    assert.equal(r2.itensParaAtualizarTentativa[0]?.tentativas, 2);

    // 3ª falha (tentativas passa de 2 -> 3): removida da fila ativa e desviada para fila de análise
    const r3 = classificarResultadoSyncOffline(
      [r2.itensParaAtualizarTentativa[0]!],
      [{ clientMutationId: base.clientMutationId, status: 'error', errorCode: 'VALIDATION_ERROR' }],
      '2026-11-10T10:05:00.000Z',
    );
    assert.deepEqual(r3.idsParaRemoverDaFila, [base.clientMutationId]);
    assert.equal(r3.itensParaAtualizarTentativa.length, 0);
    assert.equal(r3.itensParaFilaAnalise.length, 1);
    assert.equal(r3.itensParaFilaAnalise[0]?.tentativas, 3);
    assert.equal(r3.itensParaFilaAnalise[0]?.ultimoErroCodigo, 'VALIDATION_ERROR');
  });
});

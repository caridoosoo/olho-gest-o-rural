'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Camera,
  Check,
  FileText,
  Landmark,
  Mic,
  Plus,
  Wallet,
} from 'lucide-react';
import { CATEGORIAS_PADRAO_OLHO, type PerfilProdutivoFazenda } from '@olho/shared';
import {
  formatarDataCurtaBr,
  formatarMoedaBrl,
  obterVocabularioPorPerfil,
} from '../lib/rural-vocabulary';
import {
  agruparDespesasPorCategoria,
  agruparFluxoMensal,
  percentualDaBarra,
} from '../lib/studio-content';
import type { LancamentoView, ResumoCaixaView } from '../lib/types';
import { FluxoBifurcado } from './charts/FluxoBifurcado';

interface PainelLucroNoBolsoProps {
  perfilProdutivo: PerfilProdutivoFazenda;
  resumoCaixa: ResumoCaixaView | null;
  lancamentos: LancamentoView[];
  notasPendentesCount: number;
  modoSomenteLeituraContador: boolean;
  onIrParaNotas: () => void;
  onAbrirLancamentoRapido: (abaInicial?: 'despesa' | 'receita' | 'transferencia_interna') => void;
  onAbrirCopilotoCampo?: (modo: 'voz' | 'foto') => void;
  onBaixarParcela: (params: {
    parcelaId: string;
    contaCaixaId: string;
    valorFunruralRetido: number;
  }) => Promise<void>;
}

type ModoVisaoFluxo = 'realizado' | 'projetado' | 'por_cabeca';

function formatarCompacto(valor: number): string {
  const abs = Math.abs(valor);
  if (abs >= 1_000_000) return `${(valor / 1_000_000).toFixed(1).replace('.', ',')} mi`;
  if (abs >= 1_000) return `${(valor / 1_000).toFixed(1).replace('.', ',')} mil`;
  return valor.toFixed(0);
}

export function PainelLucroNoBolso({
  perfilProdutivo,
  resumoCaixa,
  lancamentos,
  notasPendentesCount,
  modoSomenteLeituraContador,
  onIrParaNotas,
  onAbrirLancamentoRapido,
  onAbrirCopilotoCampo,
  onBaixarParcela,
}: PainelLucroNoBolsoProps) {
  const vocab = obterVocabularioPorPerfil(perfilProdutivo);
  const [parcelaEmBaixaId, setParcelaEmBaixaId] = useState<string | null>(null);
  const [funruralBaixaInput, setFunruralBaixaInput] = useState('0');
  const [modoVisaoFluxo, setModoVisaoFluxo] = useState<ModoVisaoFluxo>('realizado');

  const contaBanco = resumoCaixa?.contas.find((c) => c.tipo === 'banco') ?? null;
  const contaMaoCampo = resumoCaixa?.contas.find((c) => c.tipo === 'suprimento_caixa') ?? null;

  const receitaBrutaBase = resumoCaixa?.receitaBruta ?? 0;
  const retidoBase = resumoCaixa?.impostosRetidosFonte ?? 0;
  const entrouLiquidoBase = resumoCaixa?.entradasLiquidasCaixa ?? 0;
  const custeioBase = resumoCaixa?.saidasAtividadeRural ?? 0;
  const resultadoBase = resumoCaixa?.resultadoLiquidoFazenda ?? 0;

  // Soma parcelas pendentes para o modo "Simular com contas a pagar/receber"
  const pendentesResumo = useMemo(() => {
    let entradasPend = 0;
    let saidasPend = 0;
    for (const l of lancamentos) {
      if (l.natureza === 'transferencia_interna') continue;
      for (const p of l.parcelas) {
        if (p.status === 'pendente') {
          if (l.natureza === 'receita') entradasPend += p.valorParcela;
          else if (l.natureza === 'despesa') saidasPend += p.valorParcela;
        }
      }
    }
    return { entradasPend, saidasPend };
  }, [lancamentos]);

  const cabecasReferencia = 212;
  const divisor = modoVisaoFluxo === 'por_cabeca' ? cabecasReferencia : 1;

  const entrouExibido =
    modoVisaoFluxo === 'projetado'
      ? entrouLiquidoBase + pendentesResumo.entradasPend
      : Number((entrouLiquidoBase / divisor).toFixed(2));

  const custeioExibido =
    modoVisaoFluxo === 'projetado'
      ? custeioBase + pendentesResumo.saidasPend
      : Number((custeioBase / divisor).toFixed(2));

  const receitaBrutaExibida =
    modoVisaoFluxo === 'projetado'
      ? receitaBrutaBase + pendentesResumo.entradasPend
      : Number((receitaBrutaBase / divisor).toFixed(2));

  const retidoExibido = Number((retidoBase / divisor).toFixed(2));
  const resultadoExibido = Number((entrouExibido - custeioExibido).toFixed(2));

  const maiorDre = Math.max(
    receitaBrutaBase,
    entrouLiquidoBase,
    custeioBase,
    Math.abs(resultadoBase),
    1,
  );

  const saldoBanco = contaBanco?.saldoAtualEstimado ?? 0;
  const saldoCampo = contaMaoCampo?.saldoAtualEstimado ?? 0;
  const maiorSaldo = Math.max(saldoBanco, saldoCampo, 1);

  function obterNomeCategoria(catId: string): string {
    return (
      CATEGORIAS_PADRAO_OLHO.find((c) => c.id === catId)?.nomeExibicao ?? 'Movimento financeiro'
    );
  }

  const fluxo = useMemo(() => agruparFluxoMensal(lancamentos), [lancamentos]);
  const maiorFluxo = Math.max(1, ...fluxo.flatMap((m) => [m.receitas, m.despesas]));
  const composicao = useMemo(
    () => agruparDespesasPorCategoria(lancamentos, obterNomeCategoria),
    [lancamentos],
  );

  const linhasDre: Array<{
    rotulo: string;
    valor: number;
    sinal: '+' | '-' | '';
    tom: 'entrada' | 'saida' | 'neutro';
  }> = [
    { rotulo: 'Receita bruta (vendas)', valor: receitaBrutaBase, sinal: '+', tom: 'entrada' },
    { rotulo: 'FUNRURAL e SENAR retidos na fonte', valor: retidoBase, sinal: '-', tom: 'saida' },
    { rotulo: 'Entrou líquido no banco', valor: entrouLiquidoBase, sinal: '+', tom: 'entrada' },
    { rotulo: 'Saiu para custeio da fazenda', valor: custeioBase, sinal: '-', tom: 'saida' },
  ];

  const rotuloHero =
    modoVisaoFluxo === 'realizado'
      ? 'Saldo líquido no bolso (caixa realizado)'
      : modoVisaoFluxo === 'projetado'
        ? 'Saldo projetado (incluindo parcelas em aberto)'
        : `Resultado médio por cabeça (${cabecasReferencia} cabeças)`;

  return (
    <div className="st-grid">
      {notasPendentesCount > 0 ? (
        <section className="st-banner st-c12" aria-label="Notas aguardando confirmação">
          <FileText size={22} aria-hidden="true" />
          <div>
            <strong>
              <span className="tabular">{notasPendentesCount}</span> nota(s) fiscal(is) aguardando
              sua conferência
            </strong>
            <span>Confirme em 1 toque para lançar a despesa no caixa e dar entrada no galpão.</span>
          </div>
          <button type="button" onClick={onIrParaNotas} className="st-btn st-btn-primary">
            Ver notas ({notasPendentesCount})
          </button>
        </section>
      ) : null}

      <section className="st-panel st-hero st-c9" aria-labelledby="resultado-titulo">
        <div className="st-hero-top-grid">
          <div className="st-hero-texto">
            <h1 id="resultado-titulo" className="st-hero-rotulo">
              {rotuloHero}
            </h1>
            <strong
              className={`tabular st-hero-valor ${resultadoExibido >= 0 ? '' : 'st-saida'}`}
            >
              {resultadoExibido >= 0 ? '+' : '-'}
              {formatarMoedaBrl(Math.abs(resultadoExibido))}
            </strong>
            <span className="st-hint">
              {modoVisaoFluxo === 'realizado'
                ? 'Regime de caixa: considera o dia em que o dinheiro entrou ou saiu do banco'
                : modoVisaoFluxo === 'projetado'
                  ? 'Simulação somando as parcelas a pagar e a receber já lançadas'
                  : 'Indicador unitário dividindo entradas e saídas pelo rebanho atual'}
            </span>
          </div>
          <div className="st-hero-fluxo">
            <FluxoBifurcado
              entrou={entrouExibido}
              saiu={custeioExibido}
              receitaBruta={receitaBrutaExibida}
              impostosRetidos={retidoExibido}
              descricao={`Fluxo do caixa: entrou ${formatarMoedaBrl(entrouExibido)} e saiu ${formatarMoedaBrl(custeioExibido)}`}
            />
          </div>
        </div>

        {/* Barra Interativa de Leitura do Fluxo (Substitui a duplicação das contas bancárias) */}
        <div
          className="st-hero-modos-bar"
          role="group"
          aria-label="Alternar leitura do fluxo de caixa"
        >
          <span className="st-hero-modos-label">Leitura do gráfico:</span>
          <div className="st-hero-modos-pills">
            <button
              type="button"
              aria-pressed={modoVisaoFluxo === 'realizado'}
              onClick={() => setModoVisaoFluxo('realizado')}
              className={`st-hero-modo-pill ${modoVisaoFluxo === 'realizado' ? 'is-active' : ''}`}
            >
              Caixa realizado
            </button>
            <button
              type="button"
              aria-pressed={modoVisaoFluxo === 'projetado'}
              onClick={() => setModoVisaoFluxo('projetado')}
              className={`st-hero-modo-pill ${modoVisaoFluxo === 'projetado' ? 'is-active' : ''}`}
            >
              Projetado com parcelas abertas
            </button>
            <button
              type="button"
              aria-pressed={modoVisaoFluxo === 'por_cabeca'}
              onClick={() => setModoVisaoFluxo('por_cabeca')}
              className={`st-hero-modo-pill ${modoVisaoFluxo === 'por_cabeca' ? 'is-active' : ''}`}
            >
              Valor por cabeça ({cabecasReferencia} cab.)
            </button>
          </div>
        </div>
      </section>

      {!modoSomenteLeituraContador && onAbrirCopilotoCampo ? (
        <section className="st-dock st-c3" aria-label="Registrar por áudio ou foto">
          <button
            type="button"
            onClick={() => onAbrirCopilotoCampo('voz')}
            className="st-dock-btn"
          >
            <span className="st-dock-icone">
              <Mic size={24} aria-hidden="true" />
            </span>
            <span>Falar Gasto / Manejo</span>
          </button>
          <button
            type="button"
            onClick={() => onAbrirCopilotoCampo('foto')}
            className="st-dock-btn"
          >
            <span className="st-dock-icone">
              <Camera size={24} aria-hidden="true" />
            </span>
            <span>Foto de Recibo</span>
          </button>
        </section>
      ) : null}

      <section className="st-panel st-c5" aria-labelledby="contas-titulo">
        <header className="st-panel-head">
          <h2 id="contas-titulo">Contas e disponibilidade</h2>
        </header>

        <div className="st-contas">
          <div className="st-conta">
            <div className="st-conta-topo">
              <Landmark size={18} aria-hidden="true" />
              <span>{contaBanco?.nome ?? 'Conta Banco Principal'}</span>
            </div>
            <strong className="tabular st-conta-valor">{formatarMoedaBrl(saldoBanco)}</strong>
            <div className="st-barra" role="presentation">
              <span style={{ width: `${percentualDaBarra(saldoBanco, maiorSaldo)}%` }} />
            </div>
          </div>

          <div className="st-conta">
            <div className="st-conta-topo">
              <Wallet size={18} aria-hidden="true" />
              <span>{vocab.nomeCaixaMaoCampo}</span>
            </div>
            <strong className="tabular st-conta-valor">{formatarMoedaBrl(saldoCampo)}</strong>
            <div className="st-barra st-barra-ocre" role="presentation">
              <span style={{ width: `${percentualDaBarra(saldoCampo, maiorSaldo)}%` }} />
            </div>
            {!modoSomenteLeituraContador ? (
              <button
                type="button"
                onClick={() => onAbrirLancamentoRapido('transferencia_interna')}
                className="st-btn st-btn-ghost st-btn-block"
              >
                <ArrowRightLeft size={17} aria-hidden="true" />
                <span>{vocab.acaoSuprimentoCurta}</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="st-panel st-c7" aria-labelledby="extrato-titulo">
        <header className="st-panel-head">
          <h2 id="extrato-titulo">Livro-caixa da fazenda</h2>
          {!modoSomenteLeituraContador ? (
            <button
              type="button"
              onClick={() => onAbrirLancamentoRapido('despesa')}
              className="st-btn st-btn-ghost st-btn-sm"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Registrar gasto</span>
            </button>
          ) : null}
        </header>

        {lancamentos.length === 0 ? (
          <div className="st-vazio-acoes">
            <p>
              O livro-caixa está pronto para o primeiro registro. Confirme uma nota fiscal recebida,
              emita uma NFP-e ou lance um gasto de campo.
            </p>
            {!modoSomenteLeituraContador ? (
              <div className="st-linha-botoes">
                <button type="button" onClick={onIrParaNotas} className="st-btn st-btn-ghost">
                  <FileText size={17} aria-hidden="true" />
                  <span>Conferir notas recebidas</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAbrirLancamentoRapido('despesa')}
                  className="st-btn st-btn-primary"
                >
                  <Plus size={17} aria-hidden="true" />
                  <span>Lançar primeiro gasto</span>
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="ledger-list">
            <div className="st-ledger-tab st-ledger-cab" aria-hidden="true">
              <span>Data</span>
              <span>Descrição</span>
              <span>Valor</span>
            </div>
            {lancamentos.map((lanc) => {
              const p1 = lanc.parcelas[0];
              const pendente = p1?.status === 'pendente';
              const corValor =
                lanc.natureza === 'receita'
                  ? 'var(--money-in)'
                  : lanc.natureza === 'despesa'
                    ? 'var(--money-out)'
                    : 'var(--text-primary)';
              const dataLinha = pendente ? p1?.dataVencimento : p1?.dataPagamento;

              return (
                <div
                  key={lanc.id}
                  className={`ledger-row ${pendente ? 'ledger-row-pending' : ''}`}
                >
                  <div className="st-ledger-tab">
                    <div className="st-ledger-meta">
                      <span className="tabular st-ledger-data">{formatarDataCurtaBr(dataLinha)}</span>
                      <span className="st-ledger-cat-inline">
                        {obterNomeCategoria(lanc.categoriaId)} · {pendente ? 'A pagar' : 'Pago'}
                      </span>
                    </div>
                    <div className="st-ledger-desc">
                      <strong className="st-ledger-titulo">{lanc.descricao}</strong>
                      <span className="st-ledger-cat-sub">
                        {obterNomeCategoria(lanc.categoriaId)} · {pendente ? 'A pagar' : 'Pago'}
                      </span>
                    </div>
                    <div className="tabular st-ledger-valor" style={{ color: corValor }}>
                      {lanc.natureza === 'transferencia_interna' ? (
                        <ArrowRightLeft size={16} aria-hidden="true" />
                      ) : lanc.natureza === 'receita' ? (
                        '+'
                      ) : (
                        '-'
                      )}
                      {formatarMoedaBrl(lanc.valorTotal)}
                    </div>
                  </div>

                  {pendente && p1 && contaBanco && !modoSomenteLeituraContador ? (
                    <div>
                      {parcelaEmBaixaId === p1.id ? (
                        <div className="st-baixa">
                          {lanc.natureza === 'receita' ? (
                            <div className="st-field">
                              <label htmlFor={`funrural-${p1.id}`}>
                                Desconto de FUNRURAL/SENAR na nota (R$)
                              </label>
                              <input
                                id={`funrural-${p1.id}`}
                                type="text"
                                inputMode="decimal"
                                value={funruralBaixaInput}
                                onChange={(e) => setFunruralBaixaInput(e.target.value)}
                                className="st-input tabular"
                              />
                            </div>
                          ) : null}
                          <div className="st-linha-botoes">
                            <button
                              type="button"
                              onClick={() => setParcelaEmBaixaId(null)}
                              className="st-btn st-btn-ghost"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ret = Number(funruralBaixaInput.replace(',', '.')) || 0;
                                await onBaixarParcela({
                                  parcelaId: p1.id,
                                  contaCaixaId: contaBanco.id,
                                  valorFunruralRetido: lanc.natureza === 'receita' ? ret : 0,
                                });
                                setParcelaEmBaixaId(null);
                                setFunruralBaixaInput('0');
                              }}
                              className="st-btn st-btn-primary"
                            >
                              <Check size={17} aria-hidden="true" />
                              <span>Confirmar baixa no banco</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setParcelaEmBaixaId(p1.id)}
                          className="st-btn st-btn-ghost st-btn-sm"
                        >
                          <Check size={16} aria-hidden="true" />
                          <span>
                            {lanc.natureza === 'receita'
                              ? 'Confirmar entrada no banco'
                              : 'Dar baixa como pago'}
                          </span>
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="st-panel st-c7" aria-labelledby="dre-titulo">
        <header className="st-panel-head">
          <h2 id="dre-titulo">Demonstrativo do caixa realizado</h2>
          <span className="st-hint">Considera o dia em que o dinheiro entrou ou saiu do banco</span>
        </header>

        <div className="st-dre" role="list">
          {linhasDre.map((l) => (
            <div key={l.rotulo} className="st-dre-linha" role="listitem">
              <span className="st-dre-rotulo">{l.rotulo}</span>
              <div className="st-barra" role="presentation">
                <span
                  className={l.tom === 'entrada' ? '' : 'st-barra-ocre'}
                  style={{ width: `${percentualDaBarra(l.valor, maiorDre)}%` }}
                />
              </div>
              <strong className={`tabular st-dre-valor st-${l.tom}`}>
                {l.sinal}
                {formatarMoedaBrl(l.valor)}
              </strong>
            </div>
          ))}
          <div className="st-dre-linha st-dre-total" role="listitem">
            <span className="st-dre-rotulo">Resultado líquido da fazenda</span>
            <div className="st-barra st-barra-forte" role="presentation">
              <span
                className={resultadoBase < 0 ? 'st-barra-perigo' : ''}
                style={{ width: `${percentualDaBarra(Math.abs(resultadoBase), maiorDre)}%` }}
              />
            </div>
            <strong
              className={`tabular st-dre-valor ${resultadoBase >= 0 ? 'st-entrada' : 'st-saida'}`}
            >
              {resultadoBase >= 0 ? '+' : '-'}
              {formatarMoedaBrl(Math.abs(resultadoBase))}
            </strong>
          </div>
        </div>
      </section>

      <section className="st-panel st-c5" aria-labelledby="composicao-titulo">
        <header className="st-panel-head">
          <h2 id="composicao-titulo">Para onde vai o custeio</h2>
        </header>
        {composicao.length === 0 ? (
          <p className="st-vazio">Sem despesas lançadas ainda.</p>
        ) : (
          <ul className="st-composicao">
            {composicao.map((c) => (
              <li key={c.nome}>
                <div className="st-composicao-topo">
                  <span>{c.nome}</span>
                  <strong className="tabular">{formatarMoedaBrl(c.total)}</strong>
                </div>
                <div className="st-barra st-barra-ocre" role="presentation">
                  <span style={{ width: `${c.percentual}%` }} />
                </div>
                <small className="tabular">{c.percentual.toFixed(1)}% das saídas</small>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="st-panel st-c12" aria-labelledby="fluxo-titulo">
        <header className="st-panel-head">
          <h2 id="fluxo-titulo">Evolução mensal: receita × despesa</h2>
          <span className="st-legenda">
            <span className="st-legenda-item">
              <i className="st-chip-verde" aria-hidden="true" /> Receita
            </span>
            <span className="st-legenda-item">
              <i className="st-chip-ocre" aria-hidden="true" /> Despesa
            </span>
          </span>
        </header>

        {fluxo.length === 0 ? (
          <p className="st-vazio">
            O gráfico aparece com o primeiro lançamento. Confirme uma nota ou registre um gasto.
          </p>
        ) : (
          <>
            <div
              className="st-colunas"
              role="img"
              aria-label={`Fluxo mensal. ${fluxo
                .map(
                  (m) =>
                    `${m.rotulo}: receita ${formatarMoedaBrl(m.receitas)}, despesa ${formatarMoedaBrl(m.despesas)}`,
                )
                .join('. ')}`}
            >
              {fluxo.map((m) => (
                <div key={m.mes} className="st-coluna-grupo">
                  <div className="st-coluna-par">
                    <div className="st-coluna-item">
                      <span className="tabular st-coluna-valor">{formatarCompacto(m.receitas)}</span>
                      <div
                        className="st-coluna st-coluna-verde"
                        style={{ height: `${percentualDaBarra(m.receitas, maiorFluxo)}%` }}
                      />
                    </div>
                    <div className="st-coluna-item">
                      <span className="tabular st-coluna-valor">{formatarCompacto(m.despesas)}</span>
                      <div
                        className="st-coluna st-coluna-ocre"
                        style={{ height: `${percentualDaBarra(m.despesas, maiorFluxo)}%` }}
                      />
                    </div>
                  </div>
                  <span className="st-coluna-rotulo tabular">{m.rotulo}</span>
                </div>
              ))}
            </div>
            <table className="st-sr-only">
              <caption>Receitas e despesas por mês</caption>
              <thead>
                <tr>
                  <th scope="col">Mês</th>
                  <th scope="col">Receitas</th>
                  <th scope="col">Despesas</th>
                </tr>
              </thead>
              <tbody>
                {fluxo.map((m) => (
                  <tr key={m.mes}>
                    <th scope="row">{m.rotulo}</th>
                    <td>{formatarMoedaBrl(m.receitas)}</td>
                    <td>{formatarMoedaBrl(m.despesas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}

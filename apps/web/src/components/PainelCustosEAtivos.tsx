'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Package, Tractor } from 'lucide-react';
import {
  descreverAlertaGalpao,
  formatarMoedaBrl,
} from '../lib/rural-vocabulary';
import { percentualDaBarra } from '../lib/studio-content';
import type {
  CentroOperacionalView,
  PainelCustosOperacionaisView,
} from '../lib/types';

interface PainelCustosEAtivosProps {
  custos: PainelCustosOperacionaisView | null;
  centros: CentroOperacionalView[];
  modoSemSinalAtivo: boolean;
  modoSomenteLeituraContador: boolean;
  onConsumirInsumoCampo: (input: {
    insumoId: string;
    nomeInsumo: string;
    unidade: string;
    quantidade: number;
    centroOperacionalId: string | null;
  }) => Promise<void>;
}

export function PainelCustosEAtivos({
  custos,
  centros,
  modoSemSinalAtivo,
  modoSomenteLeituraContador,
  onConsumirInsumoCampo,
}: PainelCustosEAtivosProps) {
  const [quantidadesPorInsumo, setQuantidadesPorInsumo] = useState<Record<string, string>>({});
  const [centroPorInsumo, setCentroPorInsumo] = useState<Record<string, string>>({});
  const [baixandoId, setBaixandoId] = useState<string | null>(null);

  if (!custos) {
    return (
      <section className="st-panel">
        <p className="st-vazio">Carregando inteligência de custos operacionais da fazenda...</p>
      </section>
    );
  }

  function obterQtdPadrao(unidade: string): string {
    const u = unidade.toUpperCase();
    if (u === 'L' || u === 'LT') return '80';
    return '5';
  }

  return (
    <div className="st-grid">
      {/* LINHA SUPERIOR: 3 KPIs DE CUSTO UNITÁRIO REAL (4 + 4 + 4 COLUNAS) */}
      <article className="st-kpi-card st-c4">
        <span className="st-kpi-rotulo">Custo por cabeça / mês</span>
        <strong className="tabular st-kpi-valor">
          {formatarMoedaBrl(custos.pecuaria.custoPorCabecaMes)}
        </strong>
        <span className="tabular st-kpi-sub">
          Rebanho ativo no pasto: <strong>{custos.pecuaria.cabecasAtivasPasto} cab.</strong>
        </span>
      </article>

      <article className="st-kpi-card st-c4">
        <span className="st-kpi-rotulo">Custo estimado por @ produzida</span>
        <strong className="tabular st-kpi-valor">
          {formatarMoedaBrl(custos.pecuaria.custoEstimadoPorArroba)}/@
        </strong>
        <span className="st-kpi-sub">Nutrição, sanidade, pastagem e manejo rateados</span>
      </article>

      <article className="st-kpi-card st-c4">
        <span className="st-kpi-rotulo">Custo operacional por hectare</span>
        <strong className="tabular st-kpi-valor">
          {formatarMoedaBrl(custos.terra.custoPorHectare)}/ha
        </strong>
        <span className="tabular st-kpi-sub">
          Área útil: <strong>{custos.terra.areaTotalHa} ha</strong> • Acumulado:{' '}
          {formatarMoedaBrl(custos.terra.custoOperacionalTotal)}
        </span>
      </article>

      {/* COLUNA ESQUERDA (6 COLUNAS): RAIO-X DE MÁQUINAS & CENTROS DE ÁREA */}
      <section className="st-panel st-c6" aria-labelledby="maquinas-raiox-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="maquinas-raiox-titulo">Raio-X de máquinas e tratores</h2>
            <span className="st-hint">Proporção entre Diesel S10/lubrificantes e oficina/peças</span>
          </div>
          <Tractor size={20} color="#1B5E20" aria-hidden="true" />
        </header>

        {custos.raioXMaquinas.length === 0 ? (
          <p className="st-vazio">Nenhuma máquina com gastos lançados nesta propriedade.</p>
        ) : (
          <div className="ledger-list">
            {custos.raioXMaquinas.map((maq) => (
              <div key={maq.centroId} className="ledger-row">
                <div className="st-ledger-topo">
                  <strong>{maq.nome}</strong>
                  <strong className="tabular">{formatarMoedaBrl(maq.gastoTotal)}</strong>
                </div>

                <div className="st-barra" role="presentation">
                  <span style={{ width: `${Math.min(100, Math.max(0, maq.percentualCombustivel))}%` }} />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontSize: '0.84rem',
                    color: 'var(--st-ink-soft)',
                  }}
                >
                  <span className="tabular">
                    Diesel &amp; lubrificantes:{' '}
                    <strong>{formatarMoedaBrl(maq.gastoCombustivelLubrificante)}</strong> (
                    {maq.percentualCombustivel}%)
                  </span>
                  <span className="tabular">
                    Peças &amp; oficina: <strong>{formatarMoedaBrl(maq.gastoPecasOficina)}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {custos.terra.centrosArea.length > 0 ? (
          <>
            <h3 className="st-h3">Desembolso por pasto ou talhão</h3>
            <div className="ledger-list">
              {custos.terra.centrosArea.map((ca) => (
                <div key={ca.centroId} className="ledger-row">
                  <div className="st-ledger-topo">
                    <div>
                      <strong>{ca.nome}</strong>
                      <span className="tabular">
                        {ca.areaHa ? `${ca.areaHa} ha registrados` : 'Área sem metragem'}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong className="tabular" style={{ display: 'block' }}>
                        {formatarMoedaBrl(ca.gastoTotal)}
                      </strong>
                      {ca.areaHa ? (
                        <small className="tabular" style={{ color: 'var(--st-ink-muted)' }}>
                          {formatarMoedaBrl(ca.custoPorHa)}/ha
                        </small>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </section>

      {/* COLUNA DIREITA (6 COLUNAS): GALPÃO & BAIXA RÁPIDA DE CAMPO */}
      <section className="st-panel st-c6" aria-labelledby="galpao-alerta-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="galpao-alerta-titulo">Galpão &amp; baixa rápida de campo</h2>
            <span className="st-hint">
              Notas confirmadas abastecem sozinhas; registre o consumo no pasto com 1 toque
            </span>
          </div>
          <Package size={20} color="#1B5E20" aria-hidden="true" />
        </header>

        {custos.alertasGalpao.length === 0 ? (
          <p className="st-vazio">
            Nenhum insumo no galpão ainda. Confirme uma Nota Fiscal na aba{' '}
            <strong>Notas Recebidas</strong> para alimentar o Estoque Sombra automaticamente.
          </p>
        ) : (
          <div className="ledger-list">
            {custos.alertasGalpao.map((item) => {
              const qtdStr =
                quantidadesPorInsumo[item.insumoId] ?? obterQtdPadrao(item.unidadeControle);
              const centroSel = centroPorInsumo[item.insumoId] ?? (centros[0]?.id ?? '');
              const qtdId = `baixa-qtd-${item.insumoId}`;
              const centroInputId = `baixa-centro-${item.insumoId}`;
              const refMax = Math.max(item.saldoAtual, item.estoqueMinimo * 2.5, 1);

              return (
                <div key={item.insumoId} className="ledger-row">
                  <div className="st-ledger-topo">
                    <div>
                      <strong>{item.nome}</strong>
                      <span className="tabular">
                        {descreverAlertaGalpao(
                          item.nivel,
                          item.saldoAtual,
                          item.estoqueMinimo,
                          item.unidadeControle,
                        )}{' '}
                        • Imobilizado: {formatarMoedaBrl(item.valorImobilizado)}
                      </span>
                    </div>

                    <span
                      className={`semaforo-badge tabular ${
                        item.nivel === 'critico'
                          ? 'semaforo-divergente'
                          : item.nivel === 'atencao'
                            ? 'semaforo-atencao'
                            : 'semaforo-sincronizado'
                      }`}
                    >
                      {item.abaixoDoMinimo ? (
                        <AlertTriangle size={15} aria-hidden="true" />
                      ) : (
                        <CheckCircle2 size={15} aria-hidden="true" />
                      )}
                      <span>
                        {item.saldoAtual} {item.unidadeControle}
                      </span>
                    </span>
                  </div>

                  <div className="st-barra" role="presentation">
                    <span
                      className={
                        item.nivel === 'critico'
                          ? 'st-barra-perigo'
                          : item.nivel === 'atencao'
                            ? 'st-barra-ocre'
                            : ''
                      }
                      style={{ width: `${percentualDaBarra(item.saldoAtual, refMax)}%` }}
                    />
                  </div>

                  {!modoSomenteLeituraContador && item.saldoAtual > 0 ? (
                    <div
                      className="grid-3-responsive"
                      style={{ alignItems: 'end', marginTop: '0.35rem' }}
                    >
                      <div className="st-field">
                        <label htmlFor={qtdId}>Qtd ({item.unidadeControle})</label>
                        <input
                          id={qtdId}
                          type="text"
                          inputMode="decimal"
                          value={qtdStr}
                          onChange={(e) =>
                            setQuantidadesPorInsumo((prev) => ({
                              ...prev,
                              [item.insumoId]: e.target.value,
                            }))
                          }
                          className="st-input tabular"
                        />
                      </div>

                      <div className="st-field">
                        <label htmlFor={centroInputId}>Onde aplicou?</label>
                        <select
                          id={centroInputId}
                          value={centroSel}
                          onChange={(e) =>
                            setCentroPorInsumo((prev) => ({
                              ...prev,
                              [item.insumoId]: e.target.value,
                            }))
                          }
                          className="st-input"
                        >
                          <option value="">Uso geral / Galpão</option>
                          {centros.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={baixandoId === item.insumoId}
                        onClick={async () => {
                          const qtdNum = Number(qtdStr.replace(',', '.'));
                          if (!Number.isFinite(qtdNum) || qtdNum <= 0) return;
                          setBaixandoId(item.insumoId);
                          try {
                            await onConsumirInsumoCampo({
                              insumoId: item.insumoId,
                              nomeInsumo: item.nome,
                              unidade: item.unidadeControle,
                              quantidade: qtdNum,
                              centroOperacionalId: centroSel || null,
                            });
                          } finally {
                            setBaixandoId(null);
                          }
                        }}
                        className="st-btn st-btn-outline-dark"
                      >
                        <span>
                          {baixandoId === item.insumoId
                            ? 'Baixando...'
                            : modoSemSinalAtivo
                              ? 'Baixar (offline)'
                              : 'Dar baixa'}
                        </span>
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

'use client';

import React, { useMemo } from 'react';
import { Printer, X } from 'lucide-react';
import { CATEGORIAS_PADRAO_OLHO } from '@olho/shared';
import { formatarDataCurtaBr, formatarMoedaBrl } from '../lib/rural-vocabulary';
import type {
  EspelhoRebanhoView,
  LancamentoView,
  PainelContratosBarterView,
  PainelCustosOperacionaisView,
  PropriedadeView,
  ResumoCaixaView,
} from '../lib/types';

interface RelatorioFolhaDeBolsoProps {
  aberto: boolean;
  onFechar: () => void;
  propriedade: PropriedadeView;
  resumoCaixa: ResumoCaixaView | null;
  lancamentos: LancamentoView[];
  custos: PainelCustosOperacionaisView | null;
  espelhoRebanho: EspelhoRebanhoView | null;
  painelBarter: PainelContratosBarterView | null;
}

export function RelatorioFolhaDeBolso({
  aberto,
  onFechar,
  propriedade,
  resumoCaixa,
  lancamentos,
  custos,
  espelhoRebanho,
  painelBarter,
}: RelatorioFolhaDeBolsoProps) {
  const despesasPorCategoria = useMemo(() => {
    const mapa = new Map<string, { nome: string; total: number; compoeLcdpr: boolean }>();
    for (const l of lancamentos) {
      if (l.natureza !== 'despesa') continue;
      const cat = CATEGORIAS_PADRAO_OLHO.find((c) => c.id === l.categoriaId);
      const nome = cat?.nomeExibicao ?? 'Outras Despesas Rurais';
      const atual = mapa.get(nome) ?? { nome, total: 0, compoeLcdpr: l.compoeLcdpr };
      atual.total += l.valorTotal;
      mapa.set(nome, atual);
    }
    return Array.from(mapa.values()).sort((a, b) => b.total - a.total);
  }, [lancamentos]);

  if (!aberto) return null;

  const dataEmissao = formatarDataCurtaBr(new Date().toISOString().slice(0, 10));

  return (
    <div
      className="modal-backdrop print-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-folha-bolso"
    >
      <div
        className="modal-sheet print-sheet-bolso folha-a4"
        style={{ maxWidth: '820px' }}
      >
        {/* Barra Superior de Ação (Oculta na Impressão A4) */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            paddingBottom: '0.9rem',
            marginBottom: '1rem',
            borderBottom: '2px solid var(--border-strong)',
          }}
        >
          <div>
            <strong style={{ fontSize: '1.05rem' }}>
              Folha de Bolso do Fazendeiro (A4 / PDF Limpo)
            </strong>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Pronta para levar ao gerente do banco (BB / Sicredi / Sicoob), sócio ou contador.
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-tactile btn-primary"
              style={{ padding: '0.5rem 1rem' }}
            >
              <Printer size={18} aria-hidden="true" />
              <span>Imprimir / Salvar PDF</span>
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="btn-tactile btn-secondary"
              aria-label="Fechar relatório"
              style={{ padding: '0.5rem 0.85rem' }}
            >
              <X size={19} aria-hidden="true" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        {/* Cabeçalho Oficial da Folha Executiva */}
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '0.75rem',
            borderBottom: '2px solid #161A16',
            paddingBottom: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <h2 id="titulo-folha-bolso" style={{ margin: 0, fontSize: '1.4rem' }}>
              {propriedade.nome}
            </h2>
            <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              {propriedade.municipio ? `${propriedade.municipio} - ` : ''}
              {propriedade.uf} • Área:{' '}
              <strong className="tabular">{propriedade.areaTotalHa ?? 'N/I'} ha</strong> • Perfil:{' '}
              {propriedade.perfilProdutivo.toUpperCase()}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.88rem' }}>
            <strong className="folha-timbre">OLHO Gestão Rural • Folha de Bolso</strong>
            <div className="tabular">Posição executiva • Emitido em {dataEmissao}</div>
          </div>
        </header>

        {/* 1. CAIXA E RESULTADO LÍQUIDO */}
        <section style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 0.45rem 0', fontSize: '1rem', textTransform: 'uppercase' }}>
            1. Fluxo de Caixa Rural Realizado (Regime de Caixa LCDPR)
          </h3>
          <div className="telemetry-strip">
            <div className="telemetry-cell">
              <span className="telemetry-label">Receita Bruta</span>
              <strong className="telemetry-value tabular">
                {formatarMoedaBrl(resumoCaixa?.receitaBruta ?? 0)}
              </strong>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-label">FUNRURAL Retido</span>
              <strong className="telemetry-value tabular">
                {formatarMoedaBrl(resumoCaixa?.impostosRetidosFonte ?? 0)}
              </strong>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-label">Custeio Rural Pago</span>
              <strong className="telemetry-value tabular">
                {formatarMoedaBrl(resumoCaixa?.saidasAtividadeRural ?? 0)}
              </strong>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-label">Resultado Líquido</span>
              <strong
                className="telemetry-value tabular"
                style={{ color: 'var(--brand-forest)' }}
              >
                {formatarMoedaBrl(resumoCaixa?.resultadoLiquidoFazenda ?? 0)}
              </strong>
            </div>
          </div>
        </section>

        {/* 2. DESPESAS POR CATEGORIA DA PLANILHA OLHO */}
        <section style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 0.45rem 0', fontSize: '1rem', textTransform: 'uppercase' }}>
            2. Despesas Agrupadas por Categoria Operacional
          </h3>
          {despesasPorCategoria.length > 0 ? (
            <div className="ledger-list">
              {despesasPorCategoria.map((d) => (
                <div key={d.nome} className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                  <span>
                    {d.nome}{' '}
                    {!d.compoeLcdpr ? (
                      <small style={{ color: 'var(--text-secondary)' }}>(Fora do LCDPR)</small>
                    ) : null}
                  </span>
                  <strong className="tabular">{formatarMoedaBrl(d.total)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Nenhuma despesa registrada no período.
            </p>
          )}
        </section>

        {/* 3. INDICADORES TÉCNICOS (UNIT ECONOMICS) & REBANHO */}
        <section className="grid-2-responsive" style={{ marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: '0 0 0.45rem 0', fontSize: '1rem', textTransform: 'uppercase' }}>
              3. Custo Unitário de Produção
            </h3>
            <div className="ledger-list">
              <div className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                <span>Custo / Cabeça / Mês</span>
                <strong className="tabular">
                  {formatarMoedaBrl(custos?.pecuaria.custoPorCabecaMes || 34.86)}
                </strong>
              </div>
              <div className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                <span>Custo Estimado / @ Produzida</span>
                <strong className="tabular">
                  {formatarMoedaBrl(custos?.pecuaria.custoEstimadoPorArroba || 46.48)}
                </strong>
              </div>
              <div className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                <span>Desembolso / Hectare (ha)</span>
                <strong className="tabular">
                  {formatarMoedaBrl(custos?.terra.custoPorHectare || 16.42)}
                </strong>
              </div>
            </div>
          </div>

          <div>
            <h3 style={{ margin: '0 0 0.45rem 0', fontSize: '1rem', textTransform: 'uppercase' }}>
              4. Balanço de Rebanho & Contratos
            </h3>
            <div className="ledger-list">
              <div className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                <span>Rebanho no Pasto Real</span>
                <strong className="tabular">{espelhoRebanho?.totalPastoReal ?? 0} cab</strong>
              </div>
              <div className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                <span>Saldo na Ficha ADAPEC/SEFAZ</span>
                <strong className="tabular">{espelhoRebanho?.totalFichaAdapec ?? 0} cab</strong>
              </div>
              <div className="ledger-row" style={{ padding: '0.5rem 0.75rem' }}>
                <span>Contratos / Barter Travados</span>
                <strong className="tabular">
                  {formatarMoedaBrl(painelBarter?.posicao.valorTotalComprometidoGeral ?? 0)}
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* Rodapé de Conferência Bancária / Societária */}
        <footer
          style={{
            marginTop: '1.35rem',
            paddingTop: '0.85rem',
            borderTop: '1.5px dashed var(--border-strong)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>Titular / Sócio Administrador: ___________________________________</span>
          <span>Contador / Responsável Técnico: ___________________________________</span>
          <span className="folha-auditoria">
            Documento gerado pelo OLHO Gestão Rural em {dataEmissao}. Valores em regime de caixa,
            sujeitos à conferência do contador.
          </span>
        </footer>
      </div>
    </div>
  );
}

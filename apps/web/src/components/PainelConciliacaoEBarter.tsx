'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Landmark,
  PlusCircle,
  Scale,
  Upload,
  Zap,
} from 'lucide-react';
import type {
  BancoRuralHomologado,
  ConciliarLoteInput,
  ContratoProducaoBarterCreateInput,
  StatusContratoBarter,
  TipoContratoBarter,
} from '@olho/shared';
import { formatarDataCurtaBr, formatarMoedaBrl } from '../lib/rural-vocabulary';
import type {
  ContaCaixaView,
  ItemExtratoPersistidoView,
  PainelContratosBarterView,
} from '../lib/types';

interface PainelConciliacaoEBarterProps {
  contas: ContaCaixaView[];
  contaSelecionadaId: string;
  onSelecionarConta: (contaId: string) => void;
  itensPendentes: ItemExtratoPersistidoView[];
  painelBarter: PainelContratosBarterView | null;
  modoSomenteLeituraContador: boolean;
  modoSemSinalAtivo: boolean;
  onCarregarExemploOfx: (banco: BancoRuralHomologado) => Promise<void>;
  onImportarArquivoExtrato: (input: {
    banco: BancoRuralHomologado;
    tipoArquivo: 'ofx' | 'csv';
    conteudoArquivo: string;
  }) => Promise<void>;
  onConfirmarConciliacaoLote: (input: ConciliarLoteInput) => Promise<void>;
  onCriarContratoBarter: (
    input: Omit<ContratoProducaoBarterCreateInput, 'propriedadeId'>,
  ) => Promise<void>;
  onAtualizarStatusContrato: (
    contratoId: string,
    status: StatusContratoBarter,
  ) => Promise<void>;
}

const BANCOS_LABELS: Record<BancoRuralHomologado, string> = {
  sicredi: 'Sicredi (748)',
  banco_do_brasil: 'Banco do Brasil (001)',
  sicoob: 'Sicoob (756)',
  outro: 'Outro Banco Rural',
};

const TIPOS_CONTRATO_LABELS: Record<TipoContratoBarter, string> = {
  trava_arroba_boi: 'Trava de Arroba a Termo (@)',
  barter_insumo_soja: 'Barter Adubo/Semente × Soja',
  barter_insumo_milho: 'Barter Insumo × Milho',
  venda_futura_graos: 'Venda Futura de Safra',
  outro: 'Outro Contrato Rural',
};

export function PainelConciliacaoEBarter({
  contas,
  contaSelecionadaId,
  onSelecionarConta,
  itensPendentes,
  painelBarter,
  modoSomenteLeituraContador,
  modoSemSinalAtivo,
  onCarregarExemploOfx,
  onImportarArquivoExtrato,
  onConfirmarConciliacaoLote,
  onCriarContratoBarter,
  onAtualizarStatusContrato,
}: PainelConciliacaoEBarterProps) {
  const [bancoAtivo, setBancoAtivo] = useState<BancoRuralHomologado>('sicredi');
  const [selecionadosFitId, setSelecionadosFitId] = useState<Record<string, boolean>>({});
  const [processandoExtrato, setProcessandoExtrato] = useState(false);
  const [confirmandoLote, setConfirmandoLote] = useState(false);

  const [abrirFormBarter, setAbrirFormBarter] = useState(false);
  const [tipoContrato, setTipoContrato] = useState<TipoContratoBarter>('trava_arroba_boi');
  const [numeroContrato, setNumeroContrato] = useState('CTR-2026-08');
  const [parceiroNome, setParceiroNome] = useState('Frigorífico Regional / Trading');
  const [produtoAgro, setProdutoAgro] = useState('Boi Gordo');
  const [unidadeFisica, setUnidadeFisica] = useState('@');
  const [quantidadeComprometida, setQuantidadeComprometida] = useState('300');
  const [precoFixadoUnitario, setPrecoFixadoUnitario] = useState('318');
  const [dataVencimentoEntrega, setDataVencimentoEntrega] = useState('2027-02-20');
  const [salvandoContrato, setSalvandoContrato] = useState(false);

  useEffect(() => {
    const inicial: Record<string, boolean> = {};
    for (const item of itensPendentes) {
      inicial[item.fitId] = item.sugestaoMatch.confianca !== 'sem_correspondencia';
    }
    setSelecionadosFitId(inicial);
  }, [itensPendentes]);

  const contasBancarias = contas.filter((c) => c.tipo === 'banco');
  const contaEfetivaId = contaSelecionadaId || contasBancarias[0]?.id || contas[0]?.id || '';
  const itensMarcados = itensPendentes.filter((i) => selecionadosFitId[i.fitId]);

  async function handleUploadArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessandoExtrato(true);
    try {
      const conteudo = await file.text();
      const nomeLower = file.name.toLowerCase();
      const tipoArquivo: 'ofx' | 'csv' = nomeLower.endsWith('.csv') ? 'csv' : 'ofx';
      await onImportarArquivoExtrato({
        banco: bancoAtivo,
        tipoArquivo,
        conteudoArquivo: conteudo,
      });
    } finally {
      setProcessandoExtrato(false);
      e.target.value = '';
    }
  }

  async function handleConfirmarSelecionados() {
    if (!contaEfetivaId || itensMarcados.length === 0) return;
    setConfirmandoLote(true);
    try {
      await onConfirmarConciliacaoLote({
        contaCaixaId: contaEfetivaId,
        itens: itensMarcados.map((item) => {
          if (item.sugestaoMatch.parcelaCorrespondenteId) {
            return {
              fitId: item.fitId,
              parcelaId: item.sugestaoMatch.parcelaCorrespondenteId,
            };
          }
          return {
            fitId: item.fitId,
            criarLancamentoAvulso: true,
            categoriaId: item.sugestaoMatch.categoriaSugeridaId ?? undefined,
            descricao: item.memo,
          };
        }),
      });
    } finally {
      setConfirmandoLote(false);
    }
  }

  async function handleSubmitNovoContrato(e: React.FormEvent) {
    e.preventDefault();
    const qtd = Number(quantidadeComprometida.replace(',', '.'));
    const preco = Number(precoFixadoUnitario.replace(',', '.'));
    if (!Number.isFinite(qtd) || qtd <= 0) return;

    setSalvandoContrato(true);
    try {
      await onCriarContratoBarter({
        tipo: tipoContrato,
        numeroContrato: numeroContrato.trim(),
        parceiroNome: parceiroNome.trim(),
        produtoAgro: produtoAgro.trim(),
        unidadeFisica: unidadeFisica.trim(),
        quantidadeComprometida: qtd,
        precoFixadoUnitario: Number.isFinite(preco) && preco > 0 ? preco : undefined,
        dataVencimentoEntrega,
      });
      setAbrirFormBarter(false);
    } finally {
      setSalvandoContrato(false);
    }
  }

  return (
    <div className="st-grid">
      {/* COLUNA ESQUERDA (7 COLUNAS): CONCILIAÇÃO BANCÁRIA BB / SICREDI / SICOOB */}
      <section className="st-panel st-c7" aria-labelledby="conciliacao-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="conciliacao-titulo">Conciliação bancária em 1 toque</h2>
            <span className="st-hint">
              Banco do Brasil, Sicredi e Sicoob (.ofx / .csv) • boletos, FUNRURAL retido e tarifas
            </span>
          </div>
          <span className="semaforo-badge semaforo-sincronizado tabular">
            <Landmark size={15} aria-hidden="true" />
            <span>{itensPendentes.length} pendente(s)</span>
          </span>
        </header>

        <div className="grid-2-responsive" style={{ marginBottom: '0.95rem' }}>
          <div className="st-field">
            <label htmlFor="conciliacao-conta-select">Conta bancária da fazenda</label>
            <select
              id="conciliacao-conta-select"
              value={contaEfetivaId}
              onChange={(e) => onSelecionarConta(e.target.value)}
              className="st-input"
            >
              {(contasBancarias.length > 0 ? contasBancarias : contas).map((ct) => (
                <option key={ct.id} value={ct.id}>
                  {ct.nome} ({formatarMoedaBrl(ct.saldoAtualEstimado)})
                </option>
              ))}
            </select>
          </div>

          <div className="st-field">
            <label htmlFor="conciliacao-banco-select">Cooperativa / banco do extrato</label>
            <select
              id="conciliacao-banco-select"
              value={bancoAtivo}
              onChange={(e) => setBancoAtivo(e.target.value as BancoRuralHomologado)}
              className="st-input"
            >
              <option value="sicredi">{BANCOS_LABELS.sicredi}</option>
              <option value="banco_do_brasil">{BANCOS_LABELS.banco_do_brasil}</option>
              <option value="sicoob">{BANCOS_LABELS.sicoob}</option>
              <option value="outro">{BANCOS_LABELS.outro}</option>
            </select>
          </div>
        </div>

        {!modoSomenteLeituraContador ? (
          <div className="grid-2-responsive" style={{ marginBottom: '1rem' }}>
            <button
              type="button"
              disabled={processandoExtrato || modoSemSinalAtivo || !contaEfetivaId}
              onClick={async () => {
                setProcessandoExtrato(true);
                try {
                  await onCarregarExemploOfx(bancoAtivo);
                } finally {
                  setProcessandoExtrato(false);
                }
              }}
              className="st-btn st-btn-outline-dark"
            >
              <Zap size={18} aria-hidden="true" />
              <span>
                {processandoExtrato ? 'Lendo extrato...' : 'Carregar extrato exemplo'}
              </span>
            </button>

            <div>
              <label
                htmlFor="input-arquivo-extrato-ofx"
                className="st-btn st-btn-ghost st-btn-block"
                style={{ cursor: 'pointer', margin: 0 }}
              >
                <Upload size={18} aria-hidden="true" />
                <span>Enviar .OFX ou .CSV do banco</span>
              </label>
              <input
                id="input-arquivo-extrato-ofx"
                type="file"
                accept=".ofx,.csv,text/csv,application/x-ofx"
                disabled={processandoExtrato || modoSemSinalAtivo || !contaEfetivaId}
                onChange={handleUploadArquivo}
                className="st-sr-only"
              />
            </div>
          </div>
        ) : null}

        {itensPendentes.length > 0 ? (
          <div>
            <div className="ledger-list" role="list" aria-label="Linhas do extrato para conciliar">
              {itensPendentes.map((item) => {
                const marcado = Boolean(selecionadosFitId[item.fitId]);
                const chkId = `chk-extrato-${item.id}`;
                const isCredito = item.tipoTransacao === 'credito';
                return (
                  <div key={item.id} className="ledger-row" role="listitem">
                    <div className="st-ledger-topo">
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                        {!modoSomenteLeituraContador ? (
                          <input
                            id={chkId}
                            type="checkbox"
                            checked={marcado}
                            onChange={(e) =>
                              setSelecionadosFitId((prev) => ({
                                ...prev,
                                [item.fitId]: e.target.checked,
                              }))
                            }
                            aria-label={`Selecionar item bancário ${item.memo}`}
                            style={{
                              width: '22px',
                              height: '22px',
                              marginTop: '0.15rem',
                              accentColor: '#1B5E20',
                              flexShrink: 0,
                            }}
                          />
                        ) : null}
                        <div>
                          <label
                            htmlFor={!modoSomenteLeituraContador ? chkId : undefined}
                            style={{
                              fontWeight: 700,
                              cursor: !modoSomenteLeituraContador ? 'pointer' : 'default',
                            }}
                          >
                            {item.memo}
                          </label>
                          <span style={{ display: 'block', fontSize: '0.84rem', color: 'var(--st-ink-muted)' }}>
                            {formatarDataCurtaBr(item.dataTransacao)} •{' '}
                            {item.sugestaoMatch.parcelaCorrespondenteId
                              ? `Pareado com: "${item.sugestaoMatch.descricaoParcela}"`
                              : item.sugestaoMatch.motivoMatch}
                          </span>
                          <span
                            className={`semaforo-badge ${
                              item.sugestaoMatch.confianca === 'exata' ||
                              item.sugestaoMatch.confianca === 'alta'
                                ? 'semaforo-sincronizado'
                                : 'semaforo-atencao'
                            }`}
                            style={{ marginTop: '0.35rem' }}
                          >
                            {item.sugestaoMatch.confianca === 'exata'
                              ? 'Boleto/TED reconhecido exato'
                              : item.sugestaoMatch.confianca === 'alta'
                                ? 'Parcela reconhecida (±5 dias)'
                                : item.sugestaoMatch.confianca === 'sugestao_avulsa'
                                  ? 'Lançar tarifa / PIX em 1 toque'
                                  : 'Sem boleto igual: lançar avulso'}
                          </span>
                        </div>
                      </div>

                      <strong className={`tabular st-ledger-valor ${isCredito ? 'st-entrada' : 'st-saida'}`}>
                        {isCredito ? '+' : '-'}
                        {formatarMoedaBrl(item.valor)}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>

            {!modoSomenteLeituraContador ? (
              <button
                type="button"
                disabled={confirmandoLote || modoSemSinalAtivo || itensMarcados.length === 0}
                onClick={handleConfirmarSelecionados}
                className="st-btn st-btn-primary st-btn-lg st-btn-block"
                style={{ marginTop: '1rem' }}
              >
                <CheckCircle2 size={20} aria-hidden="true" />
                <span>
                  {confirmandoLote
                    ? 'Confirmando baixas no caixa...'
                    : `Confirmar ${itensMarcados.length} baixa(s) reconhecida(s) em 1 toque`}
                </span>
              </button>
            ) : null}
          </div>
        ) : (
          <p className="st-vazio">
            Conta bancária em dia. Carregue o extrato exemplo ou envie o arquivo `.ofx` / `.csv` do
            seu banco para testar o pareamento automático.
          </p>
        )}
      </section>

      {/* COLUNA DIREITA (5 COLUNAS): CONTRATOS FUTUROS, TRAVA DE @ & BARTER */}
      <section className="st-panel st-c5" aria-labelledby="barter-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="barter-titulo">Safra futura, trava de @ &amp; Barter</h2>
            <span className="st-hint">Produção comprometida × saldo livre</span>
          </div>
          {!modoSomenteLeituraContador ? (
            <button
              type="button"
              onClick={() => setAbrirFormBarter((v) => !v)}
              className="st-btn st-btn-ghost st-btn-sm"
            >
              <PlusCircle size={17} aria-hidden="true" />
              <span>{abrirFormBarter ? 'Fechar' : 'Novo contrato'}</span>
            </button>
          ) : (
            <Scale size={19} color="#1B5E20" aria-hidden="true" />
          )}
        </header>

        <div className="grid-2" style={{ marginBottom: '1rem' }}>
          <div className="st-conta">
            <span className="st-kpi-rotulo">Contratos ativos</span>
            <strong className="tabular st-conta-valor">
              {painelBarter?.posicao.contratosAtivosCount ?? 0}
            </strong>
          </div>
          <div className="st-conta">
            <span className="st-kpi-rotulo">Receita travada</span>
            <strong className="tabular st-conta-valor st-entrada" style={{ fontSize: '1.32rem' }}>
              {formatarMoedaBrl(painelBarter?.posicao.valorTotalComprometidoGeral ?? 0)}
            </strong>
          </div>
        </div>

        {painelBarter && painelBarter.posicao.posicaoPorProduto.length > 0 ? (
          <div className="st-pilha" style={{ marginBottom: '1rem' }}>
            {painelBarter.posicao.posicaoPorProduto.map((pos) => {
              const pct = Math.min(100, Math.max(0, pos.percentualComprometido ?? 50));
              return (
                <div key={`${pos.produtoAgro}-${pos.unidadeFisica}`} className="st-conta">
                  <div className="st-ledger-topo">
                    <strong>{pos.produtoAgro}</strong>
                    <strong className="tabular st-entrada">
                      {formatarMoedaBrl(pos.valorTotalFixadoEstimado)}
                    </strong>
                  </div>
                  <div className="st-barra st-barra-ocre" role="presentation">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                  <span className="tabular" style={{ fontSize: '0.83rem', color: 'var(--st-ink-soft)' }}>
                    Travado: <strong>{pos.quantidadeTotalComprometida} {pos.unidadeFisica}</strong>
                    {pos.saldoLivreDisponivel !== undefined
                      ? ` • Livre: ${pos.saldoLivreDisponivel} ${pos.unidadeFisica} (${pct}% comprometido)`
                      : ''}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}

        {abrirFormBarter && !modoSomenteLeituraContador ? (
          <form
            onSubmit={handleSubmitNovoContrato}
            className="au-form"
            style={{
              padding: '1rem 0',
              borderTop: '1px solid var(--st-border)',
              borderBottom: '1px solid var(--st-border)',
              marginBottom: '1rem',
            }}
          >
            <div className="st-field">
              <label htmlFor="barter-tipo">Modalidade do contrato</label>
              <select
                id="barter-tipo"
                value={tipoContrato}
                onChange={(e) => {
                  const novo = e.target.value as TipoContratoBarter;
                  setTipoContrato(novo);
                  if (novo === 'trava_arroba_boi') {
                    setProdutoAgro('Boi Gordo');
                    setUnidadeFisica('@');
                  } else if (novo === 'barter_insumo_soja' || novo === 'venda_futura_graos') {
                    setProdutoAgro('Soja Comercial');
                    setUnidadeFisica('sc');
                  } else if (novo === 'barter_insumo_milho') {
                    setProdutoAgro('Milho Safrinha');
                    setUnidadeFisica('sc');
                  }
                }}
                className="st-input"
              >
                {Object.entries(TIPOS_CONTRATO_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid-2">
              <div className="st-field">
                <label htmlFor="barter-numero">Nº do contrato</label>
                <input
                  id="barter-numero"
                  type="text"
                  required
                  value={numeroContrato}
                  onChange={(e) => setNumeroContrato(e.target.value)}
                  className="st-input"
                />
              </div>
              <div className="st-field">
                <label htmlFor="barter-vencimento">Limite de entrega</label>
                <input
                  id="barter-vencimento"
                  type="date"
                  required
                  value={dataVencimentoEntrega}
                  onChange={(e) => setDataVencimentoEntrega(e.target.value)}
                  className="st-input tabular"
                />
              </div>
            </div>

            <div className="st-field">
              <label htmlFor="barter-parceiro">Comprador / cooperativa / trading</label>
              <input
                id="barter-parceiro"
                type="text"
                required
                value={parceiroNome}
                onChange={(e) => setParceiroNome(e.target.value)}
                className="st-input"
              />
            </div>

            <div className="grid-3-responsive">
              <div className="st-field">
                <label htmlFor="barter-produto">Produto</label>
                <input
                  id="barter-produto"
                  type="text"
                  required
                  value={produtoAgro}
                  onChange={(e) => setProdutoAgro(e.target.value)}
                  className="st-input"
                />
              </div>
              <div className="st-field">
                <label htmlFor="barter-qtd">Volume ({unidadeFisica})</label>
                <input
                  id="barter-qtd"
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={quantidadeComprometida}
                  onChange={(e) => setQuantidadeComprometida(e.target.value)}
                  className="st-input tabular"
                />
              </div>
              <div className="st-field">
                <label htmlFor="barter-preco">R$ / {unidadeFisica}</label>
                <input
                  id="barter-preco"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={precoFixadoUnitario}
                  onChange={(e) => setPrecoFixadoUnitario(e.target.value)}
                  className="st-input tabular"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={salvandoContrato || modoSemSinalAtivo}
              className="st-btn st-btn-primary st-btn-block"
            >
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{salvandoContrato ? 'Gravando contrato...' : 'Salvar contrato / trava'}</span>
            </button>
          </form>
        ) : null}

        {painelBarter && painelBarter.contratos.length > 0 ? (
          <div className="ledger-list" role="list" aria-label="Contratos cadastrados">
            {painelBarter.contratos.map((ctr) => (
              <div key={ctr.id} className="ledger-row" role="listitem">
                <div className="st-ledger-topo">
                  <div>
                    <strong>{ctr.parceiroNome}</strong>
                    <span className="tabular">
                      {TIPOS_CONTRATO_LABELS[ctr.tipo]} ({ctr.numeroContrato}) •{' '}
                      <strong>
                        {ctr.quantidadeComprometida} {ctr.unidadeFisica}
                      </strong>{' '}
                      até {formatarDataCurtaBr(ctr.dataVencimentoEntrega)}
                    </span>
                  </div>
                  {ctr.valorTotalEstimado ? (
                    <strong className="tabular">{formatarMoedaBrl(ctr.valorTotalEstimado)}</strong>
                  ) : null}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span
                    className={`semaforo-badge ${
                      ctr.status === 'ativo'
                        ? 'semaforo-atencao'
                        : ctr.status === 'liquidado'
                          ? 'semaforo-sincronizado'
                          : 'semaforo-divergente'
                    }`}
                  >
                    {ctr.status === 'ativo'
                      ? 'Entrega pendente'
                      : ctr.status === 'liquidado'
                        ? 'Entregue / liquidado'
                        : 'Cancelado'}
                  </span>

                  {!modoSomenteLeituraContador && ctr.status === 'ativo' ? (
                    <button
                      type="button"
                      disabled={modoSemSinalAtivo}
                      onClick={() => onAtualizarStatusContrato(ctr.id, 'liquidado')}
                      className="st-btn st-btn-ghost st-btn-sm"
                    >
                      Marcar entregue
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="st-vazio">Nenhum contrato futuro ou Barter registrado ainda.</p>
        )}
      </section>
    </div>
  );
}

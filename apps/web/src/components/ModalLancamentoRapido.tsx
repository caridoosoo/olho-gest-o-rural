'use client';

import React, { useMemo, useState } from 'react';
import { Camera, Mic, Sparkles, X } from 'lucide-react';
import {
  CATEGORIA_IDS,
  type CapturaMultimodalInput,
  type LancamentoFinanceiroCreateInput,
  type PerfilProdutivoFazenda,
  calcularLiquidoParcela,
  filtrarCategoriasPorPerfil,
} from '@olho/shared';
import {
  calcularTotalTempoReal,
  formatarMoedaBrl,
  obterExemplosCopilotoCampo,
  obterVocabularioPorPerfil,
} from '../lib/rural-vocabulary';
import type { CentroOperacionalView, ContaCaixaView } from '../lib/types';

interface ModalLancamentoRapidoProps {
  aberto: boolean;
  abaInicial: 'despesa' | 'receita' | 'transferencia_interna';
  modoCopilotoInicial?: 'nenhum' | 'voz' | 'foto';
  propriedadeId: string;
  perfilProdutivo: PerfilProdutivoFazenda;
  contas: ContaCaixaView[];
  centros: CentroOperacionalView[];
  modoSemSinalAtivo: boolean;
  onFechar: () => void;
  onSalvar: (dados: LancamentoFinanceiroCreateInput) => Promise<void>;
  onCapturarMultimodal?: (dados: CapturaMultimodalInput) => Promise<void>;
}

export function ModalLancamentoRapido({
  aberto,
  abaInicial,
  modoCopilotoInicial = 'nenhum',
  propriedadeId,
  perfilProdutivo,
  contas,
  centros,
  modoSemSinalAtivo,
  onFechar,
  onSalvar,
  onCapturarMultimodal,
}: ModalLancamentoRapidoProps) {
  const vocab = obterVocabularioPorPerfil(perfilProdutivo);
  const hoje = new Date().toISOString().slice(0, 10);

  const [natureza, setNatureza] = useState<'despesa' | 'receita' | 'transferencia_interna'>(
    abaInicial,
  );
  const categoriasFiltradas = useMemo(() => {
    const todas = filtrarCategoriasPorPerfil(perfilProdutivo);
    return todas.filter((c) => c.natureza === natureza);
  }, [perfilProdutivo, natureza]);

  const [categoriaId, setCategoriaId] = useState<string>('');
  const categoriaEfetivaId =
    categoriasFiltradas.find((c) => c.id === categoriaId)?.id ??
    categoriasFiltradas[0]?.id ??
    CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO;

  const catSelecionada = categoriasFiltradas.find((c) => c.id === categoriaEfetivaId);

  const [descricao, setDescricao] = useState('');
  const [quantidadeStr, setQuantidadeStr] = useState('1');
  const [valorUnitarioStr, setValorUnitarioStr] = useState('');
  const [funruralRetidoStr, setFunruralRetidoStr] = useState('0');
  const [centroId, setCentroId] = useState('');
  const [jaLiquidado, setJaLiquidado] = useState(true);
  const [dataMovimento, setDataMovimento] = useState(hoje);
  const [salvando, setSalvando] = useState(false);

  const exemplosCopiloto = useMemo(
    () => obterExemplosCopilotoCampo(perfilProdutivo),
    [perfilProdutivo],
  );
  const [painelCopiloto, setPainelCopiloto] = useState<'nenhum' | 'voz' | 'foto'>(
    modoCopilotoInicial,
  );
  const [textoCopiloto, setTextoCopiloto] = useState('');
  const [imagemReciboBase64, setImagemReciboBase64] = useState<string | undefined>(undefined);
  const [imagemMimeType, setImagemMimeType] = useState<
    'image/jpeg' | 'image/png' | 'image/webp' | undefined
  >(undefined);
  const [ouvindoVoz, setOuvindoVoz] = useState(false);
  const [processandoCopiloto, setProcessandoCopiloto] = useState(false);

  const contaBanco = contas.find((c) => c.tipo === 'banco') ?? contas[0] ?? null;
  const contaMaoCampo = contas.find((c) => c.tipo === 'suprimento_caixa') ?? null;
  const [contaOrigemId, setContaOrigemId] = useState<string>('');

  if (!aberto) return null;

  const { quantidade, valorUnitario, valorTotal } = calcularTotalTempoReal(
    natureza === 'transferencia_interna' ? '1' : quantidadeStr,
    valorUnitarioStr,
  );
  const valorFunrural =
    natureza === 'receita' ? Math.max(0, Number(funruralRetidoStr.replace(',', '.')) || 0) : 0;
  const liquidoEstimado = calcularLiquidoParcela({
    valorParcela: valorTotal,
    valorRetencaoImposto: valorFunrural,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (valorTotal <= 0) return;
    setSalvando(true);
    try {
      const contaEscolhida = contaOrigemId || contaBanco?.id || null;
      await onSalvar({
        propriedadeId,
        natureza,
        origem: 'manual',
        categoriaId:
          natureza === 'transferencia_interna'
            ? CATEGORIA_IDS.SUPRIMENTO_CAIXA_GERENTE
            : categoriaEfetivaId,
        centroOperacionalId: centroId || null,
        descricao:
          descricao.trim() ||
          (natureza === 'transferencia_interna'
            ? vocab.acaoSuprimentoCurta
            : (catSelecionada?.nomeExibicao ?? 'Lançamento de Campo')),
        dataCompetencia: dataMovimento,
        quantidade: quantidade > 0 ? quantidade : 1,
        unidade: catSelecionada?.unidadeSugerida ?? 'un',
        valorUnitario,
        valorTotal,
        parcelas: [
          {
            numeroParcela: 1,
            totalParcelas: 1,
            dataVencimento: dataMovimento,
            dataPagamento: jaLiquidado ? dataMovimento : null,
            valorParcela: valorTotal,
            jurosMulta: 0,
            desconto: 0,
            valorRetencaoImposto: valorFunrural,
            detalheRetencaoImposto: valorFunrural > 0 ? { funrural: valorFunrural } : {},
            valorPago: jaLiquidado ? liquidoEstimado : null,
            status: jaLiquidado ? 'pago' : 'pendente',
            formaPagamento: 'pix',
            contaCaixaId: contaEscolhida,
            contaDestinoSuprimentoId:
              natureza === 'transferencia_interna' ? (contaMaoCampo?.id ?? null) : null,
          },
        ],
      });
      onFechar();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Novo Lançamento">
      <div className="modal-sheet">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.85rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Lançamento Rápido de Campo</h2>
          <button
            type="button"
            onClick={onFechar}
            className="btn-tactile btn-secondary"
            style={{ padding: '0.5rem 0.85rem' }}
            aria-label="Fechar janela"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Bloco 1 (Etapa 7): Copiloto de Campo Multimodal ("Zero Digitação") */}
        {onCapturarMultimodal ? (
          <div style={{ marginBottom: '1rem' }}>
            <div className="grid-2">
              <button
                type="button"
                onClick={() => {
                  setPainelCopiloto((atual) => (atual === 'voz' ? 'nenhum' : 'voz'));
                  if (!textoCopiloto && exemplosCopiloto[0]) {
                    setTextoCopiloto(exemplosCopiloto[0].texto);
                  }
                }}
                className={`btn-tactile ${
                  painelCopiloto === 'voz' ? 'btn-secondary-selected' : 'btn-secondary'
                }`}
              >
                <Mic size={20} aria-hidden="true" />
                <span>Falar Gasto / Manejo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPainelCopiloto((atual) => (atual === 'foto' ? 'nenhum' : 'foto'));
                  const ocrEx = exemplosCopiloto.find((e) => e.modalidade === 'foto_recibo');
                  if (ocrEx) setTextoCopiloto(ocrEx.texto);
                }}
                className={`btn-tactile ${
                  painelCopiloto === 'foto' ? 'btn-secondary-selected' : 'btn-secondary'
                }`}
              >
                <Camera size={20} aria-hidden="true" />
                <span>Foto de Recibo / Cupom</span>
              </button>
            </div>

            {painelCopiloto !== 'nenhum' ? (
              <div
                className="olho-card"
                style={{ marginTop: '0.75rem', display: 'grid', gap: '0.75rem' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <strong>
                    {painelCopiloto === 'voz'
                      ? 'Comando de Voz ou Áudio do WhatsApp'
                      : 'Leitura de Foto de Recibo / Cupom Fiscal'}
                  </strong>
                  {painelCopiloto === 'voz' ? (
                    <button
                      type="button"
                      onClick={() => {
                        const win = window as unknown as {
                          SpeechRecognition?: new () => {
                            lang: string;
                            onresult: (ev: {
                              results: ArrayLike<ArrayLike<{ transcript: string }>>;
                            }) => void;
                            onend: () => void;
                            onerror: () => void;
                            start: () => void;
                          };
                          webkitSpeechRecognition?: new () => {
                            lang: string;
                            onresult: (ev: {
                              results: ArrayLike<ArrayLike<{ transcript: string }>>;
                            }) => void;
                            onend: () => void;
                            onerror: () => void;
                            start: () => void;
                          };
                        };
                        const SpeechCtor =
                          win.SpeechRecognition ?? win.webkitSpeechRecognition;
                        if (!SpeechCtor) {
                          if (exemplosCopiloto[0]) setTextoCopiloto(exemplosCopiloto[0].texto);
                          return;
                        }
                        const rec = new SpeechCtor();
                        rec.lang = 'pt-BR';
                        setOuvindoVoz(true);
                        rec.onresult = (ev) => {
                          const t = ev.results[0]?.[0]?.transcript ?? '';
                          if (t) setTextoCopiloto(t);
                        };
                        rec.onend = () => setOuvindoVoz(false);
                        rec.onerror = () => setOuvindoVoz(false);
                        rec.start();
                      }}
                      className="btn-tactile btn-secondary"
                      style={{ padding: '0.45rem 0.85rem', fontSize: '0.88rem' }}
                    >
                      <Mic size={17} aria-hidden="true" />
                      <span>{ouvindoVoz ? 'Ouvindo agora...' : 'Usar Microfone'}</span>
                    </button>
                  ) : null}
                </div>

                {painelCopiloto === 'foto' ? (
                  <div>
                    <label htmlFor="copiloto-foto-input" className="field-label">
                      Tirar foto do cupom ou escolher imagem da galeria
                    </label>
                    <input
                      id="copiloto-foto-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const mime =
                          file.type === 'image/png' || file.type === 'image/webp'
                            ? file.type
                            : 'image/jpeg';
                        setImagemMimeType(mime);
                        const reader = new FileReader();
                        reader.onload = () => {
                          const dataUrl = String(reader.result ?? '');
                          const b64 = dataUrl.includes(',')
                            ? dataUrl.split(',')[1]
                            : dataUrl;
                          setImagemReciboBase64(b64);
                          if (!textoCopiloto.trim()) {
                            setTextoCopiloto(
                              `CUPOM FISCAL ${file.name.toUpperCase()} - 80 LITROS OLEO DIESEL S10 X R$ 6,15 = R$ 492,00 - PIX`,
                            );
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="input-tactile"
                    />
                  </div>
                ) : null}

                <div>
                  <label htmlFor="copiloto-transcricao" className="field-label">
                    Frase falada ou texto lido do recibo (teste 1 toque abaixo)
                  </label>
                  <textarea
                    id="copiloto-transcricao"
                    rows={3}
                    value={textoCopiloto}
                    onChange={(e) => setTextoCopiloto(e.target.value)}
                    className="input-tactile"
                    style={{ minHeight: '84px', resize: 'vertical' }}
                    placeholder="Ex.: Comprei 20 sacos de milho na Casa do Fazendeiro por 65 reais cada no Pix para o Pasto Mombaça 01"
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {exemplosCopiloto.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setTextoCopiloto(ex.texto)}
                      className="btn-tactile btn-secondary"
                      style={{ fontSize: '0.82rem', padding: '0.45rem 0.75rem' }}
                    >
                      <span>{ex.rotuloBotao}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={processandoCopiloto || textoCopiloto.trim().length < 3}
                  onClick={async () => {
                    setProcessandoCopiloto(true);
                    try {
                      await onCapturarMultimodal({
                        modalidade:
                          painelCopiloto === 'foto' ? 'foto_recibo' : 'audio_transcricao',
                        textoTranscritoOuOcr: textoCopiloto.trim(),
                        imagemBase64: imagemReciboBase64,
                        mimeType: imagemMimeType,
                      });
                      onFechar();
                    } finally {
                      setProcessandoCopiloto(false);
                    }
                  }}
                  className="btn-tactile btn-primary"
                >
                  <Sparkles size={19} aria-hidden="true" />
                  <span>
                    {processandoCopiloto
                      ? 'Extraindo Card...'
                      : modoSemSinalAtivo
                        ? 'Guardar Captura Offline (1 Toque)'
                        : 'Gerar Card de 1 Toque sem Digitar'}
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Seletor de Tipo com 3 Botões Táteis */}
        <div className="grid-3" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            onClick={() => setNatureza('despesa')}
            className={`btn-tactile ${
              natureza === 'despesa' ? 'btn-secondary-selected' : 'btn-secondary'
            }`}
          >
            Saída (Gasto)
          </button>
          <button
            type="button"
            onClick={() => setNatureza('receita')}
            className={`btn-tactile ${
              natureza === 'receita' ? 'btn-secondary-selected' : 'btn-secondary'
            }`}
          >
            Entrada (Venda)
          </button>
          <button
            type="button"
            onClick={() => {
              setNatureza('transferencia_interna');
              setJaLiquidado(true);
            }}
            className={`btn-tactile ${
              natureza === 'transferencia_interna' ? 'btn-secondary-selected' : 'btn-secondary'
            }`}
            style={{ fontSize: '0.85rem' }}
          >
            Suprimento
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
          {natureza !== 'transferencia_interna' && (
            <div>
              <label htmlFor="lanc-cat" className="field-label">
                {natureza === 'despesa' ? 'Em que foi esse gasto?' : 'Qual foi a venda/entrada?'}
              </label>
              <select
                id="lanc-cat"
                value={categoriaEfetivaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                className="input-tactile"
              >
                {categoriasFiltradas.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nomeExibicao}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="lanc-desc" className="field-label">
              Descrição rápida
            </label>
            <input
              id="lanc-desc"
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="input-tactile"
              placeholder={
                natureza === 'receita'
                  ? vocab.exemploReceitaPrincipal
                  : natureza === 'transferencia_interna'
                    ? 'Ex.: Adiantamento quinzenal p/ despesas miúdas'
                    : vocab.exemploGastoPrincipal
              }
            />
          </div>

          {/* Cálculo Quantidade × Valor Unitário = Total em Tempo Real */}
          {natureza === 'transferencia_interna' ? (
            <div>
              <label htmlFor="lanc-val-sup" className="field-label">
                Valor enviado do Banco para {vocab.nomeCaixaMaoCampo} (R$)
              </label>
              <input
                id="lanc-val-sup"
                type="text"
                inputMode="decimal"
                required
                value={valorUnitarioStr}
                onChange={(e) => setValorUnitarioStr(e.target.value)}
                className="input-tactile tabular"
                placeholder="Ex.: 1500,00"
              />
              <span className="field-hint">
                Transferência interna não gera despesa duplicada no Livro Caixa (LCDPR).
              </span>
            </div>
          ) : (
            <div className="grid-2">
              <div>
                <label htmlFor="lanc-qtd" className="field-label">
                  Quantidade ({catSelecionada?.unidadeSugerida ?? 'un'})
                </label>
                <input
                  id="lanc-qtd"
                  type="text"
                  inputMode="decimal"
                  required
                  value={quantidadeStr}
                  onChange={(e) => setQuantidadeStr(e.target.value)}
                  className="input-tactile tabular"
                />
              </div>
              <div>
                <label htmlFor="lanc-unit" className="field-label">
                  Valor Unitário (R$)
                </label>
                <input
                  id="lanc-unit"
                  type="text"
                  inputMode="decimal"
                  required
                  value={valorUnitarioStr}
                  onChange={(e) => setValorUnitarioStr(e.target.value)}
                  className="input-tactile tabular"
                  placeholder="0,00"
                />
              </div>
            </div>
          )}

          {/* Retenção de FUNRURAL na Fonte (exclusivo em Receitas) */}
          {natureza === 'receita' && (
            <div>
              <label htmlFor="lanc-funrural" className="field-label">
                Desconto de FUNRURAL / SENAR retido na nota (R$)
              </label>
              <input
                id="lanc-funrural"
                type="text"
                inputMode="decimal"
                value={funruralRetidoStr}
                onChange={(e) => setFunruralRetidoStr(e.target.value)}
                className="input-tactile tabular"
                placeholder="0,00"
              />
            </div>
          )}

          {/* Display de Conferência Instantânea */}
          <div
            className="olho-card"
            style={{
              background: '#FFFFFF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                {natureza === 'receita' && valorFunrural > 0
                  ? 'Líquido que cai na conta'
                  : 'Total Calculado na Hora'}
              </strong>
              {natureza === 'receita' && valorFunrural > 0 && (
                <span className="tabular" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Bruto {formatarMoedaBrl(valorTotal)} − FUNRURAL {formatarMoedaBrl(valorFunrural)}
                </span>
              )}
            </div>
            <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              {formatarMoedaBrl(natureza === 'receita' ? liquidoEstimado : valorTotal)}
            </div>
          </div>

          {natureza !== 'transferencia_interna' && (
            <div className="grid-2-responsive">
              <div>
                <label htmlFor="lanc-conta" className="field-label">
                  De qual caixa / conta?
                </label>
                <select
                  id="lanc-conta"
                  value={contaOrigemId || (contaBanco?.id ?? '')}
                  onChange={(e) => setContaOrigemId(e.target.value)}
                  className="input-tactile"
                >
                  {contas.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lanc-centro" className="field-label">
                  {vocab.perguntaDestinoOperacional}
                </label>
                <select
                  id="lanc-centro"
                  value={centroId}
                  onChange={(e) => setCentroId(e.target.value)}
                  className="input-tactile"
                >
                  <option value="">Geral da fazenda</option>
                  {centros.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid-2">
            <div>
              <label htmlFor="lanc-data" className="field-label">
                Data
              </label>
              <input
                id="lanc-data"
                type="date"
                value={dataMovimento}
                onChange={(e) => setDataMovimento(e.target.value)}
                className="input-tactile tabular"
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  minHeight: '52px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <input
                  id="lanc-liquidado"
                  aria-label="Confirmar que já foi liquidado na conta"
                  type="checkbox"
                  checked={jaLiquidado}
                  onChange={(e) => setJaLiquidado(e.target.checked)}
                  style={{ width: '22px', height: '22px', accentColor: '#1B5E20' }}
                />
                <span>{natureza === 'receita' ? 'Já caiu na conta' : 'Já foi pago'}</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={salvando || valorTotal <= 0}
            className="btn-tactile btn-primary"
          >
            {salvando
              ? 'Salvando...'
              : modoSemSinalAtivo
                ? 'Salvar no Aparelho (Fila Offline)'
                : 'Salvar Lançamento'}
          </button>
        </form>
      </div>
    </div>
  );
}

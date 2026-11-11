'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  Send,
  ShieldAlert,
  Truck,
  Wheat,
} from 'lucide-react';
import type {
  CategoriaEraRebanho,
  EmitirNfpeRapidaInput,
  MovimentacaoRebanhoCreateInput,
  TipoReceitaProntaNfpe,
} from '@olho/shared';
import {
  calcularPreviaNfpeTempoReal,
  descreverSemaforoRebanho,
  formatarChaveAcesso44,
  formatarDataCurtaBr,
  formatarMoedaBrl,
} from '../lib/rural-vocabulary';
import { percentualDaBarra } from '../lib/studio-content';
import type {
  CentroOperacionalView,
  ContaCaixaView,
  EmitirNfpeResultView,
  EspelhoRebanhoView,
} from '../lib/types';

interface PainelRebanhoENfpeProps {
  ufFazenda: string;
  espelhoRebanho: EspelhoRebanhoView | null;
  centros: CentroOperacionalView[];
  contaBancoPadrao: ContaCaixaView | null;
  modoSemSinalAtivo: boolean;
  modoSomenteLeituraContador: boolean;
  onEmitirNfpeRapida: (input: EmitirNfpeRapidaInput) => Promise<EmitirNfpeResultView>;
  onMovimentarRebanho: (
    input: Omit<MovimentacaoRebanhoCreateInput, 'propriedadeId'>,
  ) => Promise<void>;
  onSincronizarAdapec: (protocolo?: string) => Promise<void>;
}

const PRESETS_RECEITAS_PRONTAS: Record<
  TipoReceitaProntaNfpe,
  {
    titulo: string;
    subtitulo: string;
    destinatarioPadrao: string;
    documentoPadrao: string;
    qtdPadrao: string;
    valorUnitPadrao: string;
    unidadeLabel: string;
  }
> = {
  venda_gado: {
    titulo: 'Venda de Gado',
    subtitulo: 'Baixa cabeças + FUNRURAL',
    destinatarioPadrao: 'Frigorífico Boi Forte S/A',
    documentoPadrao: '12345678000195',
    qtdPadrao: '10',
    valorUnitPadrao: '4000',
    unidadeLabel: 'Cabeças',
  },
  venda_graos: {
    titulo: 'Venda de Grãos',
    subtitulo: 'Soja/Milho p/ cooperativa',
    destinatarioPadrao: 'Cooperativa Grãos do Norte',
    documentoPadrao: '33444555000188',
    qtdPadrao: '500',
    valorUnitPadrao: '130',
    unidadeLabel: 'Sacas (60kg)',
  },
  remessa_conserto: {
    titulo: 'Remessa Conserto',
    subtitulo: 'Trator p/ oficina (isento)',
    destinatarioPadrao: 'Oficina Agrícola Diesel Pesado',
    documentoPadrao: '44555666000177',
    qtdPadrao: '1',
    valorUnitPadrao: '85000',
    unidadeLabel: 'Unidade',
  },
};

export function PainelRebanhoENfpe({
  ufFazenda,
  espelhoRebanho,
  centros,
  contaBancoPadrao,
  modoSemSinalAtivo,
  modoSomenteLeituraContador,
  onEmitirNfpeRapida,
  onMovimentarRebanho,
  onSincronizarAdapec,
}: PainelRebanhoENfpeProps) {
  const [tipoOperacao, setTipoOperacao] = useState<TipoReceitaProntaNfpe>('venda_gado');
  const [destinatarioNome, setDestinatarioNome] = useState(
    PRESETS_RECEITAS_PRONTAS.venda_gado.destinatarioPadrao,
  );
  const [destinatarioDoc, setDestinatarioDoc] = useState(
    PRESETS_RECEITAS_PRONTAS.venda_gado.documentoPadrao,
  );
  const [destinatarioUf, setDestinatarioUf] = useState(ufFazenda);
  const [quantidadeStr, setQuantidadeStr] = useState(PRESETS_RECEITAS_PRONTAS.venda_gado.qtdPadrao);
  const [valorUnitarioStr, setValorUnitarioStr] = useState(
    PRESETS_RECEITAS_PRONTAS.venda_gado.valorUnitPadrao,
  );
  const [categoriaEraVenda, setCategoriaEraVenda] = useState<CategoriaEraRebanho>('boi_gordo');
  const [descontarFunrural, setDescontarFunrural] = useState(true);
  const [jaRecebidoBanco, setJaRecebidoBanco] = useState(true);
  const [emitindoNfpe, setEmitindoNfpe] = useState(false);
  const [ultimaNfpeEmitida, setUltimaNfpeEmitida] = useState<EmitirNfpeResultView | null>(null);
  const [chaveCopiada, setChaveCopiada] = useState(false);

  const [qtdManejoRapido, setQtdManejoRapido] = useState('1');
  const [eraManejoRapido, setEraManejoRapido] = useState<CategoriaEraRebanho>('bezerro');
  const [processandoRebanho, setProcessandoRebanho] = useState(false);

  function selecionarPreset(novoTipo: TipoReceitaProntaNfpe) {
    const preset = PRESETS_RECEITAS_PRONTAS[novoTipo];
    setTipoOperacao(novoTipo);
    setDestinatarioNome(preset.destinatarioPadrao);
    setDestinatarioDoc(preset.documentoPadrao);
    setQuantidadeStr(preset.qtdPadrao);
    setValorUnitarioStr(preset.valorUnitPadrao);
    setUltimaNfpeEmitida(null);
  }

  const previaNfpe = calcularPreviaNfpeTempoReal({
    tipoOperacao,
    quantidadeStr,
    valorUnitarioStr,
    aliquotaFunruralPct: 1.5,
    descontarFunruralNaNota: descontarFunrural,
  });

  async function handleEmitirNfpe(e: React.FormEvent) {
    e.preventDefault();
    if (previaNfpe.valorBruto <= 0) return;
    setEmitindoNfpe(true);
    try {
      const centroPadrao = centros[0]?.id ?? null;
      const emitida = await onEmitirNfpeRapida({
        tipoOperacao,
        destinatarioNome: destinatarioNome.trim(),
        destinatarioDocumento: destinatarioDoc.replace(/\D/g, ''),
        destinatarioUf,
        quantidade: previaNfpe.quantidade,
        valorUnitario: previaNfpe.valorUnitario,
        aliquotaFunruralPct: 1.5,
        descontarFunruralNaNota: descontarFunrural,
        categoriaEraRebanho: categoriaEraVenda,
        centroOperacionalId: centroPadrao,
        contaCaixaId: contaBancoPadrao?.id ?? null,
        jaRecebidoNoBanco: jaRecebidoBanco,
        dataEmissao: new Date().toISOString().slice(0, 10),
      });
      setUltimaNfpeEmitida(emitida);
    } finally {
      setEmitindoNfpe(false);
    }
  }

  async function dispararEventoRebanho1Toque(params: {
    tipoEvento: 'nascimento' | 'morte_perda';
    direcaoMovimento: 1 | -1;
  }) {
    const qtd = Math.max(1, Math.round(Number(qtdManejoRapido.replace(',', '.')) || 1));
    setProcessandoRebanho(true);
    try {
      await onMovimentarRebanho({
        tipoEvento: params.tipoEvento,
        categoriaEra: eraManejoRapido,
        direcaoMovimento: params.direcaoMovimento,
        quantidadeCabecas: qtd,
        afetaSaldoFisico: true,
        afetaSaldoAdapec: false,
        dataEvento: new Date().toISOString().slice(0, 10),
        observacoes:
          params.tipoEvento === 'nascimento'
            ? `Nascimento registrado em 1 toque (+${qtd})`
            : `Baixa por morte/perda no pasto (-${qtd})`,
      });
    } finally {
      setProcessandoRebanho(false);
    }
  }

  const semaforoGeral = espelhoRebanho?.semaforoGeral ?? 'sincronizado';
  const divergenciaTotal = espelhoRebanho?.divergenciaTotal ?? 0;
  const totalPasto = espelhoRebanho?.totalPastoReal ?? 0;
  const totalAdapec = espelhoRebanho?.totalFichaAdapec ?? 0;
  const maiorGeral = Math.max(totalPasto, totalAdapec, 1);

  return (
    <div className="st-grid">
      {/* COLUNA ESQUERDA (7 COLUNAS): ESPELHO FÍSICO vs. FISCAL ADAPEC */}
      <section className="st-panel st-c7" aria-labelledby="rebanho-espelho-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="rebanho-espelho-titulo">Espelho de Rebanho: Pasto Real × Ficha ADAPEC</h2>
            <span className="st-hint">
              {descreverSemaforoRebanho(semaforoGeral, divergenciaTotal)}
            </span>
          </div>

          <span className={`semaforo-badge semaforo-${semaforoGeral}`}>
            {semaforoGeral === 'sincronizado' ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : semaforoGeral === 'atencao' ? (
              <AlertTriangle size={16} aria-hidden="true" />
            ) : (
              <ShieldAlert size={16} aria-hidden="true" />
            )}
            <span>
              {semaforoGeral === 'sincronizado'
                ? 'Ficha ADAPEC em dia'
                : semaforoGeral === 'atencao'
                  ? 'Atenção na campanha'
                  : 'Divergência p/ GTA'}
            </span>
          </span>
        </header>

        <div className="st-contas" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <div className="st-conta">
            <span className="st-kpi-rotulo">Gado no Pasto Real (contagem física)</span>
            <strong className="tabular st-conta-valor">{totalPasto} cab.</strong>
            <div className="st-barra" role="presentation">
              <span style={{ width: `${percentualDaBarra(totalPasto, maiorGeral)}%` }} />
            </div>
          </div>

          <div className="st-conta">
            <span className="st-kpi-rotulo">Saldo na Ficha Fiscal ADAPEC / SEFAZ</span>
            <strong className="tabular st-conta-valor">
              {totalAdapec} cab.
              {divergenciaTotal !== 0 ? (
                <small
                  style={{
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: 'var(--st-danger)',
                    marginLeft: '0.45rem',
                  }}
                >
                  ({divergenciaTotal > 0 ? `+${divergenciaTotal}` : divergenciaTotal} fora da ficha)
                </small>
              ) : null}
            </strong>
            <div
              className={`st-barra ${divergenciaTotal === 0 ? '' : 'st-barra-ocre'}`}
              role="presentation"
            >
              <span style={{ width: `${percentualDaBarra(totalAdapec, maiorGeral)}%` }} />
            </div>
          </div>
        </div>

        {!modoSomenteLeituraContador ? (
          <div
            style={{
              marginTop: '1.15rem',
              paddingTop: '1.05rem',
              borderTop: '1px solid var(--st-border)',
              display: 'grid',
              gap: '0.8rem',
            }}
          >
            <div className="grid-2-responsive">
              <div className="st-field">
                <label htmlFor="era-manejo">Era do animal no curral</label>
                <select
                  id="era-manejo"
                  value={eraManejoRapido}
                  onChange={(e) => setEraManejoRapido(e.target.value as CategoriaEraRebanho)}
                  className="st-input"
                >
                  <option value="bezerro">Bezerro Macho (0–12m)</option>
                  <option value="bezerra">Bezerra Fêmea (0–12m)</option>
                  <option value="vaca">Vaca Matriz</option>
                  <option value="garrote">Garrote (13–24m)</option>
                  <option value="novilha">Novilha (13–24m)</option>
                  <option value="boi_magro">Boi Magro</option>
                  <option value="boi_gordo">Boi Gordo</option>
                  <option value="touro">Touro Reprodutor</option>
                </select>
              </div>
              <div className="st-field">
                <label htmlFor="qtd-manejo">Cabeças</label>
                <input
                  id="qtd-manejo"
                  type="text"
                  inputMode="numeric"
                  value={qtdManejoRapido}
                  onChange={(e) => setQtdManejoRapido(e.target.value.replace(/\D/g, ''))}
                  className="st-input tabular"
                />
              </div>
            </div>

            <div className="grid-3-responsive">
              <button
                type="button"
                disabled={processandoRebanho}
                onClick={() =>
                  dispararEventoRebanho1Toque({ tipoEvento: 'nascimento', direcaoMovimento: 1 })
                }
                className="st-btn st-btn-outline-dark"
              >
                <PlusCircle size={18} aria-hidden="true" />
                <span>+ Nasceu no pasto</span>
              </button>

              <button
                type="button"
                disabled={processandoRebanho}
                onClick={() =>
                  dispararEventoRebanho1Toque({ tipoEvento: 'morte_perda', direcaoMovimento: -1 })
                }
                className="st-btn st-btn-ghost"
              >
                <MinusCircle size={18} aria-hidden="true" />
                <span>− Morreu / perda</span>
              </button>

              <button
                type="button"
                disabled={processandoRebanho || modoSemSinalAtivo || divergenciaTotal === 0}
                onClick={async () => {
                  setProcessandoRebanho(true);
                  try {
                    await onSincronizarAdapec(`ADAPEC-${ufFazenda}-${Date.now().toString().slice(-5)}`);
                  } finally {
                    setProcessandoRebanho(false);
                  }
                }}
                className="st-btn st-btn-primary"
              >
                <RefreshCw size={18} aria-hidden="true" />
                <span>Sincronizar ADAPEC</span>
              </button>
            </div>
          </div>
        ) : null}

        {espelhoRebanho ? (
          <div className="ledger-list" style={{ marginTop: '1.1rem' }}>
            {espelhoRebanho.categorias
              .filter((c) => c.saldoPastoReal > 0 || c.saldoFichaAdapec > 0)
              .map((cat) => {
                const maxCat = Math.max(cat.saldoPastoReal, cat.saldoFichaAdapec, 1);
                return (
                  <div key={cat.categoriaEra} className="ledger-row">
                    <div className="st-ledger-topo">
                      <div>
                        <strong>{cat.nomeExibicao}</strong>
                        <span className="tabular">
                          Pasto: <strong>{cat.saldoPastoReal}</strong> • Ficha ADAPEC:{' '}
                          <strong>{cat.saldoFichaAdapec}</strong>
                        </span>
                      </div>
                      <span className={`semaforo-badge semaforo-${cat.semaforo} tabular`}>
                        {cat.divergenciaCabecas === 0
                          ? 'Igual (0)'
                          : cat.divergenciaCabecas > 0
                            ? `+${cat.divergenciaCabecas} no pasto`
                            : `${cat.divergenciaCabecas} no pasto`}
                      </span>
                    </div>
                    <div className="st-barra" role="presentation">
                      <span
                        className={cat.divergenciaCabecas === 0 ? '' : 'st-barra-ocre'}
                        style={{ width: `${percentualDaBarra(cat.saldoPastoReal, maxCat)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        ) : null}
      </section>

      {/* COLUNA DIREITA (5 COLUNAS): EMISSOR RÁPIDO DE NFP-e EM 3 TOQUES */}
      <section className="st-panel st-c5" aria-labelledby="nfpe-emissor-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="nfpe-emissor-titulo">Emissor NFP-e em 3 toques</h2>
            <span className="st-hint">
              Sem digitar CFOP, CST ou NCM: escolha a operação pronta e autorize na SEFAZ
            </span>
          </div>
        </header>

        <div className="st-pilha" style={{ marginBottom: '1rem' }}>
          {(
            [
              { id: 'venda_gado', icone: <Truck size={18} aria-hidden="true" /> },
              { id: 'venda_graos', icone: <Wheat size={18} aria-hidden="true" /> },
              { id: 'remessa_conserto', icone: <FileCheck2 size={18} aria-hidden="true" /> },
            ] as Array<{ id: TipoReceitaProntaNfpe; icone: React.ReactNode }>
          ).map((op) => {
            const preset = PRESETS_RECEITAS_PRONTAS[op.id];
            const ativo = tipoOperacao === op.id;
            return (
              <button
                key={op.id}
                type="button"
                aria-pressed={ativo}
                onClick={() => selecionarPreset(op.id)}
                className={`st-btn st-btn-block ${ativo ? 'st-btn-outline-dark' : 'st-btn-ghost'}`}
                style={{ justifyContent: 'space-between', textAlign: 'left' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                  {op.icone}
                  <strong>{preset.titulo}</strong>
                </span>
                <small style={{ fontWeight: 600, color: 'var(--st-ink-muted)' }}>
                  {preset.subtitulo}
                </small>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleEmitirNfpe} className="au-form">
          <div className="st-field">
            <label htmlFor="nfpe-dest-nome">Comprador / destinatário</label>
            <input
              id="nfpe-dest-nome"
              type="text"
              required
              disabled={modoSomenteLeituraContador}
              value={destinatarioNome}
              onChange={(e) => setDestinatarioNome(e.target.value)}
              className="st-input"
            />
          </div>

          <div className="grid-2">
            <div className="st-field">
              <label htmlFor="nfpe-dest-doc">CPF / CNPJ</label>
              <input
                id="nfpe-dest-doc"
                type="text"
                inputMode="numeric"
                required
                disabled={modoSomenteLeituraContador}
                value={destinatarioDoc}
                onChange={(e) => setDestinatarioDoc(e.target.value)}
                className="st-input tabular"
              />
            </div>
            <div className="st-field">
              <label htmlFor="nfpe-dest-uf">UF destino</label>
              <input
                id="nfpe-dest-uf"
                type="text"
                maxLength={2}
                required
                disabled={modoSomenteLeituraContador}
                value={destinatarioUf}
                onChange={(e) => setDestinatarioUf(e.target.value.toUpperCase())}
                className="st-input"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="st-field">
              <label htmlFor="nfpe-qtd">{PRESETS_RECEITAS_PRONTAS[tipoOperacao].unidadeLabel}</label>
              <input
                id="nfpe-qtd"
                type="text"
                inputMode="decimal"
                required
                disabled={modoSomenteLeituraContador}
                value={quantidadeStr}
                onChange={(e) => setQuantidadeStr(e.target.value)}
                className="st-input tabular"
              />
            </div>
            <div className="st-field">
              <label htmlFor="nfpe-unit">Unitário (R$)</label>
              <input
                id="nfpe-unit"
                type="text"
                inputMode="decimal"
                required
                disabled={modoSomenteLeituraContador}
                value={valorUnitarioStr}
                onChange={(e) => setValorUnitarioStr(e.target.value)}
                className="st-input tabular"
              />
            </div>
          </div>

          {tipoOperacao === 'venda_gado' ? (
            <div className="st-field">
              <label htmlFor="nfpe-era">Qual gado está saindo da fazenda?</label>
              <select
                id="nfpe-era"
                disabled={modoSomenteLeituraContador}
                value={categoriaEraVenda}
                onChange={(e) => setCategoriaEraVenda(e.target.value as CategoriaEraRebanho)}
                className="st-input"
              >
                <option value="boi_gordo">Bois Gordos (Engorda/Abate)</option>
                <option value="vaca">Vacas Matriz / Descarte</option>
                <option value="boi_magro">Bois Magros (Recria)</option>
                <option value="garrote">Garrotes (13–24m)</option>
                <option value="novilha">Novilhas (13–24m)</option>
                <option value="bezerro">Bezerros Machos</option>
              </select>
            </div>
          ) : null}

          {previaNfpe.geraReceitaCaixa ? (
            <div className="st-pilha">
              <div className="st-check">
                <input
                  id="nfpe-funrural"
                  type="checkbox"
                  disabled={modoSomenteLeituraContador}
                  checked={descontarFunrural}
                  onChange={(e) => setDescontarFunrural(e.target.checked)}
                />
                <label htmlFor="nfpe-funrural">Descontar FUNRURAL/SENAR (1,5%) na nota</label>
              </div>
              <div className="st-check">
                <input
                  id="nfpe-recebido-banco"
                  type="checkbox"
                  disabled={modoSomenteLeituraContador}
                  checked={jaRecebidoBanco}
                  onChange={(e) => setJaRecebidoBanco(e.target.checked)}
                />
                <label htmlFor="nfpe-recebido-banco">
                  Já caiu líquido na Conta Banco (entra no LCDPR)
                </label>
              </div>
            </div>
          ) : null}

          <div className="st-conta">
            <div className="st-ledger-topo">
              <span>Valor bruto da NFP-e</span>
              <strong className="tabular">{formatarMoedaBrl(previaNfpe.valorBruto)}</strong>
            </div>
            {previaNfpe.valorFunruralRetido > 0 ? (
              <div className="st-ledger-topo">
                <span>Retenção FUNRURAL (1,5%)</span>
                <strong className="tabular st-saida">
                  -{formatarMoedaBrl(previaNfpe.valorFunruralRetido)}
                </strong>
              </div>
            ) : null}
            <div className="st-ledger-topo" style={{ paddingTop: '0.45rem', borderTop: '1px solid var(--st-border)' }}>
              <strong>
                {previaNfpe.geraReceitaCaixa ? 'Líquido no banco' : 'Remessa isenta'}
              </strong>
              <strong className="tabular st-entrada" style={{ fontSize: '1.25rem' }}>
                {previaNfpe.geraReceitaCaixa
                  ? formatarMoedaBrl(previaNfpe.valorLiquidoReceber)
                  : 'R$ 0,00'}
              </strong>
            </div>
          </div>

          <button
            type="submit"
            disabled={
              emitindoNfpe ||
              modoSemSinalAtivo ||
              modoSomenteLeituraContador ||
              previaNfpe.valorBruto <= 0
            }
            className="st-btn st-btn-primary st-btn-lg st-btn-block"
          >
            <Send size={19} aria-hidden="true" />
            <span>
              {modoSomenteLeituraContador
                ? 'Perfil Contador: emissão bloqueada'
                : modoSemSinalAtivo
                  ? 'Aguardando sinal p/ autorizar na SEFAZ'
                  : emitindoNfpe
                    ? 'Autorizando NFP-e na SEFAZ...'
                    : 'Emitir NFP-e agora (3º toque)'}
            </span>
          </button>
        </form>

        {ultimaNfpeEmitida ? (
          <div
            role="status"
            style={{
              marginTop: '1.1rem',
              padding: '1rem',
              borderRadius: '10px',
              background: 'var(--st-forest-soft)',
              border: '1px solid #A8D4AD',
              display: 'grid',
              gap: '0.55rem',
            }}
          >
            <strong style={{ color: '#124416' }}>
              NFP-e #{ultimaNfpeEmitida.numeroNota} (Série {ultimaNfpeEmitida.serie}) autorizada na
              SEFAZ • CFOP {ultimaNfpeEmitida.cfop}
            </strong>
            <span className="tabular" style={{ fontSize: '0.86rem', color: 'var(--st-ink-soft)' }}>
              Protocolo {ultimaNfpeEmitida.protocoloAutorizacao} •{' '}
              {formatarDataCurtaBr(new Date().toISOString())} • Líquido:{' '}
              {formatarMoedaBrl(ultimaNfpeEmitida.valorLiquido)}
            </span>
            <code
              className="tabular"
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--st-border)',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                wordBreak: 'break-all',
              }}
            >
              {formatarChaveAcesso44(ultimaNfpeEmitida.chaveAcesso)}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(ultimaNfpeEmitida.chaveAcesso);
                  setChaveCopiada(true);
                  setTimeout(() => setChaveCopiada(false), 2000);
                } catch {
                  setChaveCopiada(false);
                }
              }}
              className="st-btn st-btn-ghost st-btn-sm"
            >
              {chaveCopiada ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              <span>{chaveCopiada ? 'Chave copiada' : 'Copiar 44 dígitos'}</span>
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

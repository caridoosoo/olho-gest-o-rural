'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type {
  AmbienteSefaz,
  PerfilProdutivoFazenda,
  UploadCertificadoA1Input,
} from '@olho/shared';
import {
  descreverJanelaSefazDfe,
  formatarDataCurtaBr,
  formatarMoedaBrl,
} from '../lib/rural-vocabulary';
import {
  CANAL_PRIVACIDADE_EMAIL,
  gerarProtocoloExclusao,
  lerConsentimento,
  lerSolicitacaoExclusao,
  montarMailtoExclusao,
  registrarSolicitacaoExclusao,
  type RegistroConsentimento,
  type SolicitacaoExclusao,
} from '../lib/studio-content';
import type {
  InsumoEstoqueView,
  MfaEnrollmentChallengeView,
  PropriedadeView,
  SincronizarSefazDfeResultView,
  StatusFiscalPropriedadeView,
} from '../lib/types';

interface AbaFazendaAjustesProps {
  propriedade: PropriedadeView;
  escalaVisual: 'normal' | 'grande' | 'extra_grande';
  itensEstoqueSombra: InsumoEstoqueView[];
  statusFiscal: StatusFiscalPropriedadeView | null;
  modoSomenteLeituraContador: boolean;
  mfaEnabled?: boolean;
  mfaFactorIdAtivo?: string | null;
  allowSupportAccess?: boolean;
  onMudarEscalaVisual: (nova: 'normal' | 'grande' | 'extra_grande') => void;
  onAtualizarConfig: (input: {
    perfilProdutivo?: PerfilProdutivoFazenda;
    estoqueAtivo?: boolean;
    concluirConferenciaInicialEstoque?: boolean;
    allowSupportAccess?: boolean;
  }) => Promise<void>;
  onGerarPfxDemo: (input: {
    documentoTitular: string;
    nomeRazaoSocial: string;
  }) => Promise<{ certificadoPfxBase64: string }>;
  onSalvarCertificadoA1: (input: UploadCertificadoA1Input) => Promise<void>;
  onSincronizarSefazDfe: () => Promise<SincronizarSefazDfeResultView>;
  onVincularWhatsapp: (telefoneWhatsapp: string) => Promise<void>;
  onLimparDemonstracao: () => Promise<void>;
  onTrocarFazendaOuSair: () => Promise<void>;
  onExportarDadosLgpd?: () => void;
  onAbrirPrivacidade?: () => void;
  onIniciarMfaTotp?: () => Promise<MfaEnrollmentChallengeView>;
  onVerificarMfaTotp?: (input: { factorId: string; codigoTotp: string }) => Promise<void>;
  onDesativarMfaTotp?: (factorId: string) => Promise<void>;
  onAlterarAllowSupportAccess?: (permitir: boolean) => Promise<void>;
}

export function AbaFazendaAjustes({
  propriedade,
  escalaVisual,
  itensEstoqueSombra,
  statusFiscal,
  modoSomenteLeituraContador,
  mfaEnabled = false,
  mfaFactorIdAtivo = null,
  allowSupportAccess = true,
  onMudarEscalaVisual,
  onAtualizarConfig,
  onGerarPfxDemo,
  onSalvarCertificadoA1,
  onSincronizarSefazDfe,
  onVincularWhatsapp,
  onLimparDemonstracao,
  onTrocarFazendaOuSair,
  onExportarDadosLgpd,
  onAbrirPrivacidade,
  onIniciarMfaTotp,
  onVerificarMfaTotp,
  onDesativarMfaTotp,
  onAlterarAllowSupportAccess,
}: AbaFazendaAjustesProps) {
  const [limpando, setLimpando] = useState(false);
  const [confirmarLimpeza, setConfirmarLimpeza] = useState(false);

  const [docTitular, setDocTitular] = useState('11122233344');
  const [ieTitular, setIeTitular] = useState('290112233');
  const [ambienteSefaz, setAmbienteSefaz] = useState<AmbienteSefaz>('homologacao');
  const [pfxBase64, setPfxBase64] = useState('');
  const [pfxNomeArquivo, setPfxNomeArquivo] = useState('');
  const [senhaPfx, setSenhaPfx] = useState('');
  const [mostrarSenhaPfx, setMostrarSenhaPfx] = useState(false);
  const [salvandoCert, setSalvandoCert] = useState(false);
  const [buscandoSefaz, setBuscandoSefaz] = useState(false);

  const [telefoneWpp, setTelefoneWpp] = useState('');
  const [vinculandoWpp, setVinculandoWpp] = useState(false);

  // Estado LGPD (Art. 18 — Portabilidade e Exclusão)
  const [consentimento, setConsentimento] = useState<RegistroConsentimento | null>(null);
  const [solicitacaoExclusao, setSolicitacaoExclusao] = useState<SolicitacaoExclusao | null>(null);
  const [confirmarExclusaoLgpd, setConfirmarExclusaoLgpd] = useState(false);
  const [salvandoSuporteLgpd, setSalvandoSuporteLgpd] = useState(false);

  // Estado 2FA (TOTP App Autenticador Offline-Friendly)
  const [desafioMfa, setDesafioMfa] = useState<MfaEnrollmentChallengeView | null>(null);
  const [codigoMfaInput, setCodigoMfaInput] = useState('');
  const [carregandoMfa, setCarregandoMfa] = useState(false);
  const [copiadoSegredoMfa, setCopiadoSegredoMfa] = useState(false);

  useEffect(() => {
    setConsentimento(lerConsentimento());
    setSolicitacaoExclusao(lerSolicitacaoExclusao());
  }, []);

  const janelaSefaz = descreverJanelaSefazDfe(
    statusFiscal?.conectorSefazDfe.proximaConsultaPermitidaEm,
  );

  function registrarPedidoExclusaoDefinitiva() {
    const agora = new Date().toISOString();
    const protocolo = gerarProtocoloExclusao(agora, propriedade.id);
    const pedido: SolicitacaoExclusao = {
      protocolo,
      solicitadaEm: agora,
      propriedadeId: propriedade.id,
    };
    registrarSolicitacaoExclusao(pedido);
    setSolicitacaoExclusao(pedido);
    setConfirmarExclusaoLgpd(false);
  }

  return (
    <div className="st-grid">
      {/* PAINEL 1 (6 COLUNAS): PERFIL PRODUTIVO, ESCALA SOLAR & WHATSAPP */}
      <section className="st-panel st-c6" aria-labelledby="fazenda-perfil-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="fazenda-perfil-titulo">Perfil produtivo &amp; operação: {propriedade.nome}</h2>
            <span className="st-hint">
              Adapta categorias e vocabulário (Pasto/Vaqueiro × Talhão/Safra) no mesmo banco
            </span>
          </div>
        </header>

        <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
          {(['pecuaria', 'lavoura', 'misto'] as const).map((p) => {
            const ativo = propriedade.perfilProdutivo === p;
            return (
              <button
                key={p}
                type="button"
                disabled={modoSomenteLeituraContador}
                aria-pressed={ativo}
                onClick={() => onAtualizarConfig({ perfilProdutivo: p })}
                className={`st-btn ${ativo ? 'st-btn-outline-dark' : 'st-btn-ghost'}`}
              >
                {p === 'pecuaria' ? 'Pecuária' : p === 'lavoura' ? 'Lavoura' : 'Misto / ILP'}
              </button>
            );
          })}
        </div>

        <h3 className="st-h3">Tamanho da letra sob o sol</h3>
        <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
          {(['normal', 'grande', 'extra_grande'] as const).map((esc) => {
            const ativo = escalaVisual === esc;
            return (
              <button
                key={esc}
                type="button"
                aria-pressed={ativo}
                onClick={() => onMudarEscalaVisual(esc)}
                className={`st-btn ${ativo ? 'st-btn-outline-dark' : 'st-btn-ghost'}`}
              >
                {esc === 'normal' ? 'Normal' : esc === 'grande' ? 'Grande' : 'Sol Forte'}
              </button>
            );
          })}
        </div>

        {!modoSomenteLeituraContador ? (
          <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--st-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
              <MessageSquare size={18} color="#1B5E20" aria-hidden="true" />
              <strong style={{ fontSize: '0.98rem' }}>WhatsApp do campo (áudios e recibos)</strong>
            </div>
            <p className="st-hint st-hint-bloco">
              Vincule seu celular para mandar áudio ou foto pelo WhatsApp e receber como card na aba
              Notas.
            </p>
            <div className="grid-2-responsive" style={{ alignItems: 'end' }}>
              <div className="st-field">
                <label htmlFor="wpp-campo-numero">Celular com DDD</label>
                <input
                  id="wpp-campo-numero"
                  type="tel"
                  inputMode="tel"
                  value={telefoneWpp}
                  onChange={(e) => setTelefoneWpp(e.target.value)}
                  placeholder="Ex.: +55 63 99988-7766"
                  className="st-input tabular"
                />
              </div>
              <button
                type="button"
                disabled={vinculandoWpp || telefoneWpp.replace(/\D/g, '').length < 10}
                onClick={async () => {
                  setVinculandoWpp(true);
                  try {
                    await onVincularWhatsapp(telefoneWpp);
                  } finally {
                    setVinculandoWpp(false);
                  }
                }}
                className="st-btn st-btn-outline-dark"
              >
                <span>{vinculandoWpp ? 'Vinculando...' : 'Vincular WhatsApp'}</span>
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* PAINEL 2 (6 COLUNAS): GALPÃO & ESTOQUE SOMBRA */}
      <section className="st-panel st-c6" aria-labelledby="fazenda-galpao-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="fazenda-galpao-titulo">Galpão &amp; Estoque Sombra</h2>
            <span className="st-hint">
              <span className="tabular">{itensEstoqueSombra.length}</span> insumo(s) rastreados
              automaticamente pelas notas fiscais
            </span>
          </div>
          <button
            type="button"
            disabled={modoSomenteLeituraContador}
            onClick={() => onAtualizarConfig({ estoqueAtivo: !propriedade.estoqueAtivo })}
            className={`st-btn st-btn-sm ${propriedade.estoqueAtivo ? 'st-btn-primary' : 'st-btn-ghost'}`}
          >
            <Package size={16} aria-hidden="true" />
            <span>{propriedade.estoqueAtivo ? 'Galpão ativo' : 'Abrir galpão'}</span>
          </button>
        </header>

        {propriedade.estoqueAtivo ? (
          <div className="st-pilha">
            {propriedade.estoqueConferenciaInicialPendente && !modoSomenteLeituraContador ? (
              <div className="st-alert st-alert-warn">
                <span>
                  <strong>Conferência inicial:</strong> estes itens já entraram sozinhos pelas notas
                  confirmadas.
                </span>
                <button
                  type="button"
                  onClick={() => onAtualizarConfig({ concluirConferenciaInicialEstoque: true })}
                  className="st-btn st-btn-primary st-btn-sm"
                >
                  <Check size={16} aria-hidden="true" />
                  <span>Liberar controle</span>
                </button>
              </div>
            ) : null}

            {itensEstoqueSombra.length === 0 ? (
              <p className="st-vazio">
                Galpão ainda vazio. Confirme uma Nota Fiscal de sal mineral, vacina ou diesel para
                ver a entrada automática.
              </p>
            ) : (
              <div className="ledger-list">
                {itensEstoqueSombra.map((item) => (
                  <div key={item.id} className="ledger-row">
                    <div className="st-ledger-topo">
                      <div>
                        <strong>{item.nome}</strong>
                        <span className="tabular">
                          Custo médio: {formatarMoedaBrl(item.custoMedioUnitario)} /{' '}
                          {item.unidadeControle}
                        </span>
                      </div>
                      <strong className="tabular">
                        {item.saldoAtual} {item.unidadeControle}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="st-vazio">
            Mesmo desligado no modo enxuto, o OLHO continua guardando em segundo plano tudo que
            entra pelas Notas Fiscais confirmadas. Ative acima quando quiser dar baixa de uso.
          </p>
        )}
      </section>

      {/* PAINEL 3 (12 COLUNAS): COFRE CERTIFICADO DIGITAL A1 (.PFX AES-256-GCM) & SEFAZ DFE */}
      <section className="st-panel st-c12" aria-labelledby="cofre-a1-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="cofre-a1-titulo">
              Cofre do Certificado Digital A1 (.pfx) &amp; Busca SEFAZ DFe
            </h2>
            <span className="st-hint">
              Provedor primário Nuvem Fiscal (
              {statusFiscal?.fallbackLocalAtivo
                ? 'Modo Homologação Local ativo até inserir chaves no .env'
                : `Gateway ativo: ${statusFiscal?.gatewayAtivo ?? 'nuvem_fiscal'}`}
              ) • Senha cifrada com AES-256-GCM
            </span>
          </div>

          <span
            className={`semaforo-badge ${
              statusFiscal?.certificado?.status === 'ativo'
                ? 'semaforo-sincronizado'
                : 'semaforo-atencao'
            }`}
          >
            <KeyRound size={15} aria-hidden="true" />
            <span>
              {statusFiscal?.certificado?.status === 'ativo'
                ? 'Cofre AES-256-GCM ativo'
                : 'Aguardando .pfx A1'}
            </span>
          </span>
        </header>

        {statusFiscal?.certificado ? (
          <div className="st-conta" style={{ marginBottom: '1rem' }}>
            <div className="st-ledger-topo" style={{ flexWrap: 'wrap' }}>
              <div>
                <strong>{statusFiscal.certificado.emitidoParaCn}</strong>
                <span className="tabular">
                  Validade: {formatarDataCurtaBr(statusFiscal.certificado.validoAte)} • Último NSU
                  SEFAZ: {statusFiscal.conectorSefazDfe.ultimoNsu} • {janelaSefaz.mensagem}
                </span>
              </div>

              {!modoSomenteLeituraContador ? (
                <button
                  type="button"
                  disabled={buscandoSefaz || janelaSefaz.bloqueada}
                  onClick={async () => {
                    setBuscandoSefaz(true);
                    try {
                      await onSincronizarSefazDfe();
                    } finally {
                      setBuscandoSefaz(false);
                    }
                  }}
                  className="st-btn st-btn-primary"
                >
                  <RefreshCw size={18} aria-hidden="true" />
                  <span>
                    {buscandoSefaz
                      ? 'Consultando SEFAZ...'
                      : janelaSefaz.bloqueada
                        ? `Aguardar ${janelaSefaz.minutosRestantes} min (cStat 656)`
                        : 'Buscar notas na SEFAZ agora'}
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {!modoSomenteLeituraContador ? (
          <div className="au-form">
            <div className="grid-3-responsive">
              <div className="st-field">
                <label htmlFor="cert-doc-titular">CPF ou CNPJ do titular</label>
                <input
                  id="cert-doc-titular"
                  type="text"
                  inputMode="numeric"
                  value={docTitular}
                  onChange={(e) => setDocTitular(e.target.value)}
                  className="st-input tabular"
                />
              </div>

              <div className="st-field">
                <label htmlFor="cert-ie-titular">Inscrição Estadual (IE)</label>
                <input
                  id="cert-ie-titular"
                  type="text"
                  inputMode="numeric"
                  value={ieTitular}
                  onChange={(e) => setIeTitular(e.target.value)}
                  className="st-input tabular"
                />
              </div>

              <div className="st-field">
                <label htmlFor="cert-ambiente">Ambiente SEFAZ</label>
                <select
                  id="cert-ambiente"
                  value={ambienteSefaz}
                  onChange={(e) => setAmbienteSefaz(e.target.value as 'homologacao' | 'producao')}
                  className="st-input"
                >
                  <option value="homologacao">Homologação (Teste)</option>
                  <option value="producao">Produção Oficial</option>
                </select>
              </div>
            </div>

            <div className="grid-2-responsive" style={{ alignItems: 'end' }}>
              <div className="st-field">
                <label htmlFor="cert-arquivo-pfx">Arquivo do Certificado A1 (.pfx)</label>
                <input
                  id="cert-arquivo-pfx"
                  type="file"
                  accept=".pfx,.p12,application/x-pkcs12"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setPfxNomeArquivo(file.name);
                    const reader = new FileReader();
                    reader.onload = () => {
                      const raw = String(reader.result ?? '');
                      const b64 = raw.includes(',') ? raw.split(',')[1] ?? '' : raw;
                      setPfxBase64(b64);
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="st-input"
                />
              </div>

              <button
                type="button"
                onClick={async () => {
                  const demo = await onGerarPfxDemo({
                    documentoTitular: docTitular,
                    nomeRazaoSocial: propriedade.nome,
                  });
                  setPfxBase64(demo.certificadoPfxBase64);
                  setPfxNomeArquivo('certificado-homologacao-a1.pfx');
                  if (!senhaPfx) setSenhaPfx('TesteA1#2026');
                }}
                className="st-btn st-btn-ghost"
              >
                <span>
                  {pfxNomeArquivo
                    ? `Carregado: ${pfxNomeArquivo}`
                    : 'Gerar .pfx de teste em 1 toque'}
                </span>
              </button>
            </div>

            <div className="grid-2-responsive" style={{ alignItems: 'end' }}>
              <div className="st-field">
                <label htmlFor="cert-senha-pfx">Senha do certificado .pfx</label>
                <div className="au-senha">
                  <input
                    id="cert-senha-pfx"
                    type={mostrarSenhaPfx ? 'text' : 'password'}
                    value={senhaPfx}
                    onChange={(e) => setSenhaPfx(e.target.value)}
                    placeholder="Digite a senha do A1"
                    className="st-input"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenhaPfx((v) => !v)}
                    className="st-btn st-btn-ghost"
                    aria-label={
                      mostrarSenhaPfx ? 'Ocultar senha do certificado' : 'Ver senha do certificado'
                    }
                  >
                    {mostrarSenhaPfx ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={salvandoCert || !pfxBase64 || senhaPfx.trim().length < 4}
                onClick={async () => {
                  setSalvandoCert(true);
                  try {
                    await onSalvarCertificadoA1({
                      documentoTitular: docTitular,
                      inscricaoEstadual: ieTitular || undefined,
                      nomeRazaoSocial: propriedade.nome,
                      certificadoPfxBase64: pfxBase64,
                      senhaCertificado: senhaPfx,
                      ambienteSefaz,
                    });
                    setSenhaPfx('');
                  } finally {
                    setSalvandoCert(false);
                  }
                }}
                className="st-btn st-btn-primary"
              >
                <ShieldCheck size={18} aria-hidden="true" />
                <span>{salvandoCert ? 'Cifrando no cofre...' : 'Salvar no Cofre AES-256-GCM'}</span>
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* PAINEL 3.5 (12 COLUNAS): AUTENTICAÇÃO EM DUAS ETAPAS (2FA TOTP OFFLINE-FRIENDLY) */}
      <section className="st-panel st-c12" aria-labelledby="seguranca-2fa-totp-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="seguranca-2fa-totp-titulo">
              Segurança da Cabine: Autenticação em Duas Etapas (2FA via App Autenticador)
            </h2>
            <span className="st-hint">
              Ideal para propriedades com internet via satélite (Starlink) ou rádio sem sinal de
              operadora para SMS • Compatível com Google Authenticator, Authy e Microsoft Authenticator
            </span>
          </div>

          <span
            className={`semaforo-badge ${
              mfaEnabled ? 'semaforo-sincronizado' : 'semaforo-atencao'
            }`}
          >
            <Smartphone size={15} aria-hidden="true" />
            <span>
              {mfaEnabled
                ? '2FA TOTP Ativo (Protegido sem SMS)'
                : '2FA Opcional Desativado'}
            </span>
          </span>
        </header>

        <div className="grid-2-responsive" style={{ alignItems: 'start' }}>
          <div className="st-conta">
            <strong>Por que usar App Autenticador na fazenda?</strong>
            <span style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)', lineHeight: 1.5 }}>
              Diferente do código por SMS (que falha quando o celular está conectado apenas no Wi-Fi
              da sede ou antena rural), o App Autenticador gera os 6 números direto no seu aparelho,
              100% offline.
            </span>

            {!modoSomenteLeituraContador ? (
              <div className="st-linha-botoes" style={{ marginTop: '0.5rem' }}>
                {!mfaEnabled && !desafioMfa && onIniciarMfaTotp ? (
                  <button
                    type="button"
                    disabled={carregandoMfa}
                    onClick={async () => {
                      setCarregandoMfa(true);
                      try {
                        const ch = await onIniciarMfaTotp();
                        setDesafioMfa(ch);
                        if (ch.devCurrentCodePreview) {
                          setCodigoMfaInput(ch.devCurrentCodePreview);
                        }
                      } finally {
                        setCarregandoMfa(false);
                      }
                    }}
                    className="st-btn st-btn-primary"
                  >
                    <QrCode size={18} aria-hidden="true" />
                    <span>
                      {carregandoMfa
                        ? 'Gerando chave TOTP...'
                        : 'Configurar App Autenticador (QR Code)'}
                    </span>
                  </button>
                ) : null}

                {mfaEnabled && mfaFactorIdAtivo && onDesativarMfaTotp ? (
                  <button
                    type="button"
                    disabled={carregandoMfa}
                    onClick={async () => {
                      setCarregandoMfa(true);
                      try {
                        await onDesativarMfaTotp(mfaFactorIdAtivo);
                        setDesafioMfa(null);
                        setCodigoMfaInput('');
                      } finally {
                        setCarregandoMfa(false);
                      }
                    }}
                    className="st-btn st-btn-ghost"
                  >
                    <span>{carregandoMfa ? 'Desativando...' : 'Desativar 2FA neste aparelho'}</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="st-conta">
            {desafioMfa ? (
              <div style={{ display: 'grid', gap: '0.85rem' }}>
                <strong>1. Escaneie o QR Code ou copie a chave no seu App Autenticador</strong>
                <div
                  style={{
                    display: 'flex',
                    gap: '1rem',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <div
                    style={{
                      padding: '0.6rem',
                      background: '#FFFFFF',
                      border: '2px solid #161A16',
                      borderRadius: '6px',
                      display: 'inline-flex',
                    }}
                  >
                    <img
                      src={desafioMfa.qrCodeSvgDataUrl}
                      alt="QR Code para configurar 2FA TOTP no App Autenticador"
                      width={148}
                      height={148}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: '200px', display: 'grid', gap: '0.45rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--st-ink-soft)' }}>
                      Chave manual (caso não use a câmera):
                    </span>
                    <code
                      className="tabular"
                      style={{
                        padding: '0.5rem 0.65rem',
                        background: 'var(--st-surface-warm)',
                        border: '1.5px solid var(--st-border-strong)',
                        borderRadius: '6px',
                        fontSize: '0.86rem',
                        fontWeight: 700,
                        wordBreak: 'break-all',
                      }}
                    >
                      {desafioMfa.secret}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(desafioMfa.secret).catch(() => undefined);
                        setCopiadoSegredoMfa(true);
                        setTimeout(() => setCopiadoSegredoMfa(false), 2500);
                      }}
                      className="st-btn st-btn-ghost st-btn-sm"
                    >
                      <Copy size={15} aria-hidden="true" />
                      <span>{copiadoSegredoMfa ? 'Chave copiada!' : 'Copiar chave secreta'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid-2-responsive" style={{ alignItems: 'end' }}>
                  <div className="st-field">
                    <label htmlFor="mfa-totp-confirm-input">
                      2. Digite o código de 6 dígitos do aplicativo
                    </label>
                    <input
                      id="mfa-totp-confirm-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={codigoMfaInput}
                      onChange={(e) =>
                        setCodigoMfaInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="000000"
                      className="st-input tabular"
                      style={{ fontSize: '1.15rem', letterSpacing: '0.18em', fontWeight: 700 }}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={
                      carregandoMfa ||
                      codigoMfaInput.replace(/\D/g, '').length !== 6 ||
                      !onVerificarMfaTotp
                    }
                    onClick={async () => {
                      if (!onVerificarMfaTotp) return;
                      setCarregandoMfa(true);
                      try {
                        await onVerificarMfaTotp({
                          factorId: desafioMfa.factorId,
                          codigoTotp: codigoMfaInput.replace(/\D/g, ''),
                        });
                        setDesafioMfa(null);
                      } finally {
                        setCarregandoMfa(false);
                      }
                    }}
                    className="st-btn st-btn-primary"
                  >
                    <ShieldCheck size={18} aria-hidden="true" />
                    <span>{carregandoMfa ? 'Ativando 2FA...' : 'Confirmar e Ativar 2FA'}</span>
                  </button>
                </div>
              </div>
            ) : mfaEnabled ? (
              <div style={{ display: 'grid', gap: '0.45rem' }}>
                <strong>Proteção em Duas Etapas Ativa</strong>
                <span style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)', lineHeight: 1.5 }}>
                  Todo novo acesso com senha exigirá o código de 6 dígitos do seu aplicativo
                  autenticador (TOTP). Seus dados fiscais e bancários estão blindados.
                </span>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '0.45rem' }}>
                <strong>Pronto para ativar em menos de 30 segundos</strong>
                <span style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)', lineHeight: 1.5 }}>
                  Clique em &ldquo;Configurar App Autenticador (QR Code)&rdquo; ao lado para gerar o
                  código visual e vincular seu celular.
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PAINEL 4 (12 COLUNAS): MEUS DADOS E PRIVACIDADE (LGPD — ART. 18) */}
      <section className="st-panel st-c12" aria-labelledby="lgpd-meus-dados-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="lgpd-meus-dados-titulo">Meus Dados e Privacidade (LGPD)</h2>
            <span className="st-hint">
              Portabilidade imediata sem segredos, transparência de suboperadores e direito de
              exclusão (Art. 18, LGPD)
            </span>
          </div>

          {onAbrirPrivacidade ? (
            <button type="button" onClick={onAbrirPrivacidade} className="st-btn st-btn-ghost st-btn-sm">
              <FileText size={16} aria-hidden="true" />
              <span>Ler Termos &amp; Privacidade</span>
            </button>
          ) : null}
        </header>

        <div className="grid-2-responsive" style={{ alignItems: 'start' }}>
          <div className="st-conta">
            <strong>Portabilidade e cópia integral dos dados</strong>
            <span style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)', lineHeight: 1.5 }}>
              Baixe no seu aparelho um arquivo JSON contendo cadastro da propriedade, contas,
              lançamentos, notas fiscais, estoque, espelho de rebanho e contratos. Senhas, tokens e
              chaves do certificado nunca entram no arquivo.
            </span>
            {consentimento ? (
              <small className="tabular" style={{ color: 'var(--st-ink-muted)' }}>
                Termos aceitos em {formatarDataCurtaBr(consentimento.aceitoEm)} (versão{' '}
                {consentimento.versaoTermos}) • Comunicações opcionais:{' '}
                {consentimento.comunicacoesOptIn ? 'Ativas' : 'Desativadas'}
              </small>
            ) : (
              <small style={{ color: 'var(--st-ink-muted)' }}>
                Sessão em modo demonstração local. Nenhum dado pessoal externo coletado.
              </small>
            )}
            {onExportarDadosLgpd ? (
              <button
                type="button"
                onClick={onExportarDadosLgpd}
                className="st-btn st-btn-primary"
                style={{ marginTop: '0.35rem' }}
              >
                <Download size={18} aria-hidden="true" />
                <span>Baixar cópia completa dos meus dados (JSON)</span>
              </button>
            ) : null}

            <div
              style={{
                marginTop: '0.75rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--st-border)',
                display: 'grid',
                gap: '0.45rem',
              }}
            >
              <strong>Permissão de Suporte Técnico Remoto (LGPD)</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--st-ink-soft)' }}>
                {allowSupportAccess
                  ? 'Liberado: o suporte técnico pode acessar mediante motivo auditado.'
                  : 'Bloqueado: nem a Conta Mestre pode visualizar sua fazenda no modo suporte.'}
              </span>
              {!modoSomenteLeituraContador && onAlterarAllowSupportAccess ? (
                <button
                  type="button"
                  disabled={salvandoSuporteLgpd}
                  onClick={async () => {
                    setSalvandoSuporteLgpd(true);
                    try {
                      await onAlterarAllowSupportAccess(!allowSupportAccess);
                    } finally {
                      setSalvandoSuporteLgpd(false);
                    }
                  }}
                  className={`st-btn st-btn-sm ${
                    allowSupportAccess ? 'st-btn-ghost' : 'st-btn-outline-dark'
                  }`}
                >
                  <span>
                    {salvandoSuporteLgpd
                      ? 'Salvando...'
                      : allowSupportAccess
                        ? 'Bloquear acesso de suporte (LGPD)'
                        : 'Autorizar acesso de suporte (LGPD)'}
                  </span>
                </button>
              ) : null}
            </div>
          </div>

          <div className="st-conta">
            <strong>Solicitar exclusão definitiva da conta</strong>
            <span style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)', lineHeight: 1.5 }}>
              Você pode encerrar sua conta a qualquer momento, sem multa e sem ligar para ninguém.
              Documentos fiscais exigidos por lei permanecem bloqueados apenas pelo prazo legal.
            </span>

            {solicitacaoExclusao ? (
              <div className="st-alert st-alert-warn" role="status" aria-live="polite">
                <div style={{ display: 'grid', gap: '0.25rem' }}>
                  <strong>
                    Protocolo gerado: <span className="tabular">{solicitacaoExclusao.protocolo}</span>
                  </strong>
                  <span style={{ fontSize: '0.84rem' }}>
                    Registrado em {formatarDataCurtaBr(solicitacaoExclusao.solicitadaEm)}. Envie a
                    confirmação pelo canal oficial ou limpe a sessão deste aparelho agora:
                  </span>
                  <div className="st-linha-botoes" style={{ marginTop: '0.35rem' }}>
                    <a
                      href={montarMailtoExclusao({
                        protocolo: solicitacaoExclusao.protocolo,
                        nomeFazenda: propriedade.nome,
                        propriedadeId: propriedade.id,
                      })}
                      className="st-btn st-btn-ghost st-btn-sm"
                    >
                      <Mail size={16} aria-hidden="true" />
                      <span>Confirmar em {CANAL_PRIVACIDADE_EMAIL}</span>
                    </a>
                    <button
                      type="button"
                      onClick={onTrocarFazendaOuSair}
                      className="st-btn st-btn-danger st-btn-sm"
                    >
                      <LogOut size={16} aria-hidden="true" />
                      <span>Encerrar sessão neste aparelho</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : !confirmarExclusaoLgpd ? (
              <button
                type="button"
                disabled={modoSomenteLeituraContador}
                onClick={() => setConfirmarExclusaoLgpd(true)}
                className="st-btn st-btn-ghost"
                style={{ marginTop: '0.35rem', color: 'var(--st-danger)', borderColor: 'var(--st-danger-border)' }}
              >
                <ShieldAlert size={18} aria-hidden="true" />
                <span>Solicitar exclusão definitiva da conta</span>
              </button>
            ) : (
              <div className="st-alert st-alert-danger">
                <span>
                  Confirma a abertura do pedido de exclusão definitiva da propriedade{' '}
                  <strong>{propriedade.nome}</strong>?
                </span>
                <div className="st-linha-botoes">
                  <button
                    type="button"
                    onClick={() => setConfirmarExclusaoLgpd(false)}
                    className="st-btn st-btn-ghost st-btn-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={registrarPedidoExclusaoDefinitiva}
                    className="st-btn st-btn-danger st-btn-sm"
                  >
                    Gerar protocolo de exclusão
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PAINEL 5: LIMPEZA DE DEMONSTRAÇÃO & SAÍDA */}
      {propriedade.modeloDemonstracao && !modoSomenteLeituraContador ? (
        <section className="st-panel st-c6" aria-labelledby="demo-reset-titulo">
          <header className="st-panel-head">
            <h2 id="demo-reset-titulo">Modo Fazenda Modelo (demonstração)</h2>
          </header>
          <p className="st-hint st-hint-bloco">
            Já testou os fluxos? Apague 100% dos saldos, notas e lançamentos de exemplo com 1 clique
            para começar a operar na sua fazenda real.
          </p>

          {!confirmarLimpeza ? (
            <button
              type="button"
              onClick={() => setConfirmarLimpeza(true)}
              className="st-btn st-btn-danger st-btn-block"
            >
              <Trash2 size={18} aria-hidden="true" />
              <span>Limpar dados de demonstração</span>
            </button>
          ) : (
            <div className="grid-2">
              <button
                type="button"
                onClick={() => setConfirmarLimpeza(false)}
                className="st-btn st-btn-ghost"
              >
                Manter exemplo
              </button>
              <button
                type="button"
                disabled={limpando}
                onClick={async () => {
                  setLimpando(true);
                  try {
                    await onLimparDemonstracao();
                    setConfirmarLimpeza(false);
                  } finally {
                    setLimpando(false);
                  }
                }}
                className="st-btn st-btn-danger"
              >
                {limpando ? 'Limpando...' : 'Confirmar zeramento'}
              </button>
            </div>
          )}
        </section>
      ) : null}

      <section
        className={`st-panel ${
          propriedade.modeloDemonstracao && !modoSomenteLeituraContador ? 'st-c6' : 'st-c12'
        }`}
        aria-labelledby="sessao-sair-titulo"
      >
        <header className="st-panel-head">
          <h2 id="sessao-sair-titulo">Sessão e troca de acesso</h2>
        </header>
        <p className="st-hint st-hint-bloco">
          Volte para a Homepage comercial ou abra a tela dedicada de autenticação (Código OTP de 6
          dígitos, E-mail e Senha ou Nova Fazenda).
        </p>
        <button type="button" onClick={onTrocarFazendaOuSair} className="st-btn st-btn-ghost st-btn-block">
          <LogOut size={18} aria-hidden="true" />
          <span>Sair para a Homepage / Trocar conta</span>
        </button>
      </section>
    </div>
  );
}

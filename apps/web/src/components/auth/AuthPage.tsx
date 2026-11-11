'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Beef,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Sprout,
  Tractor,
} from 'lucide-react';
import type { OnboardingCreateInput, PerfilProdutivoFazenda } from '@olho/shared';
import {
  FOTOS,
  UFS_BRASIL,
  criarRegistroConsentimento,
  salvarConsentimento,
} from '../../lib/studio-content';
import { LogoOlho } from '../brand/LogoOlho';

export type ModoAutenticacao = 'otp' | 'senha' | 'cadastro';

export interface AuthPageProps {
  carregando: boolean;
  erro: string | null;
  modoInicial?: ModoAutenticacao;
  onConcluir: (dados: OnboardingCreateInput, tokenJaAutenticado?: string) => Promise<void>;
  onSolicitarOtp: (identificador: string) => Promise<{ devOtpPreview?: string }>;
  onVerificarOtp: (input: {
    identificador: string;
    codigoOtp: string;
  }) => Promise<{ accessToken: string }>;
  onLoginSenha: (input: {
    identificador: string;
    senha: string;
  }) => Promise<{ accessToken: string }>;
  onVoltarHome: () => void;
  onAbrirPrivacidade: () => void;
  onEntrarDemo: () => Promise<void>;
}

const PERFIS: Array<{
  valor: PerfilProdutivoFazenda;
  titulo: string;
  icone: React.ComponentType<{ size?: number }>;
}> = [
  { valor: 'pecuaria', titulo: 'Gado de Corte', icone: Beef },
  { valor: 'lavoura', titulo: 'Lavoura de Grãos', icone: Sprout },
  { valor: 'misto', titulo: 'Gado + Lavoura', icone: Tractor },
];

export function AuthPage({
  carregando,
  erro,
  modoInicial = 'otp',
  onConcluir,
  onSolicitarOtp,
  onVerificarOtp,
  onLoginSenha,
  onVoltarHome,
  onAbrirPrivacidade,
  onEntrarDemo,
}: AuthPageProps) {
  const [modo, setModo] = useState<ModoAutenticacao>(modoInicial);

  const [identificador, setIdentificador] = useState('');
  const [mostrarInputIdentificador, setMostrarInputIdentificador] = useState(false);
  const [codigoOtp, setCodigoOtp] = useState('');
  const [otpEnviado, setOtpEnviado] = useState(false);
  const [otpPreviewDev, setOtpPreviewDev] = useState<string | null>(null);
  const [enviandoOtp, setEnviandoOtp] = useState(false);

  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [nomePropriedade, setNomePropriedade] = useState('Fazenda Boa Esperança');
  const [municipio, setMunicipio] = useState('Araguaína');
  const [uf, setUf] = useState('TO');
  const [perfil, setPerfil] = useState<PerfilProdutivoFazenda>('misto');
  const [tipoExploracao, setTipoExploracao] = useState<'individual' | 'condominio'>('individual');
  const [participacaoTitularPct, setParticipacaoTitularPct] = useState('100');
  const [nomeSocio, setNomeSocio] = useState('Sócio Familiar 2');
  const [cpfSocio, setCpfSocio] = useState('22233344455');

  const [aceitouTermosLgpd, setAceitouTermosLgpd] = useState(true);
  const [aceitouComunicacoes, setAceitouComunicacoes] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  function gravarConsentimentoTitular() {
    const reg = criarRegistroConsentimento(new Date().toISOString(), aceitouComunicacoes);
    salvarConsentimento(reg);
  }

  function montarPayloadPadrao(criarFazendaModelo: boolean): OnboardingCreateInput {
    const pctTitular =
      tipoExploracao === 'individual'
        ? 100
        : Math.min(99, Math.max(1, Number(participacaoTitularPct) || 50));
    const pctSocio = Number((100 - pctTitular).toFixed(2));

    return {
      nomeTenant: criarFazendaModelo ? 'Fazenda Vida Nova' : nomePropriedade.trim(),
      nomePropriedade: criarFazendaModelo ? 'Fazenda Vida Nova' : nomePropriedade.trim(),
      municipio: criarFazendaModelo ? 'Araguaína' : municipio.trim() || undefined,
      uf: criarFazendaModelo ? 'TO' : uf,
      perfilProdutivo: criarFazendaModelo ? 'misto' : perfil,
      modoInterface: 'completo',
      criarFazendaModelo,
      tipoExploracao: criarFazendaModelo ? 'individual' : tipoExploracao,
      participacaoTitularPct: criarFazendaModelo ? 100 : pctTitular,
      participantesExploracao:
        !criarFazendaModelo && tipoExploracao === 'condominio'
          ? [
              {
                cpfCnpj: cpfSocio,
                nomeRazaoSocial: nomeSocio.trim() || 'Sócio 2',
                tipoVinculo: 'condomino',
                percentual: pctSocio,
              },
            ]
          : [],
    };
  }

  function atualizarDigitoOtp(indice: number, valorDigitado: string) {
    const apenasDigito = valorDigitado.replace(/\D/g, '').slice(-1);
    const chars = Array.from({ length: 6 }, (_, i) => codigoOtp[i] ?? '');
    chars[indice] = apenasDigito;
    const novo = chars.join('').replace(/\s/g, '');
    setCodigoOtp(novo);
    if (apenasDigito && indice < 5) {
      otpRefs.current[indice + 1]?.focus();
    }
  }

  function colarCodigoOtp(e: React.ClipboardEvent<HTMLInputElement>) {
    const colado = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!colado) return;
    e.preventDefault();
    setCodigoOtp(colado);
    const proximoIndice = Math.min(colado.length, 5);
    otpRefs.current[proximoIndice]?.focus();
  }

  async function handlePedirCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErroLocal(null);
    const alvo = identificador.trim() || 'produtor@fazenda.agro';
    setEnviandoOtp(true);
    try {
      const res = await onSolicitarOtp(alvo);
      setOtpEnviado(true);
      const preview = res.devOtpPreview ?? '142857';
      setOtpPreviewDev(preview);
      setCodigoOtp(preview);
    } catch (err) {
      setErroLocal(err instanceof Error ? err.message : 'Falha ao enviar código.');
    } finally {
      setEnviandoOtp(false);
    }
  }

  async function handleConfirmarCodigo(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setErroLocal(null);
    if (!aceitouTermosLgpd) {
      setErroLocal('Marque a confirmação de segurança e LGPD para prosseguir.');
      return;
    }
    const codigoLimpo = codigoOtp.replace(/\D/g, '');
    if (codigoLimpo.length < 6) {
      gravarConsentimentoTitular();
      await onEntrarDemo();
      return;
    }
    try {
      const { accessToken } = await onVerificarOtp({
        identificador: identificador.trim() || 'produtor@fazenda.agro',
        codigoOtp: codigoLimpo,
      });
      gravarConsentimentoTitular();
      await onConcluir(montarPayloadPadrao(true), accessToken);
    } catch (err) {
      setErroLocal(err instanceof Error ? err.message : 'Código inválido ou expirado.');
    }
  }

  async function handleEntrarComSenha(e: React.FormEvent) {
    e.preventDefault();
    setErroLocal(null);
    if (!aceitouTermosLgpd) {
      setErroLocal('Marque a confirmação de segurança e LGPD para entrar.');
      return;
    }
    if (identificador.trim().length < 3 || senha.length < 4) {
      setErroLocal('Informe seu e-mail ou celular e sua senha.');
      return;
    }
    try {
      const { accessToken } = await onLoginSenha({
        identificador: identificador.trim(),
        senha,
      });
      gravarConsentimentoTitular();
      await onConcluir(montarPayloadPadrao(true), accessToken);
    } catch (err) {
      setErroLocal(err instanceof Error ? err.message : 'Credenciais inválidas.');
    }
  }

  async function handleCadastrarFazenda(e: React.FormEvent) {
    e.preventDefault();
    setErroLocal(null);
    if (!aceitouTermosLgpd) {
      setErroLocal(
        'Para criar sua fazenda, confirme a leitura dos Termos de Uso e da Política de Privacidade (LGPD).',
      );
      return;
    }
    if (nomePropriedade.trim().length < 2) {
      setErroLocal('Informe o nome da sua fazenda.');
      return;
    }
    gravarConsentimentoTitular();
    await onConcluir(montarPayloadPadrao(false));
  }

  async function handleEntrarDemoComConsentimento() {
    setErroLocal(null);
    if (!aceitouTermosLgpd) {
      setErroLocal('Confirme a leitura de Privacidade e LGPD logo abaixo do botão.');
      return;
    }
    gravarConsentimentoTitular();
    await onEntrarDemo();
  }

  const mensagemErro = erroLocal ?? erro;

  const tituloPrincipal =
    modo === 'otp'
      ? 'Acesse sua fazenda'
      : modo === 'senha'
        ? 'Entrar com e-mail e senha'
        : 'Cadastrar nova fazenda';

  const subtituloPrincipal =
    modo === 'otp'
      ? 'Use o código enviado ao seu celular ou abra a Fazenda Vida Nova para explorar o painel.'
      : modo === 'senha'
        ? 'Acesso direto para proprietário titular ou contador.'
        : 'Configure sua propriedade em menos de 1 minuto.';

  return (
    <div className="au">
      {/* COLUNA ESQUERDA: Pôr do Sol no Pasto + Marca OLHO + Subtítulo Gestão Rural (Sem hífen) */}
      <aside className="au-side" aria-label="Segurança e identidade OLHO">
        <img
          src={FOTOS.login.src}
          alt={FOTOS.login.alt}
          className="au-side-foto"
          width={960}
          height={1080}
        />
        <div className="au-side-sombra" aria-hidden="true" />

        <div className="au-side-inner">
          <div className="au-side-top">
            <button type="button" onClick={onVoltarHome} className="au-voltar-pill">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Voltar à página inicial</span>
            </button>
          </div>

          <div className="au-side-centro">
            <div className="au-side-logo-wrap" aria-hidden="true">
              <LogoOlho
                tamanho={56}
                corPrimaria="#FFFFFF"
                corTraco="#113821"
                corIris="#34D399"
              />
            </div>
            <strong className="au-wordmark">OLHO</strong>
            <p>Gestão Rural</p>
          </div>

          <div className="au-selo">
            <ShieldCheck size={20} aria-hidden="true" />
            <span>Conexão criptografada (AES-256) • Dados isolados por fazenda</span>
          </div>
        </div>
      </aside>

      {/* COLUNA DIREITA: Acesso limpo sem repetição de textos */}
      <main className="au-main">
        <div className="au-card">
          <header className="au-header">
            <h1>{tituloPrincipal}</h1>
            <p className="au-sub">{subtituloPrincipal}</p>
          </header>

          {mensagemErro ? (
            <div className="st-alert st-alert-danger" role="alert" aria-live="assertive">
              <span>{mensagemErro}</span>
            </div>
          ) : null}

          {modo === 'otp' ? (
            <div className="au-otp-flow">
              <form onSubmit={(e) => void handleConfirmarCodigo(e)} className="au-form">
                <div className="st-field">
                  <span className="st-field-rotulo" id="otp-grupo-rotulo">
                    Código de acesso (6 dígitos)
                  </span>
                  <div className="au-otp-caixas" role="group" aria-labelledby="otp-grupo-rotulo">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <input
                        key={i}
                        id={`otp-digito-${i}`}
                        name="otp_codigo_digito"
                        aria-labelledby="otp-grupo-rotulo"
                        aria-label={`Dígito ${i + 1} de 6`}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={i === 0 ? 'one-time-code' : 'off'}
                        maxLength={1}
                        value={codigoOtp[i] ?? ''}
                        onChange={(e) => atualizarDigitoOtp(i, e.target.value)}
                        onPaste={colarCodigoOtp}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !codigoOtp[i] && i > 0) {
                            otpRefs.current[i - 1]?.focus();
                          }
                        }}
                        className="au-otp-caixa tabular"
                      />
                    ))}
                  </div>
                </div>

                {otpPreviewDev ? (
                  <div className="st-alert st-alert-ok" role="status" aria-live="polite">
                    <span>
                      Código de demonstração preenchido:{' '}
                      <strong className="tabular">{otpPreviewDev}</strong>
                    </span>
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => void handleConfirmarCodigo()}
                  disabled={carregando || codigoOtp.replace(/\D/g, '').length !== 6}
                  className="au-btn-demo"
                  style={{
                    minHeight: '48px',
                    opacity: codigoOtp.replace(/\D/g, '').length === 6 ? 1 : 0.65,
                    cursor: codigoOtp.replace(/\D/g, '').length === 6 ? 'pointer' : 'not-allowed',
                    background: 'var(--st-forest)',
                    color: '#FFFFFF',
                  }}
                >
                  {carregando && codigoOtp.replace(/\D/g, '').length === 6
                    ? 'Validando código...'
                    : codigoOtp.replace(/\D/g, '').length === 6
                      ? 'Confirmar código e entrar'
                      : 'Digite os 6 dígitos para entrar'}
                </button>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    margin: '0.4rem 0',
                    color: 'var(--st-ink-muted)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}
                >
                  <span style={{ flex: 1, height: '1px', background: 'var(--st-border)' }} />
                  <span>ou se preferir testar</span>
                  <span style={{ flex: 1, height: '1px', background: 'var(--st-border)' }} />
                </div>

                <button
                  type="button"
                  onClick={() => void handleEntrarDemoComConsentimento()}
                  disabled={carregando}
                  className="au-btn-demo"
                  style={{
                    minHeight: '48px',
                    background: 'var(--st-surface-warm)',
                    border: '1.5px solid var(--st-border-strong)',
                    color: 'var(--st-ink)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <Tractor size={18} aria-hidden="true" style={{ color: 'var(--st-forest)' }} />
                  <span>{carregando ? 'Abrindo Fazenda...' : 'Abrir Fazenda Vida Nova (Demonstração)'}</span>
                </button>

                <div className="au-check-lgpd">
                  <input
                    id="aceite-lgpd-principal"
                    type="checkbox"
                    checked={aceitouTermosLgpd}
                    onChange={(e) => setAceitouTermosLgpd(e.target.checked)}
                  />
                  <label htmlFor="aceite-lgpd-principal">
                    Concordo com os termos de{' '}
                    <button type="button" onClick={onAbrirPrivacidade} className="st-link">
                      Privacidade e LGPD
                    </button>
                  </label>
                </div>
              </form>

              <div className="au-secondary-zone">
                {!mostrarInputIdentificador && !otpEnviado ? (
                  <button
                    type="button"
                    onClick={() => setMostrarInputIdentificador(true)}
                    className="au-quiet-link"
                  >
                    Receber código no meu WhatsApp ou e-mail
                  </button>
                ) : (
                  <form onSubmit={handlePedirCodigo} className="au-inline-send">
                    <label htmlFor="auth-identificador" className="st-sr-only">
                      E-mail ou celular com DDD
                    </label>
                    <input
                      id="auth-identificador"
                      type="text"
                      autoComplete="username"
                      value={identificador}
                      onChange={(e) => setIdentificador(e.target.value)}
                      placeholder="joao@fazenda.agro ou 63999887766"
                      className="st-input"
                    />
                    <button
                      type="submit"
                      disabled={enviandoOtp || carregando}
                      className="st-btn st-btn-ghost st-btn-sm"
                    >
                      {enviandoOtp ? 'Enviando...' : 'Enviar código'}
                    </button>
                  </form>
                )}

                <nav className="au-switcher" aria-label="Outras formas de acesso">
                  <button type="button" onClick={() => setModo('senha')} className="au-quiet-link">
                    <KeyRound size={14} aria-hidden="true" />
                    <span>E-mail e senha</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setModo('cadastro')}
                    className="au-quiet-link"
                  >
                    <span>Criar nova fazenda</span>
                  </button>
                </nav>
              </div>
            </div>
          ) : null}

          {modo === 'senha' ? (
            <form onSubmit={handleEntrarComSenha} className="au-form" noValidate>
              <div className="st-field">
                <label htmlFor="login-id">E-mail ou celular</label>
                <input
                  id="login-id"
                  type="text"
                  autoComplete="username"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  placeholder="joao@fazenda.agro"
                  className="st-input"
                  required
                />
              </div>

              <div className="st-field">
                <label htmlFor="login-senha">Senha</label>
                <div className="au-senha">
                  <input
                    id="login-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Sua senha"
                    className="st-input"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((v) => !v)}
                    className="st-icon-btn"
                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={carregando} className="au-btn-demo">
                {carregando ? 'Entrando...' : 'Entrar na fazenda'}
              </button>

              <div className="au-check-lgpd">
                <input
                  id="aceite-lgpd-senha"
                  type="checkbox"
                  checked={aceitouTermosLgpd}
                  onChange={(e) => setAceitouTermosLgpd(e.target.checked)}
                />
                <label htmlFor="aceite-lgpd-senha">
                  Concordo com os termos de{' '}
                  <button type="button" onClick={onAbrirPrivacidade} className="st-link">
                    Privacidade e LGPD
                  </button>
                </label>
              </div>

              <nav className="au-switcher" aria-label="Outras formas de acesso">
                <button type="button" onClick={() => setModo('otp')} className="au-quiet-link">
                  Voltar ao código de 6 dígitos
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setModo('cadastro')}
                  className="au-quiet-link"
                >
                  Criar nova fazenda
                </button>
              </nav>
            </form>
          ) : null}

          {modo === 'cadastro' ? (
            <form onSubmit={handleCadastrarFazenda} className="au-form" noValidate>
              <div className="st-field">
                <label htmlFor="cad-nome">Nome da fazenda ou propriedade</label>
                <input
                  id="cad-nome"
                  type="text"
                  value={nomePropriedade}
                  onChange={(e) => setNomePropriedade(e.target.value)}
                  placeholder="Ex.: Fazenda Santa Inês"
                  className="st-input"
                  required
                />
              </div>

              <div className="au-duas-colunas">
                <div className="st-field">
                  <label htmlFor="cad-uf">Estado (UF)</label>
                  <select
                    id="cad-uf"
                    value={uf}
                    onChange={(e) => setUf(e.target.value)}
                    className="st-input"
                  >
                    {UFS_BRASIL.map((sigla) => (
                      <option key={sigla} value={sigla}>
                        {sigla}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="st-field">
                  <label htmlFor="cad-municipio">Município</label>
                  <input
                    id="cad-municipio"
                    type="text"
                    value={municipio}
                    onChange={(e) => setMunicipio(e.target.value)}
                    placeholder="Ex.: Araguaína"
                    className="st-input"
                  />
                </div>
              </div>

              <fieldset className="st-fieldset">
                <legend>O que a fazenda produz?</legend>
                <div className="au-perfis">
                  {PERFIS.map((op) => {
                    const Icone = op.icone;
                    const ativo = perfil === op.valor;
                    return (
                      <button
                        key={op.valor}
                        type="button"
                        aria-pressed={ativo}
                        onClick={() => setPerfil(op.valor)}
                        className={`au-perfil ${ativo ? 'is-active' : ''}`}
                      >
                        <Icone size={20} />
                        <span>{op.titulo}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="st-fieldset">
                <legend>Divisão no Imposto de Renda (LCDPR)</legend>
                <div className="au-duas-colunas">
                  <button
                    type="button"
                    aria-pressed={tipoExploracao === 'individual'}
                    onClick={() => {
                      setTipoExploracao('individual');
                      setParticipacaoTitularPct('100');
                    }}
                    className={`au-perfil ${tipoExploracao === 'individual' ? 'is-active' : ''}`}
                  >
                    <span>100% em 1 CPF</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={tipoExploracao === 'condominio'}
                    onClick={() => {
                      setTipoExploracao('condominio');
                      if (participacaoTitularPct === '100') setParticipacaoTitularPct('50');
                    }}
                    className={`au-perfil ${tipoExploracao === 'condominio' ? 'is-active' : ''}`}
                  >
                    <span>Condomínio / Parceria</span>
                  </button>
                </div>

                {tipoExploracao === 'condominio' ? (
                  <div className="au-duas-colunas" style={{ marginTop: '0.75rem' }}>
                    <div className="st-field">
                      <label htmlFor="cad-pct">Sua parte (%)</label>
                      <input
                        id="cad-pct"
                        type="number"
                        min={1}
                        max={99}
                        value={participacaoTitularPct}
                        onChange={(e) => setParticipacaoTitularPct(e.target.value)}
                        className="st-input tabular"
                      />
                    </div>
                    <div className="st-field">
                      <label htmlFor="cad-socio">Nome do sócio</label>
                      <input
                        id="cad-socio"
                        type="text"
                        value={nomeSocio}
                        onChange={(e) => setNomeSocio(e.target.value)}
                        className="st-input"
                      />
                    </div>
                    <div className="st-field" style={{ gridColumn: '1 / -1' }}>
                      <label htmlFor="cad-cpf-socio">CPF do sócio (somente números)</label>
                      <input
                        id="cad-cpf-socio"
                        type="text"
                        inputMode="numeric"
                        value={cpfSocio}
                        onChange={(e) => setCpfSocio(e.target.value.replace(/\D/g, '').slice(0, 14))}
                        className="st-input tabular"
                      />
                    </div>
                  </div>
                ) : null}
              </fieldset>

              <div className="au-consentimento">
                <div className="st-check">
                  <input
                    id="cad-lgpd"
                    type="checkbox"
                    checked={aceitouTermosLgpd}
                    onChange={(e) => setAceitouTermosLgpd(e.target.checked)}
                    required
                  />
                  <label htmlFor="cad-lgpd">
                    Li e concordo com os{' '}
                    <button type="button" onClick={onAbrirPrivacidade} className="st-link">
                      Termos de Uso e Política de Privacidade (LGPD)
                    </button>
                    .
                  </label>
                </div>

                <div className="st-check">
                  <input
                    id="cad-avisos"
                    type="checkbox"
                    checked={aceitouComunicacoes}
                    onChange={(e) => setAceitouComunicacoes(e.target.checked)}
                  />
                  <label htmlFor="cad-avisos">
                    Quero receber alertas de vencimento do Certificado A1 e do prazo anual do LCDPR
                    (opcional).
                  </label>
                </div>
              </div>

              <button type="submit" disabled={carregando} className="au-btn-demo">
                {carregando ? 'Preparando fazenda...' : 'Criar e Abrir Minha Fazenda'}
              </button>

              <nav className="au-switcher" aria-label="Outras formas de acesso">
                <button type="button" onClick={() => setModo('otp')} className="au-quiet-link">
                  Voltar ao código de 6 dígitos
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => void handleEntrarDemoComConsentimento()}
                  className="au-quiet-link"
                >
                  Testar Fazenda Modelo
                </button>
              </nav>
            </form>
          ) : null}
        </div>
      </main>
    </div>
  );
}

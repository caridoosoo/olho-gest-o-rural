'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Beef,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
  Sprout,
  Tractor,
} from 'lucide-react';
import {
  AuthLoginComMfaSchema,
  type AuthSignUpRuralInput,
  AuthSignUpRuralSchema,
  type OnboardingCreateInput,
  type PerfilProdutivoFazenda,
  formatarCpfCnpjMascara,
  validarDocumentoCpfCnpj,
} from '@olho/shared';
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
  onSignUpRural?: (dados: AuthSignUpRuralInput) => Promise<void>;
  onSolicitarOtp: (identificador: string) => Promise<{ devOtpPreview?: string }>;
  onVerificarOtp: (input: {
    identificador: string;
    codigoOtp: string;
  }) => Promise<{ accessToken: string }>;
  onLoginSenha: (input: {
    identificador: string;
    senha: string;
    codigoTotp?: string;
  }) => Promise<{
    accessToken?: string;
    role?: 'user' | 'super_admin';
    jaRedirecionadoOuCarregado?: boolean;
    mfaRequired?: boolean;
    factorId?: string;
    message?: string;
  }>;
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
  modoInicial = 'senha',
  onConcluir,
  onSignUpRural,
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
  const [mfaDesafioAtivo, setMfaDesafioAtivo] = useState(false);
  const [codigoTotpLogin, setCodigoTotpLogin] = useState('');

  // Campos de Cadastro Funcional (Sign Up com Zod)
  const [nomeProdutor, setNomeProdutor] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [emailCadastro, setEmailCadastro] = useState('');
  const [senhaCadastro, setSenhaCadastro] = useState('');
  const [mostrarSenhaCadastro, setMostrarSenhaCadastro] = useState(false);
  const [nomePropriedade, setNomePropriedade] = useState('');
  const [municipio, setMunicipio] = useState('Araguaína');
  const [uf, setUf] = useState('TO');
  const [perfil, setPerfil] = useState<PerfilProdutivoFazenda>('misto');
  const [tipoExploracao, setTipoExploracao] = useState<'individual' | 'condominio'>('individual');
  const [participacaoTitularPct, setParticipacaoTitularPct] = useState('100');
  const [nomeSocio, setNomeSocio] = useState('Sócio Familiar 2');
  const [cpfSocio, setCpfSocio] = useState('52998224725');

  const [aceitouTermosLgpd, setAceitouTermosLgpd] = useState(true);
  const [allowSupportAccess, setAllowSupportAccess] = useState(true);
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
    const nomeFazendaFinal = criarFazendaModelo
      ? 'Fazenda Vida Nova'
      : nomePropriedade.trim() || 'Fazenda Boa Esperança';

    return {
      nomeTenant: nomeFazendaFinal,
      nomePropriedade: nomeFazendaFinal,
      municipio: criarFazendaModelo ? 'Araguaína' : municipio.trim() || undefined,
      uf: criarFazendaModelo ? 'TO' : uf,
      perfilProdutivo: criarFazendaModelo ? 'misto' : perfil,
      modoInterface: 'completo',
      criarFazendaModelo,
      cpfCnpjTitular: cpfCnpj.replace(/\D/g, '') || undefined,
      allowSupportAccess,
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
      await onConcluir(montarPayloadPadrao(false), accessToken);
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

    const validacao = AuthLoginComMfaSchema.safeParse({
      email: identificador.trim(),
      senha,
      codigoTotp: mfaDesafioAtivo ? codigoTotpLogin.replace(/\D/g, '') : undefined,
    });

    if (!validacao.success) {
      setErroLocal(
        validacao.error.issues[0]?.message ?? 'Verifique seu e-mail e sua senha para entrar.',
      );
      return;
    }

    try {
      const res = await onLoginSenha({
        identificador: validacao.data.email,
        senha: validacao.data.senha,
        codigoTotp: validacao.data.codigoTotp,
      });

      if (res.mfaRequired) {
        setMfaDesafioAtivo(true);
        return;
      }

      if (res.jaRedirecionadoOuCarregado) {
        gravarConsentimentoTitular();
        return;
      }

      if (res.accessToken) {
        gravarConsentimentoTitular();
        await onConcluir(montarPayloadPadrao(false), res.accessToken);
      }
    } catch (err) {
      setErroLocal(err instanceof Error ? err.message : 'Credenciais inválidas.');
    }
  }

  async function handleCadastrarFazenda(e: React.FormEvent) {
    e.preventDefault();
    setErroLocal(null);

    const pctTitular =
      tipoExploracao === 'individual'
        ? 100
        : Math.min(99, Math.max(1, Number(participacaoTitularPct) || 50));
    const pctSocio = Number((100 - pctTitular).toFixed(2));
    const ehEmailContaMestre =
      emailCadastro.trim().toLowerCase() === 'caduribeiro2002@gmail.com';

    const validacao = AuthSignUpRuralSchema.safeParse({
      nomeProdutor:
        nomeProdutor.trim() ||
        (ehEmailContaMestre ? 'Carlos Eduardo Cardoso de Oliveira' : ''),
      cpfCnpj: cpfCnpj.trim() || (ehEmailContaMestre ? '52998224725' : ''),
      nomePropriedade:
        nomePropriedade.trim() ||
        (ehEmailContaMestre ? 'Administração Central OLHO' : ''),
      email: emailCadastro,
      senha: senhaCadastro,
      uf,
      municipio: municipio.trim() || undefined,
      perfilProdutivo: perfil,
      tipoExploracao,
      participacaoTitularPct: pctTitular,
      participantesExploracao:
        tipoExploracao === 'condominio'
          ? [
              {
                cpfCnpj: cpfSocio,
                nomeRazaoSocial: nomeSocio.trim() || 'Sócio 2',
                tipoVinculo: 'condomino',
                percentual: pctSocio,
              },
            ]
          : [],
      aceitouTermosLgpd,
      allowSupportAccess,
      criarFazendaModelo: false,
    });

    if (!validacao.success) {
      const primeiraIssue = validacao.error.issues[0];
      setErroLocal(
        primeiraIssue?.message ?? 'Verifique os campos obrigatórios do cadastro da propriedade.',
      );
      return;
    }

    try {
      gravarConsentimentoTitular();
      if (onSignUpRural) {
        await onSignUpRural(validacao.data);
        return;
      }
      await onConcluir(montarPayloadPadrao(false));
    } catch (err) {
      setErroLocal(
        err instanceof Error ? err.message : 'Não foi possível concluir o cadastro agora.',
      );
    }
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

  const requisitosSenha = [
    { ok: senhaCadastro.length >= 8, rotulo: '8+ caracteres' },
    { ok: /[A-Z]/.test(senhaCadastro), rotulo: '1 maiúscula' },
    { ok: /[a-z]/.test(senhaCadastro), rotulo: '1 minúscula' },
    { ok: /[0-9]/.test(senhaCadastro), rotulo: '1 número' },
    { ok: /[^A-Za-z0-9]/.test(senhaCadastro), rotulo: '1 símbolo (@#!$)' },
  ];

  const docLimpo = cpfCnpj.replace(/\D/g, '');
  const docValido = docLimpo.length > 0 && validarDocumentoCpfCnpj(docLimpo);

  const mensagemErro = erroLocal ?? erro;

  const tituloPrincipal =
    modo === 'otp'
      ? 'Código de acesso rápido (6 dígitos)'
      : modo === 'senha'
        ? mfaDesafioAtivo
          ? 'Confirmação em 2 Etapas (2FA)'
          : 'Entrar na sua conta'
        : 'Criar nova conta (14 dias grátis)';

  const subtituloPrincipal =
    modo === 'otp'
      ? 'Use o código enviado ao seu celular ou abra a Fazenda Vida Nova para explorar o painel.'
      : modo === 'senha'
        ? mfaDesafioAtivo
          ? 'Abra o App Autenticador no celular (funciona mesmo sem sinal de operadora/SMS) e digite os 6 números.'
          : 'Acesso direto para proprietário titular, contador ou Painel da Conta Mestre.'
        : 'Sua fazenda começa 100% zerada e pronta para uso real, com 14 dias de avaliação completa.';

  return (
    <div className="au">
      {/* COLUNA ESQUERDA: Pôr do Sol no Pasto + Marca OLHO + Subtítulo Gestão Rural */}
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
            <span>Conexão criptografada (AES-256) • 2FA TOTP Offline • Dados isolados por fazenda</span>
          </div>
        </div>
      </aside>

      {/* COLUNA DIREITA */}
      <main className="au-main">
        <div className="au-card">
          {/* ABAS TÁTEIS PRINCIPAIS: ENTRAR NA CONTA vs CRIAR NOVA CONTA */}
          <div
            role="tablist"
            aria-label="Escolha entre entrar na conta ou criar nova conta"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              padding: '0.35rem',
              background: 'var(--st-surface-warm, #EFECE4)',
              border: '1.5px solid var(--st-border-strong, #C8C4B8)',
              borderRadius: '10px',
              marginBottom: '1.25rem',
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={modo === 'senha' || modo === 'otp'}
              onClick={() => {
                setErroLocal(null);
                setMfaDesafioAtivo(false);
                setModo('senha');
              }}
              style={{
                minHeight: '50px',
                borderRadius: '7px',
                border:
                  modo === 'senha' || modo === 'otp'
                    ? '1.5px solid var(--st-forest, #1B5E20)'
                    : '1.5px solid transparent',
                background:
                  modo === 'senha' || modo === 'otp'
                    ? 'var(--st-forest, #1B5E20)'
                    : 'transparent',
                color:
                  modo === 'senha' || modo === 'otp'
                    ? '#FFFFFF'
                    : 'var(--st-ink, #161A16)',
                fontWeight: 800,
                fontSize: '0.95rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
              }}
            >
              <KeyRound size={17} aria-hidden="true" />
              <span>Entrar na Conta</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={modo === 'cadastro'}
              onClick={() => {
                setErroLocal(null);
                setMfaDesafioAtivo(false);
                setModo('cadastro');
              }}
              style={{
                minHeight: '50px',
                borderRadius: '7px',
                border:
                  modo === 'cadastro'
                    ? '1.5px solid var(--st-forest, #1B5E20)'
                    : '1.5px solid transparent',
                background:
                  modo === 'cadastro'
                    ? 'var(--st-forest, #1B5E20)'
                    : 'transparent',
                color:
                  modo === 'cadastro'
                    ? '#FFFFFF'
                    : 'var(--st-ink, #161A16)',
                fontWeight: 800,
                fontSize: '0.95rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
              }}
            >
              <Tractor size={17} aria-hidden="true" />
              <span>Criar Nova Conta</span>
            </button>
          </div>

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
                    minHeight: '52px',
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
                    minHeight: '52px',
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
                  <span>
                    {carregando ? 'Abrindo Fazenda...' : 'Abrir Fazenda Vida Nova (Demonstração)'}
                  </span>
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
                  <button
                    type="button"
                    onClick={() => {
                      setErroLocal(null);
                      setMfaDesafioAtivo(false);
                      setModo('senha');
                    }}
                    className="au-quiet-link"
                  >
                    <KeyRound size={14} aria-hidden="true" />
                    <span>E-mail e senha</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setErroLocal(null);
                      setModo('cadastro');
                    }}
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
              {!mfaDesafioAtivo ? (
                <>
                  <div className="st-field">
                    <label htmlFor="login-id">E-mail cadastrado</label>
                    <input
                      id="login-id"
                      type="email"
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
                </>
              ) : (
                <div className="st-conta" style={{ display: 'grid', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Smartphone size={20} color="#1B5E20" aria-hidden="true" />
                    <strong>Autenticador 2FA (TOTP Offline)</strong>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)', margin: 0 }}>
                    Sua conta está protegida com verificação em duas etapas. Digite os 6 dígitos do
                    Google Authenticator, Authy ou Microsoft Authenticator:
                  </p>
                  <div className="st-field">
                    <label htmlFor="login-totp-code">Código de 6 dígitos do autenticador</label>
                    <input
                      id="login-totp-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={codigoTotpLogin}
                      onChange={(e) =>
                        setCodigoTotpLogin(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="000000"
                      className="st-input tabular"
                      style={{ fontSize: '1.25rem', letterSpacing: '0.2em', fontWeight: 700 }}
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={carregando}
                className="au-btn-demo"
                style={{ minHeight: '52px' }}
              >
                {carregando
                  ? 'Autenticando...'
                  : mfaDesafioAtivo
                    ? 'Confirmar 2FA e Entrar'
                    : identificador.trim().toLowerCase() === 'caduribeiro2002@gmail.com'
                      ? 'Entrar no Painel da Conta Mestre (/admin)'
                      : 'Entrar na minha conta'}
              </button>

              {!mfaDesafioAtivo ? (
                <button
                  type="button"
                  onClick={() => {
                    setErroLocal(null);
                    setMfaDesafioAtivo(false);
                    setModo('cadastro');
                  }}
                  disabled={carregando}
                  className="au-btn-demo"
                  style={{
                    minHeight: '50px',
                    background: 'var(--st-surface-warm)',
                    border: '1.5px solid var(--st-border-strong)',
                    color: 'var(--st-ink)',
                    fontWeight: 700,
                  }}
                >
                  Criar Nova Conta (Fazenda Zerada • 14 Dias Grátis)
                </button>
              ) : null}

              {mfaDesafioAtivo ? (
                <button
                  type="button"
                  onClick={() => {
                    setMfaDesafioAtivo(false);
                    setCodigoTotpLogin('');
                  }}
                  className="st-btn st-btn-ghost st-btn-block"
                >
                  Voltar para e-mail e senha
                </button>
              ) : null}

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
                <button
                  type="button"
                  onClick={() => {
                    setErroLocal(null);
                    setMfaDesafioAtivo(false);
                    setModo('otp');
                  }}
                  className="au-quiet-link"
                >
                  Entrar com código de 6 dígitos
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => void handleEntrarDemoComConsentimento()}
                  className="au-quiet-link"
                >
                  Testar Fazenda Modelo (Demonstração)
                </button>
              </nav>
            </form>
          ) : null}

          {modo === 'cadastro' ? (
            <form onSubmit={handleCadastrarFazenda} className="au-form" noValidate>
              <div className="au-duas-colunas">
                <div className="st-field">
                  <label htmlFor="cad-produtor">Seu nome completo</label>
                  <input
                    id="cad-produtor"
                    type="text"
                    autoComplete="name"
                    value={nomeProdutor}
                    onChange={(e) => setNomeProdutor(e.target.value)}
                    placeholder="Ex.: João Batista Ribeiro"
                    className="st-input"
                    required
                  />
                </div>

                <div className="st-field">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <label htmlFor="cad-cpf-cnpj">CPF ou CNPJ do titular</label>
                    <button
                      type="button"
                      onClick={() => setCpfCnpj(formatarCpfCnpjMascara('52998224725'))}
                      className="au-quiet-link"
                      style={{ fontSize: '0.75rem' }}
                      title="Preenche um CPF matematicamente válido para teste rápido"
                    >
                      Usar CPF exemplo
                    </button>
                  </div>
                  <input
                    id="cad-cpf-cnpj"
                    type="text"
                    inputMode="numeric"
                    value={cpfCnpj}
                    onChange={(e) => setCpfCnpj(formatarCpfCnpjMascara(e.target.value))}
                    placeholder="000.000.000-00 ou 00.000.000/0000-00"
                    className="st-input tabular"
                    required
                  />
                  {docLimpo.length > 0 ? (
                    <small
                      className="tabular"
                      style={{
                        color: docValido ? '#15803D' : '#B45309',
                        fontWeight: 600,
                        fontSize: '0.76rem',
                      }}
                    >
                      {docValido
                        ? `✓ ${docLimpo.length === 11 ? 'CPF' : 'CNPJ'} validado (dígitos verificadores OK)`
                        : 'Digite os 11 dígitos do CPF ou 14 do CNPJ'}
                    </small>
                  ) : null}
                </div>
              </div>

              <div className="st-field">
                <label htmlFor="cad-nome">Nome da propriedade rural</label>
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
                  <label htmlFor="cad-email">E-mail de acesso</label>
                  <input
                    id="cad-email"
                    type="email"
                    autoComplete="email"
                    value={emailCadastro}
                    onChange={(e) => setEmailCadastro(e.target.value)}
                    placeholder="produtor@fazenda.com.br"
                    className="st-input"
                    required
                  />
                </div>

                <div className="st-field">
                  <label htmlFor="cad-senha-forte">Senha forte</label>
                  <div className="au-senha">
                    <input
                      id="cad-senha-forte"
                      type={mostrarSenhaCadastro ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={senhaCadastro}
                      onChange={(e) => setSenhaCadastro(e.target.value)}
                      placeholder="Mín. 8 dígitos (Ex.: Agro@2026)"
                      className="st-input"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarSenhaCadastro((v) => !v)}
                      className="st-icon-btn"
                      aria-label={mostrarSenhaCadastro ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {mostrarSenhaCadastro ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Indicador tátil de força da senha */}
              <div
                aria-label="Requisitos de segurança da senha"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                  padding: '0.5rem 0.65rem',
                  background: 'var(--st-surface-warm)',
                  border: '1px solid var(--st-border)',
                  borderRadius: '6px',
                }}
              >
                {requisitosSenha.map((req) => (
                  <span
                    key={req.rotulo}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px',
                      background: req.ok ? '#DCFCE7' : '#F3F2EC',
                      color: req.ok ? '#166534' : '#444C44',
                      border: `1px solid ${req.ok ? '#86EFAC' : '#DCD9CE'}`,
                    }}
                  >
                    {req.ok ? <Check size={12} aria-hidden="true" /> : <Lock size={11} aria-hidden="true" />}
                    <span>{req.rotulo}</span>
                  </span>
                ))}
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
                    id="cad-suporte-lgpd"
                    type="checkbox"
                    checked={allowSupportAccess}
                    onChange={(e) => setAllowSupportAccess(e.target.checked)}
                  />
                  <label htmlFor="cad-suporte-lgpd">
                    Autorizo suporte técnico assistido mediante registro auditado (revogável a
                    qualquer momento na gaveta LGPD).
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

              <button
                type="submit"
                disabled={carregando}
                className="au-btn-demo"
                style={{ minHeight: '54px' }}
              >
                {carregando
                  ? 'Preparando fazenda e período gratuito...'
                  : 'Criar Minha Fazenda (14 Dias Grátis)'}
              </button>

              <nav className="au-switcher" aria-label="Outras formas de acesso">
                <button
                  type="button"
                  onClick={() => {
                    setErroLocal(null);
                    setModo('senha');
                  }}
                  className="au-quiet-link"
                >
                  Já tenho conta (Entrar)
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

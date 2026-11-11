'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  Smartphone,
  Sprout,
  Tractor,
  Users,
} from 'lucide-react';
import type {
  AuthLoginSenhaInput,
  AuthVerificarOtpInput,
  OnboardingCreateInput,
  PerfilProdutivoFazenda,
} from '@olho/shared';
import { ModalVitrineComercial } from './ModalVitrineComercial';

const UFS_BRASIL = [
  'TO', 'MT', 'GO', 'MS', 'PA', 'MG', 'BA', 'SP', 'PR', 'RS', 'MA', 'RO', 'PI', 'SC',
] as const;

type ModoAcessoCampo = 'rapido_fazenda' | 'codigo_otp' | 'email_senha';

interface OnboardingRuralProps {
  carregando: boolean;
  erro: string | null;
  onConcluir: (dados: OnboardingCreateInput, tokenJaAutenticado?: string) => Promise<void>;
  onSolicitarOtp: (identificador: string) => Promise<{
    desafioEnviado: boolean;
    expiraEmSegundos: number;
    devOtpPreview?: string;
  }>;
  onVerificarOtp: (input: AuthVerificarOtpInput) => Promise<{ accessToken: string }>;
  onLoginSenha: (input: AuthLoginSenhaInput) => Promise<{ accessToken: string }>;
}

export function OnboardingRural({
  carregando,
  erro,
  onConcluir,
  onSolicitarOtp,
  onVerificarOtp,
  onLoginSenha,
}: OnboardingRuralProps) {
  const [modoAcesso, setModoAcesso] = useState<ModoAcessoCampo>('rapido_fazenda');
  const [tokenAutenticado, setTokenAutenticado] = useState<string | null>(null);
  const [identidadeLogada, setIdentidadeLogada] = useState<string | null>(null);

  // Dados da Fazenda
  const [nomePropriedade, setNomePropriedade] = useState('Fazenda Vida Nova');
  const [municipio, setMunicipio] = useState('Araguaína');
  const [uf, setUf] = useState('TO');
  const [perfilProdutivo, setPerfilProdutivo] = useState<PerfilProdutivoFazenda>('pecuaria');
  const [criarFazendaModelo, setCriarFazendaModelo] = useState(true);
  const [emParceriaCondominio, setEmParceriaCondominio] = useState(false);
  const [cpfParceiro, setCpfParceiro] = useState('55566677788');
  const [nomeParceiro, setNomeParceiro] = useState('Sócio / Parceiro Agrícola');

  // Login OTP 6 dígitos
  const [identificadorOtp, setIdentificadorOtp] = useState('produtor@fazenda.agro');
  const [codigoOtp, setCodigoOtp] = useState('');
  const [otpEnviado, setOtpEnviado] = useState(false);
  const [otpPreviewLocal, setOtpPreviewLocal] = useState<string | null>(null);
  const [processandoAuth, setProcessandoAuth] = useState(false);
  const [erroAuthLocal, setErroAuthLocal] = useState<string | null>(null);

  // Login E-mail + Senha com botão Mostrar/Ocultar
  const [emailSenha, setEmailSenha] = useState('produtor@fazenda.agro');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [nomeProdutorCadastro, setNomeProdutorCadastro] = useState('Produtor Rural');
  const [vitrineAberta, setVitrineAberta] = useState(false);

  async function handleSubmitFazenda(e: React.FormEvent) {
    e.preventDefault();
    await onConcluir(
      {
        nomeTenant: nomePropriedade.trim(),
        nomePropriedade: nomePropriedade.trim(),
        municipio: municipio.trim() || undefined,
        uf,
        perfilProdutivo,
        modoInterface: 'essencial',
        criarFazendaModelo,
        tipoExploracao: emParceriaCondominio ? 'parceria' : 'individual',
        participacaoTitularPct: emParceriaCondominio ? 70 : 100,
        participantesExploracao: emParceriaCondominio
          ? [
              {
                cpfCnpj: cpfParceiro.replace(/\D/g, '').padEnd(11, '0').slice(0, 14),
                nomeRazaoSocial: nomeParceiro.trim() || 'Parceiro Rural',
                tipoVinculo: 'parceiro_outorgante',
                percentual: 30,
              },
            ]
          : [],
      },
      tokenAutenticado ?? undefined,
    );
  }

  async function handlePedirCodigoOtp(e: React.FormEvent) {
    e.preventDefault();
    setErroAuthLocal(null);
    setProcessandoAuth(true);
    try {
      const res = await onSolicitarOtp(identificadorOtp.trim());
      setOtpEnviado(true);
      setOtpPreviewLocal(res.devOtpPreview ?? null);
    } catch (err) {
      setErroAuthLocal(err instanceof Error ? err.message : 'Falha ao enviar código de 6 dígitos.');
    } finally {
      setProcessandoAuth(false);
    }
  }

  async function handleConfirmarCodigoOtp(e: React.FormEvent) {
    e.preventDefault();
    setErroAuthLocal(null);
    setProcessandoAuth(true);
    try {
      const res = await onVerificarOtp({
        identificador: identificadorOtp.trim(),
        codigoOtp: codigoOtp.trim(),
      });
      setTokenAutenticado(res.accessToken);
      setIdentidadeLogada(identificadorOtp.trim());
      setModoAcesso('rapido_fazenda');
    } catch (err) {
      setErroAuthLocal(err instanceof Error ? err.message : 'Código de 6 dígitos incorreto.');
    } finally {
      setProcessandoAuth(false);
    }
  }

  async function handleEntrarComSenha(e: React.FormEvent) {
    e.preventDefault();
    setErroAuthLocal(null);
    setProcessandoAuth(true);
    try {
      const res = await onLoginSenha({
        email: emailSenha.trim(),
        senha,
        nomeProdutor: nomeProdutorCadastro.trim() || undefined,
      });
      setTokenAutenticado(res.accessToken);
      setIdentidadeLogada(emailSenha.trim());
      setModoAcesso('rapido_fazenda');
    } catch (err) {
      setErroAuthLocal(err instanceof Error ? err.message : 'Falha na autenticação por senha.');
    } finally {
      setProcessandoAuth(false);
    }
  }

  return (
    <main id="main-content" className="olho-shell" style={{ paddingBottom: '2.5rem' }}>
      <header className="instrument-header">
        <div>
          <strong style={{ fontSize: '1.15rem', letterSpacing: '-0.01em' }}>
            OLHO — Gestão Rural
          </strong>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Caixa rural, notas automáticas, rebanho ADAPEC e livro caixa LCDPR
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setVitrineAberta(true)}
            className="btn-tactile btn-secondary"
            style={{ minHeight: '48px', padding: '0.4rem 0.85rem', fontSize: '0.86rem' }}
          >
            <HelpCircle size={17} aria-hidden="true" />
            <span>Por que o OLHO?</span>
          </button>
          <span className="semaforo-badge semaforo-sincronizado">
            {identidadeLogada ? `Conectado: ${identidadeLogada}` : 'Pronto p/ Campo'}
          </span>
        </div>
      </header>

      <section className="olho-card-hero">
        <h1 style={{ margin: '0 0 0.45rem 0', fontSize: '1.55rem', lineHeight: 1.2 }}>
          Entre sem burocracia no curral ou no escritório
        </h1>
        <p style={{ margin: '0 0 1rem 0', color: 'var(--text-secondary)', fontSize: '0.98rem' }}>
          Escolha abrir uma Fazenda Modelo agora mesmo, entrar com código numérico de 6 dígitos
          (sem decorar senha) ou usar seu e-mail e senha:
        </p>

        <div className="grid-3-responsive" role="tablist" aria-label="Forma de entrada no campo">
          <button
            type="button"
            role="tab"
            aria-selected={modoAcesso === 'rapido_fazenda'}
            onClick={() => setModoAcesso('rapido_fazenda')}
            className={`btn-tactile ${
              modoAcesso === 'rapido_fazenda' ? 'btn-secondary-selected' : 'btn-secondary'
            }`}
          >
            <Tractor size={19} aria-hidden="true" />
            <span>Abrir Fazenda</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={modoAcesso === 'codigo_otp'}
            onClick={() => setModoAcesso('codigo_otp')}
            className={`btn-tactile ${
              modoAcesso === 'codigo_otp' ? 'btn-secondary-selected' : 'btn-secondary'
            }`}
          >
            <Smartphone size={19} aria-hidden="true" />
            <span>Código 6 Dígitos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={modoAcesso === 'email_senha'}
            onClick={() => setModoAcesso('email_senha')}
            className={`btn-tactile ${
              modoAcesso === 'email_senha' ? 'btn-secondary-selected' : 'btn-secondary'
            }`}
          >
            <KeyRound size={19} aria-hidden="true" />
            <span>E-mail e Senha</span>
          </button>
        </div>
      </section>

      {modoAcesso === 'codigo_otp' ? (
        <section className="olho-card" aria-label="Acesso por Código de 6 Dígitos">
          <h2 style={{ margin: '0 0 0.35rem 0', fontSize: '1.2rem' }}>
            Entrar com Código de 6 Números (OTP)
          </h2>
          <p style={{ margin: '0 0 1rem 0', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Ideal para teclado grande no celular: enviamos 6 números para seu e-mail ou WhatsApp.
          </p>

          {!otpEnviado ? (
            <form onSubmit={handlePedirCodigoOtp} style={{ display: 'grid', gap: '0.95rem' }}>
              <div>
                <label htmlFor="otp-identificador" className="field-label">
                  Seu E-mail ou Celular com DDD
                </label>
                <input
                  id="otp-identificador"
                  type="text"
                  required
                  value={identificadorOtp}
                  onChange={(e) => setIdentificadorOtp(e.target.value)}
                  className="input-tactile"
                  placeholder="Ex.: joao@fazenda.agro ou 63999887766"
                />
              </div>

              {erroAuthLocal ? (
                <div className="olho-card-danger" role="alert">
                  {erroAuthLocal}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={processandoAuth}
                className="btn-tactile btn-primary"
              >
                <Smartphone size={19} aria-hidden="true" />
                <span>{processandoAuth ? 'Enviando código...' : 'Receber Código de 6 Dígitos'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmarCodigoOtp} style={{ display: 'grid', gap: '0.95rem' }}>
              {otpPreviewLocal ? (
                <div
                  className="olho-card-ochre"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong style={{ display: 'block' }}>
                      Simulador de Campo (Código recebido):{' '}
                      <span className="tabular">{otpPreviewLocal}</span>
                    </strong>
                    <span style={{ fontSize: '0.86rem' }}>
                      Toque ao lado para preencher os 6 dígitos automaticamente.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCodigoOtp(otpPreviewLocal)}
                    className="btn-tactile btn-secondary"
                  >
                    Usar {otpPreviewLocal}
                  </button>
                </div>
              ) : null}

              <div>
                <label htmlFor="otp-digitos" className="field-label">
                  Digite os 6 números enviados para {identificadorOtp}
                </label>
                <input
                  id="otp-digitos"
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={codigoOtp}
                  onChange={(e) => setCodigoOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-tactile otp-code-input"
                  placeholder="000000"
                />
              </div>

              {erroAuthLocal ? (
                <div className="olho-card-danger" role="alert">
                  {erroAuthLocal}
                </div>
              ) : null}

              <div className="grid-2-responsive">
                <button
                  type="button"
                  onClick={() => {
                    setOtpEnviado(false);
                    setCodigoOtp('');
                  }}
                  className="btn-tactile btn-secondary"
                >
                  Trocar E-mail / Número
                </button>
                <button
                  type="submit"
                  disabled={processandoAuth || codigoOtp.length !== 6}
                  className="btn-tactile btn-primary"
                >
                  <CheckCircle2 size={19} aria-hidden="true" />
                  <span>{processandoAuth ? 'Validando...' : 'Validar 6 Dígitos'}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      ) : null}

      {modoAcesso === 'email_senha' ? (
        <section className="olho-card" aria-label="Acesso com E-mail e Senha">
          <h2 style={{ margin: '0 0 0.35rem 0', fontSize: '1.2rem' }}>
            Entrar ou Criar Acesso com Senha
          </h2>
          <p style={{ margin: '0 0 1rem 0', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Use o botão <strong>Mostrar Senha</strong> para conferir cada letra sob a luz do sol.
          </p>

          <form onSubmit={handleEntrarComSenha} style={{ display: 'grid', gap: '0.95rem' }}>
            <div>
              <label htmlFor="auth-nome" className="field-label">
                Seu Nome (para primeiro acesso)
              </label>
              <input
                id="auth-nome"
                type="text"
                value={nomeProdutorCadastro}
                onChange={(e) => setNomeProdutorCadastro(e.target.value)}
                className="input-tactile"
                placeholder="Ex.: Seu João Batista"
              />
            </div>

            <div>
              <label htmlFor="auth-email" className="field-label">
                E-mail de Acesso
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={emailSenha}
                onChange={(e) => setEmailSenha(e.target.value)}
                className="input-tactile"
                placeholder="seu.nome@fazenda.agro"
              />
            </div>

            <div>
              <label htmlFor="auth-senha" className="field-label">
                Senha (mínimo 6 caracteres)
              </label>
              <div style={{ display: 'flex', gap: '0.55rem' }}>
                <input
                  id="auth-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="input-tactile"
                  placeholder="Digite sua senha"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  className="btn-tactile btn-secondary"
                  style={{ minWidth: '150px' }}
                  aria-label={mostrarSenha ? 'Ocultar senha digitada' : 'Mostrar senha digitada'}
                >
                  {mostrarSenha ? (
                    <EyeOff size={19} aria-hidden="true" />
                  ) : (
                    <Eye size={19} aria-hidden="true" />
                  )}
                  <span>{mostrarSenha ? 'Ocultar' : 'Ver Senha'}</span>
                </button>
              </div>
            </div>

            {erroAuthLocal ? (
              <div className="olho-card-danger" role="alert">
                {erroAuthLocal}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={processandoAuth}
              className="btn-tactile btn-primary"
            >
              <Lock size={19} aria-hidden="true" />
              <span>{processandoAuth ? 'Autenticando...' : 'Autenticar e Configurar Fazenda'}</span>
            </button>
          </form>
        </section>
      ) : null}

      {modoAcesso === 'rapido_fazenda' ? (
        <form
          onSubmit={handleSubmitFazenda}
          className="olho-card"
          style={{ display: 'grid', gap: '1.1rem' }}
        >
          <div>
            <label htmlFor="nome-fazenda" className="field-label">
              1. Qual é o nome da fazenda?
            </label>
            <input
              id="nome-fazenda"
              type="text"
              required
              minLength={2}
              value={nomePropriedade}
              onChange={(e) => setNomePropriedade(e.target.value)}
              className="input-tactile"
              placeholder="Ex.: Fazenda Boa Esperança"
            />
          </div>

          <div className="grid-2">
            <div>
              <label htmlFor="uf-fazenda" className="field-label">
                Estado (UF)
              </label>
              <select
                id="uf-fazenda"
                value={uf}
                onChange={(e) => setUf(e.target.value)}
                className="input-tactile"
              >
                {UFS_BRASIL.map((sigla) => (
                  <option key={sigla} value={sigla}>
                    {sigla}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="municipio-fazenda" className="field-label">
                Município
              </label>
              <input
                id="municipio-fazenda"
                type="text"
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                className="input-tactile"
                placeholder="Ex.: Araguaína"
              />
            </div>
          </div>

          <div>
            <span className="field-label">2. O que a fazenda produz hoje?</span>
            <div className="grid-3">
              <button
                type="button"
                onClick={() => setPerfilProdutivo('pecuaria')}
                className={`btn-tactile ${
                  perfilProdutivo === 'pecuaria' ? 'btn-secondary-selected' : 'btn-secondary'
                }`}
                style={{ flexDirection: 'column', padding: '0.75rem 0.5rem', minHeight: '76px' }}
              >
                <CheckCircle2 size={20} aria-hidden="true" />
                <span>Pecuária</span>
              </button>
              <button
                type="button"
                onClick={() => setPerfilProdutivo('lavoura')}
                className={`btn-tactile ${
                  perfilProdutivo === 'lavoura' ? 'btn-secondary-selected' : 'btn-secondary'
                }`}
                style={{ flexDirection: 'column', padding: '0.75rem 0.5rem', minHeight: '76px' }}
              >
                <Sprout size={20} aria-hidden="true" />
                <span>Lavoura</span>
              </button>
              <button
                type="button"
                onClick={() => setPerfilProdutivo('misto')}
                className={`btn-tactile ${
                  perfilProdutivo === 'misto' ? 'btn-secondary-selected' : 'btn-secondary'
                }`}
                style={{ flexDirection: 'column', padding: '0.75rem 0.5rem', minHeight: '76px' }}
              >
                <Tractor size={20} aria-hidden="true" />
                <span>Misto / ILP</span>
              </button>
            </div>
          </div>

          <div
            style={{
              paddingTop: '0.85rem',
              borderTop: '1px solid var(--border-subtle)',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
                cursor: 'pointer',
                fontWeight: 700,
                minHeight: '44px',
              }}
            >
              <input
                id="chk-parceria-lcdpr"
                aria-label="Exploração em Parceria ou Condomínio Familiar"
                type="checkbox"
                checked={emParceriaCondominio}
                onChange={(e) => setEmParceriaCondominio(e.target.checked)}
                style={{ width: '24px', height: '24px', accentColor: '#1B5E20' }}
              />
              <Users size={19} aria-hidden="true" />
              <span>Exploração em Parceria ou Condomínio Familiar (Bloco 0045 LCDPR: 70% / 30%)</span>
            </label>

            {emParceriaCondominio ? (
              <div className="grid-2-responsive">
                <div>
                  <label htmlFor="parceiro-nome" className="field-label">
                    Nome do Sócio / Parceiro (30%)
                  </label>
                  <input
                    id="parceiro-nome"
                    type="text"
                    value={nomeParceiro}
                    onChange={(e) => setNomeParceiro(e.target.value)}
                    className="input-tactile"
                  />
                </div>
                <div>
                  <label htmlFor="parceiro-doc" className="field-label">
                    CPF ou CNPJ do Parceiro
                  </label>
                  <input
                    id="parceiro-doc"
                    type="text"
                    inputMode="numeric"
                    value={cpfParceiro}
                    onChange={(e) => setCpfParceiro(e.target.value)}
                    className="input-tactile tabular"
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div
            className="olho-card-ochre"
            style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: '1rem',
              }}
            >
              <input
                id="chk-fazenda-modelo"
                aria-label="Iniciar com Fazenda Modelo pronta para testar"
                type="checkbox"
                checked={criarFazendaModelo}
                onChange={(e) => setCriarFazendaModelo(e.target.checked)}
                style={{ width: '24px', height: '24px', accentColor: '#1B5E20' }}
              />
              <span>Iniciar com Fazenda Modelo pronta para testar em 1 toque (Recomendado)</span>
            </label>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              Já carrega saldo no Banco e no Vaqueiro, cadastra{' '}
              <strong>{perfilProdutivo === 'lavoura' ? 'Talhão Sede 01' : 'Pasto Mombaça 01'}</strong>{' '}
              + <strong>Trator MF 292</strong>, rebanho com divergência na ADAPEC e{' '}
              <strong>2 Notas Fiscais (Sal Mineral e Diesel S10)</strong>. Você zera tudo com 1
              clique quando quiser usar pra valer.
            </p>
          </div>

          {erro ? (
            <div className="olho-card-danger" role="alert">
              <strong>Atenção:</strong> {erro}
            </div>
          ) : null}

          <button type="submit" disabled={carregando} className="btn-tactile btn-primary">
            {carregando ? 'Abrindo sua fazenda...' : 'Entrar na Fazenda Agora'}
          </button>
        </form>
      ) : null}

      <ModalVitrineComercial
        aberto={vitrineAberta}
        onFechar={() => setVitrineAberta(false)}
        acaoPrimariaTexto="Testar Fazenda Modelo em 1 Toque Agora"
        onAcaoPrimaria={() => {
          setCriarFazendaModelo(true);
          setModoAcesso('rapido_fazenda');
        }}
      />
    </main>
  );
}

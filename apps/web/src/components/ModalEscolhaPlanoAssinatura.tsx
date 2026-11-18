'use client';

import React from 'react';
import { Check, CreditCard, ShieldCheck, Sparkles, Tractor, X } from 'lucide-react';
import type { PlanoAssinatura } from '@olho/shared';
import { LogoOlho } from './brand/LogoOlho';

export interface ModalEscolhaPlanoAssinaturaProps {
  aberto: boolean;
  onFechar: () => void;
  onSelecionarPlano: (plano: PlanoAssinatura) => Promise<void>;
  carregando: boolean;
  diasRestantesTrial?: number;
  planoAtual?: PlanoAssinatura | string;
}

export function ModalEscolhaPlanoAssinatura({
  aberto,
  onFechar,
  onSelecionarPlano,
  carregando,
  diasRestantesTrial = 14,
  planoAtual = 'essencial',
}: ModalEscolhaPlanoAssinaturaProps) {
  if (!aberto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-planos-titulo"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 18, 0.75)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        overflowY: 'auto',
      }}
    >
      <div
        className="st-panel"
        style={{
          maxWidth: '860px',
          width: '100%',
          background: '#FFFFFF',
          borderRadius: '12px',
          border: '2px solid #161A16',
          boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
          padding: '1.75rem',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onFechar}
          disabled={carregando}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: '0.5rem',
            color: '#444C44',
          }}
          aria-label="Fechar janela de planos"
        >
          <X size={22} />
        </button>

        <header style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
            <LogoOlho tamanho={40} corPrimaria="#1B5E20" corTraco="#161A16" corIris="#34D399" />
          </div>
          <h2 id="modal-planos-titulo" style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0 0 0.35rem 0' }}>
            Escolha o Plano Ideal para a Sua Propriedade
          </h2>
          <p style={{ color: '#444C44', fontSize: '0.92rem', margin: 0 }}>
            {diasRestantesTrial > 0 ? (
              <span>
                Você tem <strong>{diasRestantesTrial} dia(s) gratuitos de avaliação</strong>. A cobrança no Mercado Pago só inicia após o término do período de teste.
              </span>
            ) : (
              <span>Ative sua assinatura oficial via Mercado Pago para liberar todos os recursos operacionais e fiscais.</span>
            )}
          </p>
        </header>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.25rem',
            marginBottom: '1.5rem',
          }}
        >
          {/* PLANO 1: ESSENCIAL */}
          <article
            style={{
              border: planoAtual === 'essencial' ? '2.5px solid #1B5E20' : '1.5px solid #DCD9CE',
              borderRadius: '10px',
              padding: '1.5rem',
              background: '#FAFAF7',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#161A16' }}>
                    Plano Essencial
                  </h3>
                  <small style={{ color: '#667066', fontWeight: 600 }}>Pequenas e médias fazendas</small>
                </div>
              </div>

              <div style={{ margin: '1rem 0' }}>
                <span style={{ fontSize: '2rem', fontWeight: 900, color: '#161A16' }} className="tabular">
                  R$ 59,00
                </span>
                <span style={{ color: '#667066', fontSize: '0.85rem' }}> / mês</span>
              </div>

              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.25rem 0', display: 'grid', gap: '0.65rem' }}>
                {[
                  '14 Dias Grátis de Avaliação',
                  'Recebimento Automático de NF-e (SEFAZ)',
                  'Lançamento por Áudio e Foto de Recibo',
                  'Livro-Caixa e Gestão de Galpão de Insumos',
                  'Espelho do Rebanho vs. ADAPEC',
                  'Conciliação Bancária OFX (Sicredi, BB, Sicoob)',
                  'Backup e Fila Offline no Campo',
                ].map((item) => (
                  <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', color: '#161A16' }}>
                    <Check size={16} color="#15803D" strokeWidth={2.5} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              disabled={carregando}
              onClick={() => onSelecionarPlano('essencial')}
              style={{
                minHeight: '48px',
                width: '100%',
                background: '#FFFFFF',
                color: '#1B5E20',
                border: '2px solid #1B5E20',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.95rem',
                cursor: carregando ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <CreditCard size={17} />
              <span>{carregando ? 'Preparando Checkout...' : 'Assinar Plano Essencial'}</span>
            </button>
          </article>

          {/* PLANO 2: GESTÃO COMPLETA */}
          <article
            style={{
              border: '2.5px solid #1B5E20',
              borderRadius: '10px',
              padding: '1.5rem',
              background: '#F4FBF7',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              boxShadow: '0 4px 14px rgba(27, 94, 32, 0.12)',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: '-12px',
                right: '16px',
                background: '#1B5E20',
                color: '#FFFFFF',
                fontSize: '0.75rem',
                fontWeight: 800,
                padding: '0.2rem 0.65rem',
                borderRadius: '20px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                letterSpacing: '0.04em',
              }}
            >
              <Sparkles size={12} />
              MAIS COMPLETO
            </span>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0F3915' }}>
                    Gestão Completa
                  </h3>
                  <small style={{ color: '#2E7D32', fontWeight: 600 }}>Operação pecuária, agrícola e fiscal</small>
                </div>
              </div>

              <div style={{ margin: '1rem 0' }}>
                <span style={{ fontSize: '2rem', fontWeight: 900, color: '#0F3915' }} className="tabular">
                  R$ 189,00
                </span>
                <span style={{ color: '#667066', fontSize: '0.85rem' }}> / mês</span>
              </div>

              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.25rem 0', display: 'grid', gap: '0.65rem' }}>
                {[
                  '14 Dias Grátis de Avaliação',
                  'TUDO do Plano Essencial',
                  'Emissor NFP-e Pronta em 45 segundos (com FUNRURAL)',
                  'Contratos de Grãos & Operações de Barter',
                  'Acesso Dedicado para o Escritório Contábil',
                  'Validação e Exportação Oficial LCDPR (.txt)',
                  'Unit Economics (R$/cab/mês, R$/@ e R$/ha)',
                  'Suporte Prioritário via WhatsApp Pessoal',
                ].map((item) => (
                  <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', color: '#0F3915', fontWeight: 600 }}>
                    <Check size={16} color="#15803D" strokeWidth={2.5} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              disabled={carregando}
              onClick={() => onSelecionarPlano('gestao')}
              style={{
                minHeight: '48px',
                width: '100%',
                background: '#1B5E20',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.95rem',
                cursor: carregando ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <CreditCard size={17} />
              <span>{carregando ? 'Preparando Checkout...' : 'Assinar Gestão Completa'}</span>
            </button>
          </article>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.25rem',
            color: '#667066',
            fontSize: '0.8rem',
            borderTop: '1px solid #EFECE4',
            paddingTop: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={16} color="#15803D" />
            Pagamento Seguro via Mercado Pago
          </span>
          <span>•</span>
          <span>Cancele a qualquer momento sem taxas</span>
          <span>•</span>
          <span>Período de teste de 14 dias sem cobrança imediata</span>
        </div>
      </div>
    </div>
  );
}

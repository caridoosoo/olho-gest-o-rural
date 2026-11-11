'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  Mail,
  MessageCircle,
  Mic,
  Sparkles,
  Tractor,
  WifiOff,
} from 'lucide-react';
import type { PerfilProdutivoFazenda } from '@olho/shared';
import { CATEGORIA_IDS } from '@olho/shared';
import { formatarMoedaBrl, obterExemplosCopilotoCampo } from '../lib/rural-vocabulary';

interface CopilotoCampoViewProps {
  perfilProdutivo: PerfilProdutivoFazenda;
  emailInboundEndereco: string;
  modoSomenteLeituraContador: boolean;
  modoSemSinalAtivo: boolean;
  onAbrirCopiloto: (modo: 'voz' | 'foto') => void;
  onIrParaNotas?: () => void;
  onConfirmarGastoInstantaneo?: (dados: any) => Promise<void>;
}

interface CardExtraidoCopiloto {
  fornecedor: string;
  item: string;
  valor: number;
  categoriaNome: string;
  categoriaId: string;
  destino: string;
  formaPagamento: string;
}

export function CopilotoCampoView({
  perfilProdutivo,
  emailInboundEndereco,
  modoSomenteLeituraContador,
  modoSemSinalAtivo,
  onAbrirCopiloto,
  onIrParaNotas,
  onConfirmarGastoInstantaneo,
}: CopilotoCampoViewProps) {
  const exemplos = obterExemplosCopilotoCampo(perfilProdutivo);
  const [cardAtivo, setCardAtivo] = useState<CardExtraidoCopiloto | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [sucessoConfirmacao, setSucessoConfirmacao] = useState(false);

  function selecionarExemplo(texto: string) {
    if (modoSomenteLeituraContador) return;
    setSucessoConfirmacao(false);
    if (texto.toLowerCase().includes('sal') || texto.toLowerCase().includes('mineral')) {
      setCardAtivo({
        fornecedor: 'Casa da Lavoura Araguaína',
        item: '4 sc Sal Mineral 80 Fosfatado (30kg)',
        valor: 450.0,
        categoriaNome: 'Sal, Ração e Nutrição do Rebanho',
        categoriaId: CATEGORIA_IDS.NUTRICAO_REBANHO,
        destino: 'Pasto Mombaça 01',
        formaPagamento: 'Pago no débito da Conta Sicredi Principal',
      });
    } else if (texto.toLowerCase().includes('diesel') || texto.toLowerCase().includes('trator')) {
      setCardAtivo({
        fornecedor: 'Posto Estrada do Boi',
        item: '250 L Diesel S10 Tanque Sede',
        valor: 1425.0,
        categoriaNome: 'Diesel, Gasolina e Lubrificantes',
        categoriaId: CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES,
        destino: 'Trator MF 292',
        formaPagamento: 'Faturado 15 dias (Agendado)',
      });
    } else {
      setCardAtivo({
        fornecedor: 'Agropecuária Boi Forte',
        item: 'Vacina Febre Aftosa + Vermífugo',
        valor: 680.0,
        categoriaNome: 'Vacinas, Remédios e Manejo',
        categoriaId: CATEGORIA_IDS.VETERINARIA_MANEJO,
        destino: 'Lote Terminação Curral',
        formaPagamento: 'Pago à vista em dinheiro do gerente',
      });
    }
  }

  async function handleConfirmarCard() {
    if (!cardAtivo || modoSomenteLeituraContador) return;
    setSalvando(true);
    try {
      if (onConfirmarGastoInstantaneo) {
        await onConfirmarGastoInstantaneo({
          natureza: 'despesa',
          categoriaId: cardAtivo.categoriaId,
          descricao: `${cardAtivo.item} • ${cardAtivo.fornecedor}`,
          valorTotal: cardAtivo.valor,
          compoeLcdpr: true,
          dataCompetencia: new Date().toISOString().slice(0, 10),
          parcelas: [
            {
              numeroParcela: 1,
              totalParcelas: 1,
              dataVencimento: new Date().toISOString().slice(0, 10),
              valorParcela: cardAtivo.valor,
              pago: true,
              dataPagamento: new Date().toISOString().slice(0, 10),
            },
          ],
        });
      }
      setSucessoConfirmacao(true);
    } catch {
      // Feedback tratado globalmente
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="st-grid">
      <section className="st-panel st-c7" aria-labelledby="copiloto-titulo">
        <header className="st-panel-head">
          <h2 id="copiloto-titulo">Copiloto de caminhonete e curral</h2>
        </header>
        <p className="st-hint st-hint-bloco">
          Grave um áudio ou fotografe o recibo. O OLHO identifica o fornecedor, o valor, a categoria
          e o pasto, e entrega um card para você aprovar com 1 toque.
        </p>

        {modoSomenteLeituraContador ? (
          <p className="st-alert st-alert-warn">
            O acesso de contador é somente leitura. Entre como proprietário para registrar.
          </p>
        ) : (
          <div className="st-copiloto-acoes">
            <button
              type="button"
              onClick={() => onAbrirCopiloto('voz')}
              className="st-btn st-btn-primary st-btn-xl"
            >
              <Mic size={24} aria-hidden="true" />
              <span>Falar gasto ou manejo</span>
            </button>
            <button
              type="button"
              onClick={() => onAbrirCopiloto('foto')}
              className="st-btn st-btn-ghost st-btn-xl"
            >
              <Camera size={24} aria-hidden="true" />
              <span>Foto de recibo ou cupom</span>
            </button>
          </div>
        )}

        {modoSemSinalAtivo ? (
          <p className="st-alert st-alert-warn">
            <WifiOff size={18} aria-hidden="true" />
            Sem sinal: a captura fica guardada no aparelho e vira card assim que a internet voltar.
          </p>
        ) : null}

        {/* Card de Conferência Gerado pelo Copiloto (In-Place) */}
        {cardAtivo ? (
          <div
            style={{
              marginTop: '1.25rem',
              padding: '1.25rem',
              borderRadius: '12px',
              border: '2px solid var(--st-forest, #14532D)',
              background: '#F4F9F5',
              display: 'grid',
              gap: '0.85rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Sparkles size={18} aria-hidden="true" style={{ color: 'var(--st-forest)' }} />
                <strong style={{ fontSize: '0.98rem', color: 'var(--st-forest)' }}>
                  Card de Conferência Extraído pelo Copiloto
                </strong>
              </div>
              <span
                className="st-badge"
                style={{
                  background: 'var(--st-forest)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                }}
              >
                1 Toque Pronto
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '0.75rem',
                background: '#FFFFFF',
                padding: '0.85rem 1rem',
                borderRadius: '8px',
                border: '1px solid #D1E5D6',
              }}
            >
              <div>
                <strong style={{ fontSize: '1.05rem', display: 'block', color: 'var(--st-ink)' }}>
                  {cardAtivo.item}
                </strong>
                <span style={{ fontSize: '0.88rem', color: 'var(--st-ink-soft)' }}>
                  Fornecedor: <strong>{cardAtivo.fornecedor}</strong> • Destino:{' '}
                  <strong>{cardAtivo.destino}</strong>
                </span>
                <small
                  style={{
                    display: 'block',
                    marginTop: '0.2rem',
                    color: 'var(--st-ink-muted)',
                    fontSize: '0.8125rem',
                  }}
                >
                  Categoria: {cardAtivo.categoriaNome} • {cardAtivo.formaPagamento}
                </small>
              </div>
              <strong
                className="tabular st-saida"
                style={{ fontSize: '1.4rem', whiteSpace: 'nowrap' }}
              >
                -{formatarMoedaBrl(cardAtivo.valor)}
              </strong>
            </div>

            {sucessoConfirmacao ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.75rem 0.95rem',
                  borderRadius: '8px',
                  background: '#E8F5E9',
                  border: '1px solid #A5D6A7',
                  color: '#1B5E20',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                }}
              >
                <CheckCircle2 size={20} aria-hidden="true" />
                <span>
                  Confirmado com sucesso no curral! Lançamento registrado e livro-caixa atualizado.
                </span>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  onClick={handleConfirmarCard}
                  disabled={salvando || modoSomenteLeituraContador}
                  className="st-btn st-btn-primary"
                  style={{ minHeight: '44px', fontWeight: 700, flex: '1 1 200px' }}
                >
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>{salvando ? 'Gravando no Caixa...' : '✓ Confirmar em 1 Toque Agora'}</span>
                </button>

                {onIrParaNotas ? (
                  <button
                    type="button"
                    onClick={onIrParaNotas}
                    className="st-btn st-btn-ghost"
                    style={{ minHeight: '44px', fontWeight: 600 }}
                  >
                    <FileText size={18} aria-hidden="true" />
                    <span>Ver na Central de Notas</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        <h3 className="st-h3">
          Toque em uma frase de exemplo para testar a extração instantânea:
        </h3>
        <ul className="st-exemplos">
          {exemplos.map((ex) => (
            <li
              key={ex.id}
              onClick={() => selecionarExemplo(ex.texto)}
              style={{
                cursor: modoSomenteLeituraContador ? 'default' : 'pointer',
                transition: 'border-color 140ms ease, background 140ms ease',
              }}
              title={
                modoSomenteLeituraContador
                  ? undefined
                  : 'Clique para extrair o Card de 1 Toque deste áudio'
              }
            >
              <strong>{ex.rotuloBotao}</strong>
              <span>“{ex.texto}”</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="st-panel st-c5" aria-labelledby="canais-titulo">
        <header className="st-panel-head">
          <h2 id="canais-titulo">Outros caminhos até o mesmo card</h2>
        </header>
        <ul className="st-canais">
          <li>
            <Mail size={20} aria-hidden="true" />
            <div>
              <strong>E-mail exclusivo da fazenda</strong>
              <div
                style={{
                  overflowX: 'auto',
                  whiteSpace: 'nowrap',
                  padding: '0.2rem 0',
                }}
              >
                <span
                  className="tabular"
                  style={{
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                  }}
                >
                  {emailInboundEndereco}
                </span>
              </div>
              <small>Peça ao fornecedor para enviar o XML da nota para este endereço.</small>
            </div>
          </li>
          <li>
            <MessageCircle size={20} aria-hidden="true" />
            <div>
              <strong>WhatsApp</strong>
              <span>Vincule o seu número na aba Fazenda, Módulos &amp; LGPD.</span>
              <small>Texto, áudio transcrito e foto chegam como card na aba Notas.</small>
            </div>
          </li>
        </ul>
      </section>
    </div>
  );
}

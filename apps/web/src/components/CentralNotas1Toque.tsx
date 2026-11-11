'use client';

import React, { useState } from 'react';
import { Check, Copy, FileText, Mail, Zap } from 'lucide-react';
import {
  filtrarCategoriasPorPerfil,
  type PerfilProdutivoFazenda,
} from '@olho/shared';
import {
  formatarDataCurtaBr,
  formatarMoedaBrl,
  obterVocabularioPorPerfil,
} from '../lib/rural-vocabulary';
import type {
  CentroOperacionalView,
  ContaCaixaView,
  NotaCard1ToqueView,
} from '../lib/types';

interface CentralNotas1ToqueProps {
  emailInboundEndereco: string;
  perfilProdutivo: PerfilProdutivoFazenda;
  notasPendentes: NotaCard1ToqueView[];
  centros: CentroOperacionalView[];
  contaBancoPadrao: ContaCaixaView | null;
  modoSomenteLeituraContador: boolean;
  onSimularChegadaNfe: (
    tipo: 'vacina_manejo' | 'semente_lavoura' | 'herbicida_pasto' | 'peca_trator',
  ) => Promise<void>;
  onConfirmar1Toque: (params: {
    notaId: string;
    categoriaId: string;
    centroOperacionalId: string | null;
    marcarPrimeiraParcelaPaga: boolean;
    contaCaixaId: string | null;
  }) => Promise<void>;
}

export function CentralNotas1Toque({
  emailInboundEndereco,
  perfilProdutivo,
  notasPendentes,
  centros,
  contaBancoPadrao,
  modoSomenteLeituraContador,
  onSimularChegadaNfe,
  onConfirmar1Toque,
}: CentralNotas1ToqueProps) {
  const vocab = obterVocabularioPorPerfil(perfilProdutivo);
  const categorias = filtrarCategoriasPorPerfil(perfilProdutivo).filter(
    (c) => c.natureza === 'despesa',
  );

  const [copiado, setCopiado] = useState(false);
  const [tipoSimulacao, setTipoSimulacao] = useState<
    'vacina_manejo' | 'semente_lavoura' | 'herbicida_pasto' | 'peca_trator'
  >(vocab.dicaSimuladorNfePadrao);
  const [simulando, setSimulando] = useState(false);
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);

  const [catPorNota, setCatPorNota] = useState<Record<string, string>>({});
  const [centroPorNota, setCentroPorNota] = useState<Record<string, string>>({});
  const [jaPagoPorNota, setJaPagoPorNota] = useState<Record<string, boolean>>({});

  async function copiarEmail() {
    try {
      await navigator.clipboard.writeText(emailInboundEndereco);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="st-grid">
      {/* COLUNA ESQUERDA (4 COLUNAS): E-MAIL INBOUND + SIMULADOR AO VIVO */}
      <section className="st-panel st-c4" aria-labelledby="notas-inbound-titulo">
        <header className="st-panel-head">
          <h2 id="notas-inbound-titulo">E-mail exclusivo de notas</h2>
          <Mail size={19} color="#1B5E20" aria-hidden="true" />
        </header>

        <p className="st-hint st-hint-bloco">
          Passe este endereço para a cooperativa, casa agropecuária ou posto. Todo XML enviado para
          cá vira um card pronto ao lado, sem digitar chave de 44 dígitos:
        </p>

        <div className="st-pilha">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--st-surface-warm)',
              border: '1px solid var(--st-border-strong)',
              padding: '0.75rem 0.85rem',
              borderRadius: '9px',
              overflowX: 'auto',
              scrollbarWidth: 'none',
            }}
          >
            <code
              style={{
                fontFamily: 'var(--font-mono, monospace)',
                fontWeight: 800,
                fontSize: '0.8125rem',
                letterSpacing: '-0.02em',
                whiteSpace: 'nowrap',
                color: 'var(--st-ink)',
              }}
            >
              {emailInboundEndereco}
            </code>
          </div>

          <button type="button" onClick={copiarEmail} className="st-btn st-btn-ghost st-btn-block">
            {copiado ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            <span>{copiado ? 'Endereço copiado!' : 'Copiar e-mail da fazenda'}</span>
          </button>
        </div>

        {!modoSomenteLeituraContador ? (
          <div
            style={{
              marginTop: '1.25rem',
              paddingTop: '1.1rem',
              borderTop: '1px solid var(--st-border)',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <div className="st-field">
              <label htmlFor="simular-tipo">Testar chegada de NF-e agora</label>
              <select
                id="simular-tipo"
                value={tipoSimulacao}
                onChange={(e) =>
                  setTipoSimulacao(
                    e.target.value as
                      | 'vacina_manejo'
                      | 'semente_lavoura'
                      | 'herbicida_pasto'
                      | 'peca_trator',
                  )
                }
                className="st-input"
              >
                <option value="vacina_manejo">NF Vacina Febre Aftosa (R$ 760,00)</option>
                <option value="herbicida_pasto">NF Herbicida Pasto 2,4-D (R$ 3.400,00)</option>
                <option value="semente_lavoura">NF Semente de Soja Bag (R$ 16.800,00)</option>
                <option value="peca_trator">NF Kit Filtros Trator MF 292 (R$ 890,00)</option>
              </select>
            </div>

            <button
              type="button"
              disabled={simulando}
              onClick={async () => {
                setSimulando(true);
                try {
                  await onSimularChegadaNfe(tipoSimulacao);
                } finally {
                  setSimulando(false);
                }
              }}
              className="st-btn st-btn-outline-dark st-btn-block"
            >
              <Zap size={18} aria-hidden="true" />
              <span>{simulando ? 'Recebendo XML...' : 'Simular chegada de NF-e'}</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* COLUNA DIREITA (8 COLUNAS): FILA DE TRIAGEM EM 1 TOQUE */}
      <section className="st-panel st-c8" aria-labelledby="notas-fila-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="notas-fila-titulo">
              Notas aguardando 1 toque (<span className="tabular">{notasPendentes.length}</span>)
            </h2>
            <span className="st-hint">
              Ao confirmar, o OLHO lança no livro caixa e guarda os insumos automaticamente no galpão
            </span>
          </div>
          <FileText size={20} color="#1B5E20" aria-hidden="true" />
        </header>

        {notasPendentes.length === 0 ? (
          <p className="st-vazio">
            Nenhuma nota aguardando confirmação. Quando uma NF-e for emitida no seu CPF/CNPJ na
            SEFAZ ou enviada para o e-mail ao lado, ela aparece pronta aqui.
          </p>
        ) : (
          <div className="st-pilha" style={{ gap: '1.1rem' }}>
            {notasPendentes.map((nota) => {
              const catSelecionada = catPorNota[nota.id] ?? nota.categoriaPrincipalSugeridaId;
              const centroSelecionado = centroPorNota[nota.id] ?? '';
              const marcarPago = jaPagoPorNota[nota.id] ?? true;

              return (
                <article
                  key={nota.id}
                  style={{
                    background: 'var(--st-surface-warm)',
                    border: '1px solid var(--st-border-strong)',
                    borderRadius: '12px',
                    padding: '1.2rem',
                    display: 'grid',
                    gap: '0.9rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: '0 0 0.3rem 0', fontSize: '1.12rem' }}>
                        {nota.resumoAmigavel.tituloCurto}
                      </h3>
                      <span className="semaforo-badge semaforo-atencao">
                        {nota.canalCaptura === 'sefaz_dfe'
                          ? 'Capturada na SEFAZ DFe'
                          : 'Recebida no e-mail da fazenda'}
                      </span>
                    </div>

                    <strong
                      className="tabular st-saida"
                      style={{ fontSize: '1.38rem', whiteSpace: 'nowrap' }}
                    >
                      -{formatarMoedaBrl(nota.valorTotal)}
                    </strong>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--st-ink-soft)' }}>
                    {nota.resumoAmigavel.textoExplicativo}
                  </p>

                  <div className="grid-2-responsive">
                    <div className="st-field">
                      <label htmlFor={`cat-${nota.id}`}>Em que foi esse gasto?</label>
                      <select
                        id={`cat-${nota.id}`}
                        disabled={modoSomenteLeituraContador}
                        value={catSelecionada}
                        onChange={(e) =>
                          setCatPorNota((prev) => ({ ...prev, [nota.id]: e.target.value }))
                        }
                        className="st-input"
                      >
                        {categorias.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nomeExibicao}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="st-field">
                      <label htmlFor={`centro-${nota.id}`}>
                        {vocab.perguntaDestinoOperacional}
                      </label>
                      <select
                        id={`centro-${nota.id}`}
                        disabled={modoSomenteLeituraContador}
                        value={centroSelecionado}
                        onChange={(e) =>
                          setCentroPorNota((prev) => ({ ...prev, [nota.id]: e.target.value }))
                        }
                        className="st-input"
                      >
                        <option value="">Uso geral / Guardar no galpão</option>
                        {centros.map((ct) => (
                          <option key={ct.id} value={ct.id}>
                            {ct.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="st-check">
                    <input
                      id={`pago-${nota.id}`}
                      type="checkbox"
                      disabled={modoSomenteLeituraContador}
                      checked={marcarPago}
                      onChange={(e) =>
                        setJaPagoPorNota((prev) => ({ ...prev, [nota.id]: e.target.checked }))
                      }
                    />
                    <label htmlFor={`pago-${nota.id}`}>
                      Já saiu do banco (senão fica agendado para{' '}
                      {formatarDataCurtaBr(nota.resumoAmigavel.primeiroVencimento)} em{' '}
                      {nota.resumoAmigavel.quantidadeParcelas}x)
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={confirmandoId === nota.id || modoSomenteLeituraContador}
                    onClick={async () => {
                      setConfirmandoId(nota.id);
                      try {
                        await onConfirmar1Toque({
                          notaId: nota.id,
                          categoriaId: catSelecionada,
                          centroOperacionalId: centroSelecionado || null,
                          marcarPrimeiraParcelaPaga: marcarPago,
                          contaCaixaId: contaBancoPadrao?.id ?? null,
                        });
                      } finally {
                        setConfirmandoId(null);
                      }
                    }}
                    className="st-btn st-btn-primary st-btn-lg st-btn-block"
                  >
                    <Check size={20} aria-hidden="true" />
                    <span>
                      {modoSomenteLeituraContador
                        ? 'Perfil Contador: somente leitura'
                        : confirmandoId === nota.id
                          ? 'Confirmando compra...'
                          : 'Confirmar compra (1 toque)'}
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

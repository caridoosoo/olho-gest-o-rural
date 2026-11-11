'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { formatarMoedaBrl } from '../lib/rural-vocabulary';
import { percentualDaBarra } from '../lib/studio-content';
import type { ArquivoLcdprView, PropriedadeView } from '../lib/types';

interface PainelFiscalLcdprContadorProps {
  propriedade: PropriedadeView;
  modoSomenteLeituraContador: boolean;
  nomeContadorAtivo: string | null;
  onGerarLcdpr: (params: {
    ano: number;
    cpfCnpjTitular: string;
    nomeTitular: string;
  }) => Promise<ArquivoLcdprView>;
  onAtivarVisaoContadorDemo: () => Promise<void>;
  onVoltarVisaoProprietario: () => void;
  onTestarBloqueioEscritaContador: () => Promise<string>;
}

export function PainelFiscalLcdprContador({
  propriedade,
  modoSomenteLeituraContador,
  nomeContadorAtivo,
  onGerarLcdpr,
  onAtivarVisaoContadorDemo,
  onVoltarVisaoProprietario,
  onTestarBloqueioEscritaContador,
}: PainelFiscalLcdprContadorProps) {
  const [anoBase, setAnoBase] = useState(2026);
  const [cpfTitular, setCpfTitular] = useState('12345678909');
  const [nomeTitular, setNomeTitular] = useState(`TITULAR ${propriedade.nome.toUpperCase()}`);
  const [gerando, setGerando] = useState(false);
  const [arquivoGerado, setArquivoGerado] = useState<ArquivoLcdprView | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [provaRbacMensagem, setProvaRbacMensagem] = useState<string | null>(null);
  const [testandoRbac, setTestandoRbac] = useState(false);

  async function handleExportar(e: React.FormEvent) {
    e.preventDefault();
    setGerando(true);
    try {
      const res = await onGerarLcdpr({
        ano: anoBase,
        cpfCnpjTitular: cpfTitular.replace(/\D/g, '') || '12345678909',
        nomeTitular: nomeTitular.trim() || 'PRODUTOR RURAL',
      });
      setArquivoGerado(res);
    } finally {
      setGerando(false);
    }
  }

  function handleBaixarArquivoTxt() {
    if (!arquivoGerado) return;
    const blob = new Blob([arquivoGerado.conteudoTxt], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = arquivoGerado.nomeArquivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const entReais = (arquivoGerado?.resumo.totalEntradasCentavos ?? 0) / 100;
  const saiReais = (arquivoGerado?.resumo.totalSaidasCentavos ?? 0) / 100;
  const maxQ100 = Math.max(entReais, saiReais, 1);

  return (
    <div className="st-grid">
      {/* COLUNA ESQUERDA (5 COLUNAS): PORTAL EXCLUSIVO DO CONTADOR (RBAC SOMENTE-LEITURA) */}
      <section className="st-panel st-c5" aria-labelledby="contador-rbac-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="contador-rbac-titulo">Portal do contador (somente leitura)</h2>
            <span className="st-hint">
              Auditoria fiscal e download do LCDPR com bloqueio de escrita na API
            </span>
          </div>

          <span
            className={`semaforo-badge ${
              modoSomenteLeituraContador ? 'semaforo-atencao' : 'semaforo-sincronizado'
            }`}
          >
            {modoSomenteLeituraContador ? (
              <Lock size={15} aria-hidden="true" />
            ) : (
              <ShieldCheck size={15} aria-hidden="true" />
            )}
            <span>
              {modoSomenteLeituraContador
                ? nomeContadorAtivo ?? 'Visão Contador'
                : 'Proprietário Titular'}
            </span>
          </span>
        </header>

        <p className="st-hint st-hint-bloco">
          Seu contador audita notas e baixa o arquivo oficial do LCDPR sozinho, sem conseguir
          alterar saldos, confirmar compras ou movimentar o rebanho da fazenda.
        </p>

        <div className="st-pilha">
          {!modoSomenteLeituraContador ? (
            <button
              type="button"
              onClick={async () => {
                setProvaRbacMensagem(null);
                await onAtivarVisaoContadorDemo();
              }}
              className="st-btn st-btn-outline-dark st-btn-block"
            >
              <UserCheck size={19} aria-hidden="true" />
              <span>Simular acesso do contador</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={testandoRbac}
                onClick={async () => {
                  setTestandoRbac(true);
                  try {
                    const msg = await onTestarBloqueioEscritaContador();
                    setProvaRbacMensagem(msg);
                  } finally {
                    setTestandoRbac(false);
                  }
                }}
                className="st-btn st-btn-ghost st-btn-block"
              >
                <Lock size={18} aria-hidden="true" />
                <span>
                  {testandoRbac ? 'Testando trava na API...' : 'Testar escrita bloqueada (HTTP 403)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProvaRbacMensagem(null);
                  onVoltarVisaoProprietario();
                }}
                className="st-btn st-btn-primary st-btn-block"
              >
                <span>Voltar para Proprietário Titular</span>
              </button>
            </>
          )}

          {provaRbacMensagem ? (
            <p className="st-alert st-alert-warn" role="status">
              <span>
                <strong>Auditoria RBAC confirmada:</strong> {provaRbacMensagem}
              </span>
            </p>
          ) : null}
        </div>
      </section>

      {/* COLUNA DIREITA (7 COLUNAS): EXPORTADOR OFICIAL DO LCDPR (.TXT RECEITA FEDERAL) */}
      <section className="st-panel st-c7" aria-labelledby="lcdpr-export-titulo">
        <header className="st-panel-head">
          <div>
            <h2 id="lcdpr-export-titulo">Exportador oficial do LCDPR (.txt Receita Federal)</h2>
            <span className="st-hint">
              Blocos |0000|, |0040|, |0045| (parceria), |0050|, |Q100|, |Q200| e |9999|
            </span>
          </div>
          <FileSpreadsheet size={20} color="#1B5E20" aria-hidden="true" />
        </header>

        <p className="st-hint st-hint-bloco">
          Valores exportados em centavos inteiros sem vírgula conforme manual da Receita Federal.
          Adiantamentos internos ao vaqueiro e despesas pessoais ficam fora automaticamente.
        </p>

        <form onSubmit={handleExportar} className="au-form">
          <div className="grid-3-responsive">
            <div className="st-field">
              <label htmlFor="lcdpr-ano">Ano-base fiscal</label>
              <select
                id="lcdpr-ano"
                value={anoBase}
                onChange={(e) => setAnoBase(Number(e.target.value))}
                className="st-input tabular"
              >
                <option value={2026}>2026 (Safra atual)</option>
                <option value={2025}>2025</option>
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="lcdpr-cpf">CPF do produtor titular</label>
              <input
                id="lcdpr-cpf"
                type="text"
                inputMode="numeric"
                required
                value={cpfTitular}
                onChange={(e) => setCpfTitular(e.target.value)}
                className="st-input tabular"
              />
            </div>

            <div className="st-field">
              <label htmlFor="lcdpr-nome">Nome no registro 0000</label>
              <input
                id="lcdpr-nome"
                type="text"
                required
                value={nomeTitular}
                onChange={(e) => setNomeTitular(e.target.value)}
                className="st-input"
              />
            </div>
          </div>

          <button type="submit" disabled={gerando} className="st-btn st-btn-primary st-btn-lg st-btn-block">
            <FileSpreadsheet size={19} aria-hidden="true" />
            <span>
              {gerando
                ? 'Validando lançamentos pagos e gerando .txt...'
                : `Gerar arquivo oficial LCDPR ${anoBase} (.txt)`}
            </span>
          </button>
        </form>

        {arquivoGerado ? (
          <div
            style={{
              marginTop: '1.25rem',
              paddingTop: '1.15rem',
              borderTop: '1px solid var(--st-border)',
              display: 'grid',
              gap: '0.95rem',
            }}
          >
            <div className="grid-2-responsive">
              <div className="st-conta">
                <span className="st-kpi-rotulo">Entradas tributáveis (Bloco Q100)</span>
                <strong className="tabular st-conta-valor st-entrada" style={{ fontSize: '1.35rem' }}>
                  {formatarMoedaBrl(entReais)}
                </strong>
                <div className="st-barra" role="presentation">
                  <span style={{ width: `${percentualDaBarra(entReais, maxQ100)}%` }} />
                </div>
                <small className="tabular" style={{ color: 'var(--st-ink-muted)' }}>
                  {arquivoGerado.resumo.quantidadeQ100} lançamento(s) • {arquivoGerado.totalLinhas}{' '}
                  linhas
                </small>
              </div>

              <div className="st-conta">
                <span className="st-kpi-rotulo">Custeio dedutível (Bloco Q100)</span>
                <strong className="tabular st-conta-valor st-saida" style={{ fontSize: '1.35rem' }}>
                  -{formatarMoedaBrl(saiReais)}
                </strong>
                <div className="st-barra st-barra-ocre" role="presentation">
                  <span style={{ width: `${percentualDaBarra(saiReais, maxQ100)}%` }} />
                </div>
                <small className="tabular" style={{ color: 'var(--st-ink-muted)' }}>
                  Saldo Q200:{' '}
                  {formatarMoedaBrl(arquivoGerado.resumo.saldoAcumuladoCentavos / 100)}
                </small>
              </div>
            </div>

            <div className="grid-2-responsive">
              <button
                type="button"
                onClick={handleBaixarArquivoTxt}
                className="st-btn st-btn-primary"
              >
                <Download size={18} aria-hidden="true" />
                <span>Baixar {arquivoGerado.nomeArquivo}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(arquivoGerado.conteudoTxt);
                    setCopiado(true);
                    setTimeout(() => setCopiado(false), 2200);
                  } catch {
                    setCopiado(false);
                  }
                }}
                className="st-btn st-btn-ghost"
              >
                {copiado ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                <span>{copiado ? 'Conteúdo copiado!' : 'Copiar linhas do LCDPR'}</span>
              </button>
            </div>

            <div className="st-field">
              <strong style={{ fontSize: '0.9rem' }}>
                Inspeção técnica ({arquivoGerado.nomeArquivo})
              </strong>
              <pre className="lcdpr-terminal" aria-label="Prévia do arquivo TXT do LCDPR">
                {arquivoGerado.conteudoTxt}
              </pre>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

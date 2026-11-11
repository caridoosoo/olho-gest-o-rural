'use client';

import React from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Landmark,
  Mic,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';

interface ModalVitrineComercialProps {
  aberto: boolean;
  onFechar: () => void;
  acaoPrimariaTexto?: string;
  onAcaoPrimaria?: () => void;
}

export function ModalVitrineComercial({
  aberto,
  onFechar,
  acaoPrimariaTexto = 'Voltar e Operar a Fazenda em 1 Toque',
  onAcaoPrimaria,
}: ModalVitrineComercialProps) {
  if (!aberto) return null;

  return (
    <div
      className="modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-vitrine-olho"
    >
      <div className="modal-sheet" style={{ maxWidth: '760px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '0.75rem',
            marginBottom: '0.9rem',
          }}
        >
          <div>
            <span className="instrument-tag" style={{ marginBottom: '0.35rem' }}>
              FEITO PARA O CAMPO BRASILEIRO • 2/3 MENOS CLIQUES
            </span>
            <h2 id="titulo-vitrine-olho" style={{ margin: 0, fontSize: '1.45rem', lineHeight: 1.2 }}>
              Por que o OLHO substitui o caderninho e a planilha quebrada?
            </h2>
          </div>

          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar apresentação"
            className="btn-tactile btn-secondary"
            style={{ padding: '0.45rem 0.8rem' }}
          >
            <X size={19} aria-hidden="true" />
            <span>Fechar</span>
          </button>
        </div>

        <p style={{ margin: '0 0 1rem 0', fontSize: '0.98rem', color: 'var(--text-secondary)' }}>
          Softwares agrícolas tradicionais fracassam porque exigem que o produtor vire digitador à
          noite. No <strong>OLHO Gestão Rural</strong>, a nota, o áudio do vaqueiro e o extrato do
          banco trabalham para você, e o contador recebe o LCDPR pronto sem cobrar retrabalho.
        </p>

        {/* Comparativo Direto de Perda Evitada vs. Ganho Imediato */}
        <div
          className="ledger-list"
          style={{ marginBottom: '1rem' }}
          aria-label="Comparativo Antes vs Com o OLHO"
        >
          <div className="ledger-row" style={{ alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <strong style={{ color: 'var(--danger-oxide)', display: 'block' }}>
                Sem o OLHO (Rotina de Risco Fiscal e Caixa Cego)
              </strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Notas térmicas apagam na caminhonete; nascimentos ficam fora da ficha da ADAPEC
                (risco de multa na GTA); FUNRURAL descontado no frigorífico some da conta; correria
                no Imposto de Renda e LCDPR.
              </span>
            </div>
          </div>

          <div className="ledger-row" style={{ alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <strong style={{ color: 'var(--brand-forest)', display: 'block' }}>
                Com o OLHO (Gestão em 1 Toque na Cabine ou no Curral)
              </strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Toda compra emitida contra seu CPF/CNPJ vira um Card mastigado. Você confirma em 1
                toque, o galpão abastece sozinho, o extrato do Sicredi/BB/Sicoob bate os boletos e o
                LCDPR oficial sai validado.
              </span>
            </div>
          </div>
        </div>

        {/* 5 Pilares Operacionais Reais para Produtor & Escritório Contábil */}
        <div className="ledger-list" style={{ marginBottom: '1.1rem' }}>
          <div className="ledger-row">
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
              <Mic size={20} color="#1B5E20" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>1. Zero Digitação: SEFAZ DFe + Áudio e Foto no WhatsApp</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Mandou áudio da diária do trator ou foto do recibo de óleo diesel? Vira Card pronto
                  na hora com categoria da fazenda sugerida.
                </div>
              </div>
            </div>
          </div>

          <div className="ledger-row">
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
              <Landmark size={20} color="#1B5E20" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>2. Conciliação 1 Toque: Banco do Brasil, Sicredi e Sicoob</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Importe o arquivo OFX/CSV sem risco de duplicar linha (trava FITID). Pareia
                  automaticamente boletos e vendas líquidas de FUNRURAL.
                </div>
              </div>
            </div>
          </div>

          <div className="ledger-row">
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
              <ShieldCheck size={20} color="#1B5E20" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>3. Rebanho Pasto Real vs. ADAPEC + Emissão NFP-e em &lt; 1 Minuto</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Semáforo imediato quando nasce ou morre gado no pasto antes de declarar no órgão
                  estadual, mais receitas prontas de Venda de Gado e Safra.
                </div>
              </div>
            </div>
          </div>

          <div className="ledger-row">
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
              <WifiOff size={20} color="#1B5E20" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>4. Funciona 100% Sem Sinal no Pasto + Custo Real por @ e Hectare</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Grave manejos e despesas na estrada de chão; quando pegar 4G ou Wi-Fi da sede,
                  sincroniza tudo sem perder nem duplicar um centavo.
                </div>
              </div>
            </div>
          </div>

          <div className="ledger-row">
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
              <FileCheck2 size={20} color="#1B5E20" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>5. Acesso Somente-Leitura p/ Contador + Folha de Bolso p/ Banco</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Seu contador audita e baixa os blocos Q100/Q200/0045 do LCDPR sem risco de alterar
                  dados, e você imprime em 1 página a posição da fazenda para crédito rural.
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (onAcaoPrimaria) onAcaoPrimaria();
            onFechar();
          }}
          className="btn-tactile btn-primary"
          style={{ width: '100%' }}
        >
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{acaoPrimariaTexto}</span>
        </button>
      </div>
    </div>
  );
}

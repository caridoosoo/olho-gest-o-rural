'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CloudOff,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  Lock,
  Menu,
  Mic,
  Plus,
  Printer,
  Scale,
  Send,
  Settings,
  ShieldCheck,
  Tractor,
  UserCheck,
  X,
} from 'lucide-react';
import type { PlanoComercial, VistaDashboard } from '../../lib/studio-content';
import { FOTOS, PLANOS } from '../../lib/studio-content';
import { LogoOlho } from '../brand/LogoOlho';
import { FluxoBifurcado } from '../charts/FluxoBifurcado';

export interface LandingPageProps {
  carregandoDemo: boolean;
  erro: string | null;
  onEntrar: () => void;
  onCriarFazenda: () => void;
  onTestarModelo: (vistaInicial?: VistaDashboard) => Promise<void>;
  onAbrirPrivacidade: () => void;
}

export function MarcaOlho({
  subtitulo = 'Gestão Rural',
  escura = false,
  tamanhoLogo = 38,
}: {
  subtitulo?: string;
  escura?: boolean;
  tamanhoLogo?: number;
}) {
  return (
    <span className={`ld-brand ${escura ? 'ld-brand-escura' : ''}`}>
      <LogoOlho
        tamanho={tamanhoLogo}
        corPrimaria={escura ? '#34D399' : '#113821'}
        corTraco={escura ? '#0B2117' : '#FFFFFF'}
        corIris={escura ? '#10B981' : '#1E6B3A'}
      />
      <span className="ld-brand-texto">
        <strong>OLHO</strong>
        <small>{subtitulo}</small>
      </span>
    </span>
  );
}

function IconeBoi({ tamanho = 28 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5 10C3.5 7.5 4 4.5 6.5 4C7.5 6.5 9.2 8 11.5 8.5H20.5C22.8 8 24.5 6.5 25.5 4C28 4.5 28.5 7.5 27 10C28.8 11.2 29.5 13.5 27.5 15C26.2 15.8 24.8 15.5 23.8 14.8L22.2 22.5C21.8 24.8 19.8 26.5 17.5 26.5H14.5C12.2 26.5 10.2 24.8 9.8 22.5L8.2 14.8C7.2 15.5 5.8 15.8 4.5 15C2.5 13.5 3.2 11.2 5 10Z"
        fill="currentColor"
      />
      <circle cx="13" cy="15.5" r="1.4" fill="#FFFFFF" />
      <circle cx="19" cy="15.5" r="1.4" fill="#FFFFFF" />
      <ellipse cx="16" cy="22" rx="3.8" ry="2.3" fill="#FFFFFF" fillOpacity="0.28" />
    </svg>
  );
}

function IconeBandeiraAgro() {
  return (
    <svg width="18" height="13" viewBox="0 0 18 13" aria-hidden="true" focusable="false">
      <rect width="18" height="13" rx="2" fill="#15803D" />
      <polygon points="9,1.8 15.8,6.5 9,11.2 2.2,6.5" fill="#FACC15" />
      <circle cx="9" cy="6.5" r="2.3" fill="#1E3A8A" />
    </svg>
  );
}

const ITENS_SIDEBAR_PREVIEW: Array<{
  id: VistaDashboard;
  rotulo: string;
  icone: React.ComponentType<{ size?: number }>;
  badge?: number;
}> = [
  { id: 'visao', rotulo: 'Visão Geral & Caixa', icone: LayoutDashboard },
  { id: 'notas', rotulo: 'Notas Fiscais Recebidas', icone: FileText, badge: 2 },
  { id: 'copiloto', rotulo: 'Áudio & Foto no Campo', icone: Mic },
  { id: 'rebanho', rotulo: 'Rebanho & Emissor NFP-e', icone: ShieldCheck, badge: 14 },
  { id: 'custos', rotulo: 'Custos, Tratores & Galpão', icone: Tractor },
  { id: 'conciliacao', rotulo: 'Conciliação & Barter', icone: Landmark },
  { id: 'lcdpr', rotulo: 'Contador & LCDPR', icone: FileSpreadsheet },
  { id: 'fazenda', rotulo: 'Fazenda & Privacidade', icone: Settings },
];

const PREVIEW_POR_MODULO: Record<
  VistaDashboard,
  {
    titulo: string;
    rotuloMetrica: string;
    valorMetrica: string;
    resumoCurto: string;
    linhas: Array<{ chave: string; detalhe: string; valor: string }>;
  }
> = {
  visao: {
    titulo: 'Visão Geral & Caixa',
    rotuloMetrica: 'Saldo líquido no bolso (caixa realizado)',
    valorMetrica: '+R$ 99.953,00',
    resumoCurto: 'Entrou R$ 117.592,00 líquido • Saiu R$ 17.639,00 p/ custeio',
    linhas: [
      {
        chave: 'Conta Banco Principal (Sicredi)',
        detalhe: 'Saldo conciliado hoje',
        valor: 'R$ 144.953,00',
      },
      {
        chave: 'Caixa na Mão do Gerente',
        detalhe: 'Adiantamento de campo',
        valor: 'R$ 1.500,00',
      },
    ],
  },
  notas: {
    titulo: 'Notas Fiscais Recebidas (SEFAZ)',
    rotuloMetrica: '2 notas aguardando confirmação em 1 toque',
    valorMetrica: 'R$ 4.810,00',
    resumoCurto: 'Chegaram via e-mail fiscal vida-nova@notas.olho.agro',
    linhas: [
      {
        chave: 'Casa da Lavoura • NF-e 1010',
        detalhe: 'Sal Mineral 80g → Vai p/ Galpão + Caixa',
        valor: 'R$ 1.150,00',
      },
      {
        chave: 'Posto Estrada do Boi • NF-e 2020',
        detalhe: 'Diesel S10 (600 L) → Custeio Máquinas',
        valor: 'R$ 3.660,00',
      },
    ],
  },
  copiloto: {
    titulo: 'Áudio & Foto de Recibo no Campo',
    rotuloMetrica: 'Rascunho extraído no curral (funciona sem sinal)',
    valorMetrica: 'R$ 4.800,00',
    resumoCurto: 'Áudio de 6s: "Comprei 40 sacos de sal mineral no boleto"',
    linhas: [
      {
        chave: 'Categoria identificada',
        detalhe: 'Insumos Pecuários • Sal Mineral e Ração',
        valor: '40 sacos',
      },
      {
        chave: 'Centro de custo vinculado',
        detalhe: 'Gado de Corte • Retiro 2',
        valor: 'Pronto p/ confirmar',
      },
    ],
  },
  rebanho: {
    titulo: 'Espelho do Rebanho vs. ADAPEC',
    rotuloMetrica: 'Gado contado no pasto vs. ficha sanitária oficial',
    valorMetrica: '212 cabeças',
    resumoCurto: '198 na ficha ADAPEC • +14 bezerros nascidos no mês',
    linhas: [
      {
        chave: 'Machos 0 a 12 meses (Pasto vs. Ficha)',
        detalhe: '48 no pasto • 40 na ADAPEC',
        valor: '+8 nascimentos',
      },
      {
        chave: 'Emissor NFP-e integrado',
        detalhe: 'Cálculo automático de FUNRURAL (1,5%)',
        valor: 'Pronto em 45s',
      },
    ],
  },
  custos: {
    titulo: 'Custos por Hora, Tratores & Galpão',
    rotuloMetrica: 'Custo operacional apurado no mês',
    valorMetrica: 'R$ 55,12 / ha',
    resumoCurto: '320 ha produtivos • R$ 83,20 por cabeça no lote',
    linhas: [
      {
        chave: 'Trator Valtra BH195 (42h trabalhadas)',
        detalhe: 'Diesel S10 + manutenção rateada',
        valor: 'R$ 138,40 / h',
      },
      {
        chave: 'Galpão de Insumos (Estoque Sombra)',
        detalhe: 'Sal Mineral: 65 sc • Diesel: 840 L',
        valor: 'Em dia',
      },
    ],
  },
  conciliacao: {
    titulo: 'Conciliação Bancária & Contratos Barter',
    rotuloMetrica: 'Extrato OFX Sicredi / BB / Sicoob pareado',
    valorMetrica: '96% conciliado',
    resumoCurto: 'pareamento automático por valor, data e CPF/CNPJ',
    linhas: [
      {
        chave: 'PIX Recebido Frigorífico Araguaia',
        detalhe: 'Pareado com NFP-e 408 (98% confiança)',
        valor: '+R$ 102.933,00',
      },
      {
        chave: 'Contrato Barter Soja • Cargill',
        detalhe: '1.800 de 3.000 sacas entregues',
        valor: '60% quitado',
      },
    ],
  },
  lcdpr: {
    titulo: 'Painel do Contador & Exportação LCDPR',
    rotuloMetrica: 'Blocos 0000, 0040, Q100 e Q200 validados',
    valorMetrica: 'Risco Baixo',
    resumoCurto: '100% dos lançamentos com CPF/CNPJ e nota vinculada',
    linhas: [
      {
        chave: 'Arquivo Oficial Receita Federal (.txt)',
        detalhe: 'Leiaute 1.3 pronto para importação',
        valor: 'Download 1 clique',
      },
      {
        chave: 'Acesso do Contador (CRC-TO)',
        detalhe: 'Dr. Rubens • Somente leitura',
        valor: 'Ativo',
      },
    ],
  },
  fazenda: {
    titulo: 'Fazenda, Módulos & Privacidade LGPD',
    rotuloMetrica: 'Fazenda Vida Nova • Araguaína (TO)',
    valorMetrica: '320 hectares',
    resumoCurto: 'Exploração Individual (100% CPF titular) • Misto/ILP',
    linhas: [
      {
        chave: 'Certificado Digital A1 (SEFAZ)',
        detalhe: 'Criptografia AES-256-GCM por propriedade',
        valor: 'Protegido',
      },
      {
        chave: 'Portabilidade de Dados (Art. 18 LGPD)',
        detalhe: 'Exportação integral em JSON',
        valor: 'Disponível',
      },
    ],
  },
};

const PILARES_OPERACIONAIS = [
  {
    titulo: 'Notas fiscais direto da SEFAZ',
    descricao:
      'Toda NF-e emitida contra o CPF ou CNPJ da fazenda chega pronta para conferência. Confirme em 1 toque para lançar no caixa e no galpão.',
    icone: FileText,
  },
  {
    titulo: 'Áudio e foto de recibo no curral',
    descricao:
      'Grave um áudio na caminhonete ou fotografe o cupom de diesel mesmo sem internet. O registro já entra classificado por lote e centro de custo.',
    icone: Mic,
  },
  {
    titulo: 'Rebanho físico batendo com a ADAPEC',
    descricao:
      'Compare o gado contado no pasto com o saldo da ficha sanitária estadual por era e sexo antes de emitir a GTA ou a NFP-e.',
    icone: Scale,
  },
  {
    titulo: 'Conciliação bancária e LCDPR',
    descricao:
      'Importe o extrato OFX do Sicredi, Sicoob ou Banco do Brasil, acompanhe contratos de grãos e entregue o arquivo oficial pronto ao contador.',
    icone: FileSpreadsheet,
  },
];

interface CenarioComparativo {
  id: 'insumos' | 'boi' | 'rebanho' | 'lcdpr';
  rotulo: string;
  arquivoPlanilha: string;
  linhasPlanilha: Array<{ data: string; item: string; colC: string; colD: string; erro?: boolean }>;
  dores: string[];
  vantagens: string[];
  metricaOlhoRotulo: string;
  metricaOlhoValor: string;
  pillOlho: string;
  linhasOlho: Array<{ item: string; status: string }>;
  vistaAlvo: VistaDashboard;
}

const CENARIOS_COMPARATIVOS: CenarioComparativo[] = [
  {
    id: 'insumos',
    rotulo: '1. Compra de Insumos e Diesel',
    arquivoPlanilha: 'Controle_Fazenda_FINAL_v4_corrigido.xlsx',
    linhasPlanilha: [
      { data: '12/09', item: 'Nota Diesel S10', colC: '#REF!', colD: 'Sem XML', erro: true },
      { data: '18/09', item: 'Sal Mineral 80g', colC: '4.800,00', colD: '#VALOR!', erro: true },
      { data: '24/09', item: 'Vacina Aftosa', colC: '???', colD: 'Cupom sumiu', erro: true },
      { data: '02/10', item: 'Peça Trator BH', colC: '1.320,00', colD: 'Sem rateio', erro: true },
    ],
    dores: [
      'Cupom térmico apaga no painel da caminhonete',
      'Digitação manual de 44 números da chave de acesso',
      'Sacos de sal pagos no caixa mas esquecidos no galpão',
      'Diesel lançado sem saber qual trator consumiu',
    ],
    vantagens: [
      'A nota XML chega sozinha no e-mail da propriedade',
      '1 toque lança a despesa no caixa e soma os sacos no galpão',
      'Foto do cupom de diesel já vincula ao trator e calcula R$/hora',
      'Funciona offline no retiro e sincroniza ao voltar para a sede',
    ],
    metricaOlhoRotulo: 'Notas conferidas no mês',
    metricaOlhoValor: '100% com XML',
    pillOlho: 'Entrada 1-Toque',
    linhasOlho: [
      { item: 'NF-e 1010 • Sal Mineral (40 sc)', status: 'Caixa + Galpão OK' },
      { item: 'NF-e 2020 • Diesel S10 (600 L)', status: 'Rateado Valtra BH195' },
      { item: 'Foto Recibo • Conserto Pneu', status: 'Salvo offline no pasto' },
    ],
    vistaAlvo: 'notas',
  },
  {
    id: 'boi',
    rotulo: '2. Venda de Gado e Funrural',
    arquivoPlanilha: 'Venda_Boi_Frigorifico_2026.xlsx',
    linhasPlanilha: [
      { data: '05/10', item: '32 Bois Gordos', colC: '104.500', colD: 'Bruto ou Líq?', erro: true },
      { data: '05/10', item: 'Desconto Funrural', colC: '#NOME?', colD: 'Não abatido', erro: true },
      { data: '06/10', item: 'PIX Sicredi', colC: '102.933', colD: 'Diferença R$ 1.567', erro: true },
      { data: '10/10', item: 'Baixa no Pasto', colC: '---', colD: 'Esqueceu de tirar', erro: true },
    ],
    dores: [
      'Lança o valor bruto da nota e esquece o FUNRURAL retido',
      'O saldo da planilha nunca bate com o extrato do Sicredi/BB',
      'Vende o gado no financeiro mas esquece de abater as cabeças no pasto',
      'Mais de 25 campos fiscais (CFOP, CST, NCM) para emitir NFP-e',
    ],
    vantagens: [
      'Separa automaticamente Receita Bruta, FUNRURAL retido e Líquido no Banco',
      'Concilia o PIX do frigorífico no extrato OFX com 98% de precisão',
      'Emissor de NFP-e em 3 passos simples com impostos já preenchidos',
      'Dá baixa automática nas cabeças vendidas dentro do Espelho do Rebanho',
    ],
    metricaOlhoRotulo: 'Líquido creditado no Sicredi',
    metricaOlhoValor: '+R$ 102.933,00',
    pillOlho: 'Funrural Calculado',
    linhasOlho: [
      { item: 'Receita Bruta (32 Bois • NFP-e 408)', status: 'R$ 104.500,50' },
      { item: 'FUNRURAL + SENAR retido na fonte', status: '-R$ 1.567,50' },
      { item: 'Conciliação OFX Sicredi', status: 'Batido ao centavo' },
    ],
    vistaAlvo: 'conciliacao',
  },
  {
    id: 'rebanho',
    rotulo: '3. Rebanho Físico vs. ADAPEC',
    arquivoPlanilha: 'Contagem_Curral_Agosto.xlsx',
    linhasPlanilha: [
      { data: 'Retiro 1', item: 'Bezerros 0-12m', colC: '48 cab', colD: 'ADAPEC: 40', erro: true },
      { data: 'Retiro 2', item: 'Novilhas 13-24m', colC: '62 cab', colD: 'Mudou de era?', erro: true },
      { data: 'Pasto 4', item: 'Morte raio', colC: '-1 cab', colD: 'Caderneta', erro: true },
      { data: 'Campanha', item: 'Declaração GTA', colC: '#ERRO!', colD: 'Saldo travado', erro: true },
    ],
    dores: [
      'Nascimentos anotados no caderno do vaqueiro que não vão para a ficha',
      'Gado muda de faixa de idade (era) e a planilha fica congelada',
      'Descobre divergência com a ADAPEC só na hora de emitir a GTA de embarque',
      'Risco de multa e bloqueio sanitário na campanha semestral',
    ],
    vantagens: [
      'Espelho lado a lado: o que está no pasto vs. o que consta na ADAPEC',
      'Vaqueiro registra nascimento ou consumo por áudio direto do curral',
      'Alerta imediato de quantas cabeças faltam declarar por faixa de idade',
      'Evolução de era em 1 clique quando os bezerros completam 12 ou 24 meses',
    ],
    metricaOlhoRotulo: 'Rebanho auditado no pasto',
    metricaOlhoValor: '212 cabeças',
    pillOlho: 'Espelho ADAPEC',
    linhasOlho: [
      { item: 'Saldo oficial na ficha ADAPEC', status: '198 cabeças' },
      { item: 'Nascimentos no pasto a declarar', status: '+14 bezerros' },
      { item: 'Status para emissão de GTA', status: 'Pronto p/ embarque' },
    ],
    vistaAlvo: 'rebanho',
  },
  {
    id: 'lcdpr',
    rotulo: '4. Fechamento do Contador (LCDPR)',
    arquivoPlanilha: 'Caixa_IRPF_Rural_Incompleto.xlsx',
    linhasPlanilha: [
      { data: 'Anual', item: 'Despesas s/ CPF', colC: '14 itens', colD: 'Glosa Receita', erro: true },
      { data: 'Condom.', item: 'Divisão Sócios', colC: '100%?', colD: 'Sem rateio CPF', erro: true },
      { data: 'Bancos', item: 'Código FEBRABAN', colC: 'Faltando', colD: 'Bloco 0050 erro', erro: true },
      { data: 'Abril', item: 'Entrega Contador', colC: 'Sacola NF', colD: 'Retrabalho', erro: true },
    ],
    dores: [
      'Levar caixa de sapato cheia de notas e extratos para o contador em abril',
      'Lançamentos sem CPF/CNPJ ou número de nota que geram malha fina rural',
      'Falta de rateio automático quando a fazenda tem condomínio ou parceria',
      'Cobrança de honorários extras para redigitar tudo no sistema contábil',
    ],
    vantagens: [
      'Termômetro de malha fina avisa durante o ano se faltar CPF ou nota fiscal',
      'Rateia automaticamente receitas e despesas quando há condomínio familiar',
      'Contador acessa painel exclusivo somente leitura sem risco de alterar dados',
      'Exporta o arquivo oficial .txt do LCDPR (Blocos 0000 a Q200) em 1 clique',
    ],
    metricaOlhoRotulo: 'Conformidade fiscal LCDPR',
    metricaOlhoValor: '100% validado',
    pillOlho: 'Leiaute Oficial RFB',
    linhasOlho: [
      { item: 'Bloco Q100 • Demonstrativo do Caixa', status: '+R$ 99.953,00' },
      { item: 'Bloco Q200 • Resumo Mensal', status: '12 meses fechados' },
      { item: 'Auditoria de CPF/CNPJ e Notas', status: '0 pendências' },
    ],
    vistaAlvo: 'lcdpr',
  },
];

export function LandingPage({
  carregandoDemo,
  erro,
  onEntrar,
  onCriarFazenda,
  onTestarModelo,
  onAbrirPrivacidade,
}: LandingPageProps) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [abaPreview, setAbaPreview] = useState<VistaDashboard>('visao');
  const [cenarioAtivoId, setCenarioAtivoId] = useState<CenarioComparativo['id']>('insumos');

  const previewAtual = PREVIEW_POR_MODULO[abaPreview];
  const cenarioAtual =
    CENARIOS_COMPARATIVOS.find((c) => c.id === cenarioAtivoId) ?? CENARIOS_COMPARATIVOS[0]!;

  return (
    <div className="ld">
      {/* 1. NAVBAR COMERCIAL FIXA */}
      <header className="ld-nav">
        <div className="ld-nav-inner">
          <a href="#topo" aria-label="OLHO Gestão Rural, início" className="ld-wordmark-link">
            <MarcaOlho />
          </a>

          <nav className="ld-nav-links" aria-label="Seções principais">
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#comparativo">Comparativo Prático</a>
            <a href="#planos">Planos</a>
            <a href="#garantias">Segurança &amp; LGPD</a>
          </nav>

          <div className="ld-nav-cta">
            <button type="button" onClick={onEntrar} className="ld-btn-nav-outline">
              Entrar na Conta
            </button>
            <button
              type="button"
              onClick={onCriarFazenda}
              className="ld-btn-nav-solid"
            >
              Criar Nova Conta (14 Dias Grátis)
            </button>
          </div>

          <button
            type="button"
            className="ld-menu-btn"
            aria-expanded={menuAberto}
            aria-controls="ld-menu-mobile"
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenuAberto((v) => !v)}
          >
            {menuAberto ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuAberto ? (
          <div id="ld-menu-mobile" className="ld-menu-mobile">
            <a href="#funcionalidades" onClick={() => setMenuAberto(false)}>
              Funcionalidades
            </a>
            <a href="#comparativo" onClick={() => setMenuAberto(false)}>
              Comparativo Prático
            </a>
            <a href="#planos" onClick={() => setMenuAberto(false)}>
              Planos
            </a>
            <a href="#garantias" onClick={() => setMenuAberto(false)}>
              Segurança &amp; LGPD
            </a>
            <div className="ld-menu-mobile-acoes">
              <button
                type="button"
                onClick={() => {
                  setMenuAberto(false);
                  onEntrar();
                }}
                className="ld-btn-nav-outline"
              >
                Entrar na Conta
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuAberto(false);
                  void onTestarModelo('visao');
                }}
                disabled={carregandoDemo}
                className="ld-btn-nav-solid"
              >
                {carregandoDemo ? 'Abrindo...' : 'Testar Fazenda Modelo'}
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main id="topo">
        {/* 2. HERO ASSIMÉTRICO COM FOTO REAL DE GADO NELORE + PREVIEW INTERATIVO */}
        <section className="ld-hero" aria-labelledby="ld-hero-titulo">
          <div className="ld-hero-inner">
            <div className="ld-hero-texto">
              <h1 id="ld-hero-titulo">
                Do cupom na caminhonete ao LCDPR pronto para o contador,{' '}
                <span className="ld-hl-accent">em 1 toque.</span>
              </h1>
              <p>
                As notas emitidas contra o seu CPF ou CNPJ chegam prontas para conferência, o áudio
                do vaqueiro vira lançamento no caixa e o rebanho bate com a ficha da ADAPEC.
              </p>

              <div className="ld-hero-acoes" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={onCriarFazenda}
                  className="ld-cta-hero"
                  style={{ minWidth: '260px' }}
                >
                  <span className="ld-cta-hero-icone" aria-hidden="true">
                    <Send size={20} />
                  </span>
                  <span className="ld-cta-hero-copy">
                    <strong>Criar Minha Fazenda (14 Dias Grátis)</strong>
                    <small className="tabular">
                      Fazenda 100% zerada • Escolha entre os 2 planos
                    </small>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void onTestarModelo('visao')}
                  disabled={carregandoDemo}
                  className="ld-btn-nav-outline"
                  style={{ minHeight: '52px', padding: '0 1.25rem', fontSize: '0.92rem', fontWeight: 700 }}
                >
                  {carregandoDemo ? 'Abrindo Fazenda...' : 'Ver Demonstração (Fazenda Vida Nova)'}
                </button>
              </div>

              {erro ? (
                <div className="st-alert st-alert-danger" role="alert" aria-live="assertive">
                  <span>{erro}</span>
                </div>
              ) : null}

              <p className="ld-hero-trust-line">
                <ShieldCheck size={19} aria-hidden="true" />
                <span>Funciona offline no pasto • Dados isolados por fazenda (LGPD)</span>
              </p>
            </div>

            {/* Composição Fotográfica + Split Preview Interativo */}
            <div className="ld-hero-visual">
              <figure className="ld-hero-foto-wrap">
                <img
                  src={FOTOS.heroGado.src}
                  alt={FOTOS.heroGado.alt}
                  className="ld-hero-foto"
                  width={980}
                  height={640}
                  fetchPriority="high"
                />
              </figure>

              {/* Card Flutuante Interativo do Command Center (Hierarquia achatada, zero nested-cards) */}
              <aside
                className="ld-cmd-preview"
                aria-label="Demonstração interativa dos módulos do OLHO"
              >
                {/* Sidebar escura interativa (#0B2117) */}
                <div className="ld-cmd-side">
                  <div className="ld-cmd-brand">
                    <MarcaOlho escura tamanhoLogo={24} />
                  </div>

                  <div className="ld-cmd-prop">
                    <div className="ld-cmd-prop-row">
                      <strong>Fazenda Vida Nova</strong>
                      <span aria-hidden="true">▾</span>
                    </div>
                    <small>Araguaína - TO • Misto/ILP</small>
                    <span className="ld-cmd-modelo-tag">CLIQUE NAS ABAS ABAIXO</span>
                  </div>

                  <div className="ld-cmd-nav" role="tablist" aria-label="Módulos de demonstração">
                    {ITENS_SIDEBAR_PREVIEW.map((item) => {
                      const Icone = item.icone;
                      const ativo = abaPreview === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={ativo}
                          onClick={() => setAbaPreview(item.id)}
                          className={`ld-cmd-tab ${ativo ? 'is-active' : ''}`}
                        >
                          <Icone size={14} aria-hidden="true" />
                          <span>{item.rotulo}</span>
                          {item.badge ? (
                            <i className="tabular ld-cmd-badge">{item.badge}</i>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Área clara dinâmica do Command Center */}
                <div className="ld-cmd-main" role="tabpanel">
                  <div className="ld-cmd-topbar">
                    <strong>{previewAtual.titulo}</strong>
                    <div className="ld-cmd-topbar-actions">
                      <span className="ld-cmd-pill-sync">
                        <i className="st-dot st-dot-ok" aria-hidden="true" />
                        Online e sincronizado
                      </span>
                      <button
                        type="button"
                        onClick={() => void onTestarModelo(abaPreview)}
                        className="ld-cmd-btn-ghost"
                      >
                        <Printer size={12} aria-hidden="true" />
                        <span>Folha A4</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onTestarModelo(abaPreview)}
                        className="ld-cmd-btn-primary"
                      >
                        <Plus size={12} aria-hidden="true" />
                        <span>Abrir no Painel</span>
                      </button>
                    </div>
                  </div>

                  <div className="ld-cmd-body">
                    <div className="ld-cmd-hero-flat">
                      <div className="ld-cmd-hero-top">
                        <div className="ld-cmd-hero-metric">
                          <span>{previewAtual.rotuloMetrica}</span>
                          <strong className="tabular">{previewAtual.valorMetrica}</strong>
                          <small>{previewAtual.resumoCurto}</small>
                        </div>

                        {abaPreview === 'visao' ? (
                          <div className="ld-cmd-sankey">
                            <FluxoBifurcado
                              entrou={117592}
                              saiu={17639}
                              receitaBruta={119382.74}
                              impostosRetidos={1790.74}
                              compacto
                              descricao="Fluxo bifurcado: Entrou líquido R$ 117.592,00 e saiu para custeio R$ 17.639,00"
                            />
                          </div>
                        ) : (
                          <div className="ld-cmd-module-callout">
                            <p>{previewAtual.resumoCurto}</p>
                            <button
                              type="button"
                              onClick={() => void onTestarModelo(abaPreview)}
                              className="ld-cmd-open-link"
                            >
                              <span>Testar este módulo ao vivo</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="ld-cmd-contas-grid">
                        {previewAtual.linhas.map((linha) => (
                          <div key={linha.chave} className="ld-cmd-conta-flat">
                            <span>{linha.chave}</span>
                            <small>{linha.detalhe}</small>
                            <strong className="tabular">{linha.valor}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* 3. PILARES OPERACIONAIS DO OLHO */}
        <section
          id="funcionalidades"
          className="ld-section ld-section-pilares"
          aria-labelledby="ld-pilares-titulo"
        >
          <div className="ld-container">
            <header className="ld-line-header">
              <h2 id="ld-pilares-titulo">Como a operação funciona no dia a dia</h2>
            </header>

            <div className="ld-pilares-4col">
              {PILARES_OPERACIONAIS.map((pilar) => {
                const Icone = pilar.icone;
                return (
                  <article key={pilar.titulo} className="ld-pilar-item">
                    <div className="ld-pilar-icon-circle" aria-hidden="true">
                      <Icone size={24} />
                    </div>
                    <div className="ld-pilar-copy">
                      <h3>{pilar.titulo}</h3>
                      <p>{pilar.descricao}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. SEÇÃO COMPARATIVA INTERATIVA: Planilha manual vs. Operação no OLHO */}
        <section
          id="comparativo"
          className="ld-section ld-section-comparativo"
          aria-labelledby="ld-comp-titulo"
        >
          <div className="ld-container">
            <header className="ld-line-header">
              <h2 id="ld-comp-titulo">Planilha manual vs. Operação no OLHO</h2>
            </header>

            <div
              className="ld-comp-tabs"
              role="tablist"
              aria-label="Escolha uma situação da fazenda para comparar"
            >
              {CENARIOS_COMPARATIVOS.map((c) => {
                const ativo = c.id === cenarioAtual.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={ativo}
                    onClick={() => setCenarioAtivoId(c.id)}
                    className={`ld-comp-tab ${ativo ? 'is-active' : ''}`}
                  >
                    {c.rotulo}
                  </button>
                );
              })}
            </div>

            <div className="ld-comp-grid" role="tabpanel">
              {/* Painel Esquerdo: A Dor da Planilha Manual */}
              <article className="ld-comp-panel ld-comp-panel-bad">
                <div className="ld-sheet-visual" aria-hidden="true">
                  <div className="ld-sheet-window">
                    <div className="ld-sheet-toolbar">
                      <span>{cenarioAtual.arquivoPlanilha}</span>
                    </div>
                    <div className="ld-sheet-table">
                      <div className="ld-sheet-row ld-sheet-head">
                        <span>Data</span>
                        <span>Item</span>
                        <span>Valor</span>
                        <span>Status</span>
                      </div>
                      {cenarioAtual.linhasPlanilha.map((l) => (
                        <div key={`${l.data}-${l.item}`} className="ld-sheet-row">
                          <span>{l.data}</span>
                          <span>{l.item}</span>
                          <span className={l.erro ? 'is-err' : undefined}>{l.colC}</span>
                          <span className={l.erro ? 'is-err' : undefined}>{l.colD}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <span className="ld-sheet-alert-badge">
                    <AlertTriangle size={24} />
                  </span>
                </div>

                <div className="ld-comp-list-wrap">
                  <h3 className="ld-comp-sub-bad">Na planilha manual</h3>
                  <ul className="ld-comp-list">
                    {cenarioAtual.dores.map((dor) => (
                      <li key={dor} className="is-bad">
                        <span className="ld-comp-bullet-bad" aria-hidden="true">
                          <X size={13} strokeWidth={3} />
                        </span>
                        <span>{dor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>

              {/* Painel Direito: Operação no OLHO */}
              <article className="ld-comp-panel ld-comp-panel-good">
                <div className="ld-comp-list-wrap">
                  <h3 className="ld-comp-sub-good">No painel do OLHO</h3>
                  <ul className="ld-comp-list">
                    {cenarioAtual.vantagens.map((item) => (
                      <li key={item} className="is-good">
                        <span className="ld-comp-bullet-good" aria-hidden="true">
                          <Check size={13} strokeWidth={3} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => void onTestarModelo(cenarioAtual.vistaAlvo)}
                    className="ld-comp-action-btn"
                  >
                    <span>Ver {cenarioAtual.rotulo.replace(/^\d+\.\s*/, '')} na Fazenda Modelo</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>

                <div className="ld-tablet-visual" aria-hidden="true">
                  <div className="ld-tablet-frame">
                    <div className="ld-tablet-top">
                      <span className="ld-tablet-brand">OLHO</span>
                      <span className="ld-tablet-pill">{cenarioAtual.pillOlho}</span>
                    </div>
                    <div className="ld-tablet-metrics">
                      <div>
                        <small>{cenarioAtual.metricaOlhoRotulo}</small>
                        <strong className="tabular">{cenarioAtual.metricaOlhoValor}</strong>
                      </div>
                      <div className="ld-tablet-bars">
                        <i style={{ height: '48%' }} />
                        <i style={{ height: '70%' }} />
                        <i style={{ height: '88%' }} />
                        <i style={{ height: '100%' }} />
                      </div>
                    </div>
                    <div className="ld-tablet-rows">
                      {cenarioAtual.linhasOlho.map((row) => (
                        <div key={row.item} className="ld-tablet-row">
                          <span>{row.item}</span>
                          <b className="tabular">{row.status}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                  <span className="ld-tablet-check-badge">
                    <Check size={24} strokeWidth={3} />
                  </span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. PLANOS TRANSPARENTES */}
        <section id="planos" className="ld-section ld-section-planos" aria-labelledby="ld-planos-titulo">
          <div className="ld-container">
            <header className="ld-line-header">
              <h2 id="ld-planos-titulo">Planos transparentes</h2>
            </header>

            <div className="ld-planos">
              {PLANOS.map((plano: PlanoComercial) => (
                <article
                  key={plano.id}
                  className={`ld-plano ${plano.destaque ? 'ld-plano-destaque' : ''}`}
                >
                  {plano.destaque ? <span className="ld-plano-selo">Mais escolhido</span> : null}

                  <div className="ld-plano-topo">
                    <div className="ld-plano-header-row">
                      <div className="ld-plano-avatar" aria-hidden="true">
                        {plano.id === 'essencial' ? (
                          <IconeBoi tamanho={28} />
                        ) : plano.id === 'completa' ? (
                          <Tractor size={28} />
                        ) : (
                          <UserCheck size={26} />
                        )}
                      </div>
                      <div>
                        <h3>{plano.nome}</h3>
                        <p className="ld-plano-sub">{plano.publico}</p>
                      </div>
                    </div>

                    <p className="ld-plano-preco tabular">
                      <strong>{plano.preco}</strong>
                      <span>{plano.periodo}</span>
                    </p>

                    <ul className="ld-plano-lista">
                      {plano.itens.map((item) => (
                        <li key={item}>
                          <Check size={16} aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCriarFazenda()}
                    disabled={carregandoDemo}
                    className={`ld-plano-btn ${
                      plano.destaque ? 'ld-plano-btn-solid' : 'ld-plano-btn-outline'
                    }`}
                  >
                    {plano.id === 'contador' ? 'Cadastrar Escritório Parceiro' : 'Começar Agora (14 Dias Grátis)'}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 6. FAIXA DE GARANTIAS & RODAPÉ LEGAL LGPD */}
      <footer id="garantias" className="ld-footer-clean">
        <div className="ld-container">
          <ul className="ld-guarantees-bar" aria-label="Garantias de segurança e operação">
            <li>
              <Lock size={17} aria-hidden="true" />
              <span>Criptografia AES-256-GCM</span>
            </li>
            <li>
              <CloudOff size={17} aria-hidden="true" />
              <span>Operação Offline no Campo</span>
            </li>
            <li>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>Conformidade LGPD</span>
            </li>
            <li>
              <IconeBandeiraAgro />
              <span>Feito para o produtor rural brasileiro</span>
            </li>
          </ul>

          <div className="ld-footer-meta">
            <span>
              © {new Date().getFullYear()} OLHO Gestão Rural · Todos os direitos do titular
              assegurados (Lei nº 13.709/2018).
            </span>
            <div className="ld-footer-links">
              <button type="button" onClick={onAbrirPrivacidade} className="st-link">
                Termos de Uso e Política de Privacidade (LGPD)
              </button>
              <span aria-hidden="true">•</span>
              <button type="button" onClick={onEntrar} className="st-link">
                Entrar na Conta
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

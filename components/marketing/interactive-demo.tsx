'use client';

import React, { useState } from 'react';
import {
  LayoutDashboard,
  Bot,
  FileCode,
  Map,
  Sparkles,
  TrendingUp,
  Beef,
  CloudSun,
  ShieldCheck,
  CheckCircle2,
  Send,
  UploadCloud,
  ArrowRight,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const InteractiveDemo: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'copilot' | 'nfe' | 'map'>('dashboard');

  const tabs = [
    {
      id: 'dashboard',
      label: 'Painel de comando',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'copilot',
      label: 'Copilot Agro com IA',
      icon: <Bot className="w-4 h-4" />,
    },
    {
      id: 'nfe',
      label: 'Leitor inteligente de NF-e',
      icon: <FileCode className="w-4 h-4" />,
    },
    {
      id: 'map',
      label: 'Mapa espacial e piquetes',
      icon: <Map className="w-4 h-4" />,
    },
  ] as const;

  return (
    <section id="demonstracao" className="py-20 md:py-32 bg-[var(--color-creme-100)]/40 border-y border-[var(--color-creme-300)]/80 dark:bg-[var(--color-verde-950)]/30 dark:border-[var(--color-verde-850)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <Badge variant="dourado" size="md" className="mb-4">
            Demonstração interativa
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
            Explore a experiência do produtor no OLHO
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)]">
            Alterne entre os módulos para ver como a interface traduz a complexidade da sua fazenda em clareza operacional.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center justify-center flex-wrap gap-2 mb-8" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-verde-600)] ${
                activeTab === tab.id
                  ? 'bg-[var(--color-verde-700)] text-white shadow-sm dark:bg-[var(--color-verde-600)]'
                  : 'bg-[var(--surface-card)] text-[var(--color-cinza-700)] border border-[var(--color-creme-400)]/80 hover:bg-[var(--color-creme-200)] dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)] dark:text-[var(--color-creme-200)] dark:hover:bg-[var(--color-verde-900)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Interactive Viewport Container */}
        <div className="rounded-2xl bg-[var(--surface-card)] border border-[var(--color-creme-400)]/90 shadow-xl overflow-hidden min-h-[440px] flex flex-col dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]">
          {/* Top Bar of the Demo Shell */}
          <div className="px-5 py-3 border-b border-[var(--color-creme-300)]/80 bg-[var(--surface-secondary)]/40 flex items-center justify-between dark:bg-[var(--color-verde-950)]/60 dark:border-[var(--color-verde-850)]">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
              <div className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
              <div className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
              <span className="text-xs font-semibold text-[var(--color-cinza-700)] dark:text-[var(--color-creme-300)] ml-2">
                OLHO Gestão Rural • {tabs.find((t) => t.id === activeTab)?.label}
              </span>
            </div>

            <Badge variant="success" size="sm" dot>
              Ambiente simulado
            </Badge>
          </div>

          {/* Tab 1: Painel de comando */}
          {activeTab === 'dashboard' && (
            <div className="p-6 sm:p-8 space-y-6 flex-1 animate-fade-in">
              {/* Morning Brief Box */}
              <div className="p-5 rounded-2xl bg-[var(--color-verde-50)]/70 border border-[var(--color-verde-200)]/80 dark:bg-[var(--color-verde-900)]/30 dark:border-[var(--color-verde-700)]/60">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--color-verde-700)] dark:text-[var(--color-verde-300)]" />
                      <h4 className="text-sm font-bold text-[var(--color-verde-900)] dark:text-[var(--color-verde-200)]">
                        Morning Brief • Quinta-feira, 01 de setembro
                      </h4>
                    </div>
                    <p className="text-xs text-[var(--color-verde-800)] dark:text-[var(--color-verde-300)] leading-relaxed">
                      Temperatura amena (23°C) e umidade em 68%. Janela de pulverização ideal entre 07h e 10h30. 
                      Próxima ação recomendada: auditar 2 notas fiscais de nutrição mineral pendentes de conferência.
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-[10px] uppercase font-bold text-[var(--color-verde-700)] dark:text-[var(--color-verde-400)] block">
                      Score de saúde
                    </span>
                    <span className="text-2xl font-black text-[var(--color-verde-800)] dark:text-[var(--color-verde-200)]">
                      94/100
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 Sub-Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[var(--color-creme-400)]/60 bg-[var(--surface-secondary)]/30 dark:border-[var(--color-verde-800)]/60 dark:bg-[var(--color-verde-950)]/40 space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                    Despesas do mês
                  </span>
                  <div className="text-xl font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                    R$ 142.890,00
                  </div>
                  <span className="text-[11px] font-medium text-[var(--color-verde-700)] dark:text-[var(--color-verde-400)]">
                    92% dentro do orçamento previsto
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-[var(--color-creme-400)]/60 bg-[var(--surface-secondary)]/30 dark:border-[var(--color-verde-800)]/60 dark:bg-[var(--color-verde-950)]/40 space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                    Piquetes em pastejo
                  </span>
                  <div className="text-xl font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                    6 de 14 piquetes
                  </div>
                  <span className="text-[11px] font-medium text-[var(--color-terra-600)] dark:text-[var(--color-terra-400)]">
                    Descanso médio: 28 dias
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-[var(--color-creme-400)]/60 bg-[var(--surface-secondary)]/30 dark:border-[var(--color-verde-800)]/60 dark:bg-[var(--color-verde-950)]/40 space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                    Conformidade documental
                  </span>
                  <div className="text-xl font-bold text-[var(--color-verde-700)] dark:text-[var(--color-verde-400)]">
                    100% regular
                  </div>
                  <span className="text-[11px] font-medium text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                    Próximo vencimento em 84 dias
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Copilot Agro com IA */}
          {activeTab === 'copilot' && (
            <div className="p-6 sm:p-8 space-y-4 flex-1 flex flex-col justify-between animate-fade-in">
              <div className="space-y-4">
                {/* User Bubble */}
                <div className="flex items-start justify-end gap-3">
                  <div className="p-4 rounded-2xl bg-[var(--color-verde-700)] text-white text-xs sm:text-sm max-w-lg leading-relaxed shadow-sm">
                    Copilot, como está a condição climática para aplicar fungicida no talhão 03 hoje pela manhã?
                  </div>
                </div>

                {/* AI Assistant Bubble */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[var(--color-dourado-100)] text-[var(--color-dourado-900)] flex items-center justify-center shrink-0 mt-1 dark:bg-amber-950 dark:text-amber-300">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="p-4 rounded-2xl bg-[var(--surface-secondary)]/50 border border-[var(--color-creme-400)]/60 dark:bg-[var(--color-verde-900)]/30 dark:border-[var(--color-verde-800)]/60 text-xs sm:text-sm text-[var(--color-cinza-900)] dark:text-[var(--color-creme-100)] max-w-xl leading-relaxed space-y-2">
                    <p>
                      <strong>Condição favorável com restrição de horário:</strong>
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-xs">
                      <li>
                        <strong>Delta T atual:</strong> 4,2°C (Faixa ótima de absorção entre 2°C e 8°C).
                      </li>
                      <li>
                        <strong>Vento:</strong> 6,8 km/h de direção Sudeste (baixo risco de deriva).
                      </li>
                      <li>
                        <strong>Recomendação:</strong> Iniciar a pulverização imediatamente e concluir até às
                        10h30, quando a temperatura subirá para 29°C elevando o Delta T acima de 8,5°C.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Input simulator */}
              <div className="pt-4 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value="Pergunte sobre balanço financeiro, rebanho, clima ou compliance..."
                  className="flex-1 bg-[var(--surface-secondary)]/40 border border-[var(--color-creme-400)]/70 rounded-xl px-4 py-2 text-xs text-[var(--color-cinza-500)] dark:bg-[var(--color-verde-950)]/50 dark:text-[var(--color-creme-400)] dark:border-[var(--color-verde-800)]/60"
                />
                <Button variant="primary" size="sm" rightIcon={<Send className="w-3.5 h-3.5" />}>
                  Perguntar
                </Button>
              </div>
            </div>
          )}

          {/* Tab 3: Leitor inteligente de NF-e */}
          {activeTab === 'nfe' && (
            <div className="p-6 sm:p-8 space-y-6 flex-1 animate-fade-in">
              <div className="p-6 rounded-2xl border-2 border-dashed border-[var(--color-verde-500)]/70 bg-[var(--color-verde-50)]/30 flex flex-col items-center justify-center text-center space-y-2 dark:bg-[var(--color-verde-950)]/40">
                <UploadCloud className="w-8 h-8 text-[var(--color-verde-600)]" />
                <p className="text-sm font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                  NFe_35260812345678000190_55_001.xml carregado
                </p>
                <Badge variant="success" size="sm">
                  100% processado e categorizado
                </Badge>
              </div>

              {/* Extracted Invoice Table Preview */}
              <div className="rounded-xl border border-[var(--color-creme-400)]/70 overflow-hidden text-xs dark:border-[var(--color-verde-800)]/70">
                <div className="bg-[var(--surface-secondary)]/60 px-4 py-2.5 font-bold flex justify-between dark:bg-[var(--color-verde-950)]/60">
                  <span>Emitente: Agroquímica & Nutrição Solo Forte Ltda</span>
                  <span className="text-[var(--color-verde-700)] dark:text-[var(--color-verde-300)]">
                    Total: R$ 38.450,00
                  </span>
                </div>
                <div className="p-4 space-y-2 bg-[var(--surface-card)] dark:bg-[var(--surface-card)]">
                  <div className="flex justify-between items-center py-1 border-b border-[var(--color-creme-300)]/40 dark:border-[var(--color-verde-850)]">
                    <span className="font-medium">Adubo NPK 04-14-08 (Big Bag 1.000kg)</span>
                    <Badge variant="terra" size="sm">
                      02 - Fertilizantes e Corretivos
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="font-medium">Calcário Dolomítico Granulado</span>
                    <Badge variant="terra" size="sm">
                      02 - Fertilizantes e Corretivos
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Mapa espacial e piquetes */}
          {activeTab === 'map' && (
            <div className="p-6 sm:p-8 space-y-6 flex-1 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                    Topologia de pastagens • 14 piquetes rotacionados
                  </h4>
                  <p className="text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                    Capim Brachiaria brizantha cv. Marandu • 850 hectares de pastagem formada
                  </p>
                </div>
                <Badge variant="success" size="sm">
                  Taxa média: 1,85 UA/ha
                </Badge>
              </div>

              {/* Simulated Paddock Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { name: 'Piquete 01 (Sede)', status: 'Em pastejo', lot: '180 novilhas', days: '3 dias restantes', variant: 'success' as const },
                  { name: 'Piquete 02 (Açude)', status: 'Em descanso', lot: 'Vazio', days: '24 dias em descanso', variant: 'secondary' as const },
                  { name: 'Piquete 03 (Morro)', status: 'Em pastejo', lot: '210 garrotes', days: '1 dia restante', variant: 'success' as const },
                  { name: 'Piquete 04 (Várzea)', status: 'Vedação / Adubação', lot: 'Vazio', days: 'Entrada em 12 dias', variant: 'warning' as const },
                ].map((p, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-[var(--color-creme-400)]/70 bg-[var(--surface-secondary)]/30 dark:border-[var(--color-verde-800)]/70 dark:bg-[var(--color-verde-950)]/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold truncate">{p.name}</span>
                      <Badge variant={p.variant} size="sm">
                        {p.status}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)]">
                      Lote: {p.lot}
                    </p>
                    <p className="text-[10px] font-semibold text-[var(--color-terra-600)] dark:text-[var(--color-terra-300)]">
                      {p.days}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

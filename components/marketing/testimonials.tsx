import React from 'react';
import { Quote, Star, MapPin, Building2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const Testimonials: React.FC = () => {
  const cases = [
    {
      name: 'Carlos Eduardo Rezende',
      farm: 'Fazenda Santa Fé',
      location: 'Gurupi, TO',
      scale: '2.400 ha • Pecuária de corte',
      quote:
        'A classificação automática de XML economizou dias de digitação no escritório. Pela primeira vez consigo acompanhar o custo por arroba produzida em tempo real durante a safra.',
      metric: '+18% de margem operacional',
    },
    {
      name: 'Mariana Silveira',
      farm: 'Fazenda Bela Vista',
      location: 'Rio Verde, GO',
      scale: '1.800 ha • Grãos e Integração Lavoura-Pecuária',
      quote:
        'A telemetria psicrométrica de Delta T mudou nosso manejo de defensivos. Reduzimos as perdas por evaporação e deriva a quase zero, aplicando sempre na janela ótima.',
      metric: 'Zero perda por deriva na dessecação',
    },
    {
      name: 'José Roberto Albuquerque',
      farm: 'Fazenda Boa Esperança',
      location: 'Uberaba, MG',
      scale: '950 ha • Pecuária leiteira',
      quote:
        'O Copilot Agro é como ter um agrônomo e um auditor tributário no bolso 24 horas por dia. Pergunto sobre fluxo de caixa e alertas de CAR e ele responde na hora.',
      metric: '100% de conformidade com bancos',
    },
  ];

  return (
    <section id="sobre" className="py-20 md:py-32 bg-[var(--color-creme-100)]/40 border-y border-[var(--color-creme-300)]/80 dark:bg-[var(--color-verde-950)]/30 dark:border-[var(--color-verde-850)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <Badge variant="terra" size="md" className="mb-4">
            Casos de sucesso no campo
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
            Produtores que transformaram a gestão da sua terra
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)]">
            Conheça os resultados operacionais e financeiros alcançados por fazendas geridas com o ecossistema OLHO.
          </p>
        </div>

        {/* Testimonials Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {cases.map((c, idx) => (
            <Card
              key={idx}
              variant="default"
              className="flex flex-col p-6 sm:p-8 justify-between hover:shadow-md transition-shadow"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-[var(--color-verde-50)] text-[var(--color-verde-700)] dark:bg-[var(--color-verde-900)] dark:text-[var(--color-verde-300)]">
                    <Quote className="w-5 h-5" />
                  </div>
                  <Badge variant="success" size="sm">
                    {c.metric}
                  </Badge>
                </div>

                <p className="text-xs sm:text-sm text-[var(--color-cinza-800)] dark:text-[var(--color-creme-100)] leading-relaxed italic">
                  "{c.quote}"
                </p>
              </div>

              <div className="pt-6 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] mt-6 space-y-1">
                <h4 className="text-sm font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                  {c.name}
                </h4>
                <div className="flex items-center gap-1.5 text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                  <Building2 className="w-3.5 h-3.5 text-[var(--color-terra-500)]" />
                  <span>{c.farm}</span>
                  <span>•</span>
                  <MapPin className="w-3.5 h-3.5 text-[var(--color-cinza-400)]" />
                  <span>{c.location}</span>
                </div>
                <p className="text-[11px] font-semibold text-[var(--color-terra-600)] dark:text-[var(--color-terra-400)]">
                  {c.scale}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

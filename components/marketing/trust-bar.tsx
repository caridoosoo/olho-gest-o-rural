import React from 'react';
import { ShieldCheck, Trees, Beef, FileSpreadsheet, Server, Cloud, Cpu, CreditCard } from 'lucide-react';

export const TrustBar: React.FC = () => {
  const metrics = [
    {
      icon: <Trees className="w-6 h-6 text-[var(--color-verde-600)]" />,
      value: '+120 mil',
      label: 'Hectares monitorados no Brasil',
    },
    {
      icon: <Beef className="w-6 h-6 text-[var(--color-terra-500)]" />,
      value: '+45 mil',
      label: 'Cabeças de gado sob manejo',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-[var(--color-verde-600)]" />,
      value: '100%',
      label: 'Conformidade legal e fiscal',
    },
    {
      icon: <FileSpreadsheet className="w-6 h-6 text-[var(--color-dourado-500)]" />,
      value: '27',
      label: 'Categorias contábeis rurais nativas',
    },
  ];

  const technologies = [
    {
      icon: <Server className="w-4 h-4 text-[var(--color-cinza-500)]" />,
      name: 'SEFAZ XML nativo',
    },
    {
      icon: <Cloud className="w-4 h-4 text-[var(--color-cinza-500)]" />,
      name: 'Open-Meteo telemetria',
    },
    {
      icon: <Cpu className="w-4 h-4 text-[var(--color-cinza-500)]" />,
      name: 'OpenAI GPT-4o agro',
    },
    {
      icon: <CreditCard className="w-4 h-4 text-[var(--color-cinza-500)]" />,
      name: 'Mercado Pago seguro',
    },
  ];

  return (
    <section className="border-y border-[var(--color-creme-300)]/80 bg-[var(--color-creme-100)]/50 dark:bg-[var(--color-verde-950)]/40 dark:border-[var(--color-verde-850)] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quantifiable Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {metrics.map((item, idx) => (
            <div key={idx} className="flex flex-col items-center space-y-2">
              <div className="p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--color-creme-400)]/60 shadow-xs dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]/60">
                {item.icon}
              </div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                {item.value}
              </div>
              <p className="text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)] font-medium max-w-[180px]">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* Integration seals */}
        <div className="mt-10 pt-8 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          <span className="text-xs font-semibold text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)] uppercase tracking-wider">
            Tecnologias e integrações integradas:
          </span>
          {technologies.map((tech, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 text-xs font-medium text-[var(--color-cinza-700)] dark:text-[var(--color-creme-200)]"
            >
              {tech.icon}
              <span>{tech.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

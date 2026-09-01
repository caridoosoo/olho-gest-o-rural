import React from 'react';
import Link from 'next/link';
import { ArrowRight, Play, CheckCircle2, Sparkles, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { HeroStatsPreview } from './hero-stats-preview';

export const Hero: React.FC = () => {
  return (
    <section className="relative pt-12 pb-20 md:pt-20 md:pb-32 overflow-hidden">
      {/* Background decorative patterns */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-radial-gradient from-[var(--color-verde-100)]/40 via-transparent to-transparent opacity-60 dark:from-[var(--color-verde-900)]/30 pointer-events-none -z-10"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Eyebrow badge */}
        <div className="inline-flex items-center gap-2 mb-6">
          <Badge
            variant="success"
            size="md"
            className="shadow-xs border border-[var(--color-verde-300)]/60 px-3.5 py-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--color-verde-700)] dark:text-[var(--color-verde-300)] shrink-0" />
            <span>Inteligência agropecuária • Versão 3.0</span>
          </Badge>
        </div>

        {/* Hero Title — Direction A Editorial Agritech */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)] max-w-4xl mx-auto leading-[1.08]">
          Veja sua fazenda <br className="hidden sm:inline" />
          <span className="text-[var(--color-verde-700)] dark:text-[var(--color-verde-400)] underline decoration-[var(--color-terra-400)]/40 underline-offset-8">
            com outros olhos.
          </span>
        </h1>

        {/* Lead Value Proposition */}
        <p className="mt-6 sm:mt-8 text-lg sm:text-xl text-[var(--color-cinza-700)] dark:text-[var(--color-creme-200)] max-w-3xl mx-auto font-normal leading-relaxed">
          A plataforma definitiva que une gestão fiscal de NF-e sem digitação, controle zootécnico de
          rebanho, inteligência climática com Delta T e o Copilot Agro com IA para produtores rurais de alta
          performance.
        </p>

        {/* Action CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto sm:max-w-none">
          <Link href="/cadastro?plan=premium" className="w-full sm:w-auto">
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-5 h-5" />}
              className="w-full sm:w-auto shadow-md hover:shadow-lg text-base"
            >
              Experimentar 14 dias grátis
            </Button>
          </Link>

          <a href="#demonstracao" className="w-full sm:w-auto">
            <Button
              variant="outline"
              size="lg"
              leftIcon={<Play className="w-4 h-4 fill-current" />}
              className="w-full sm:w-auto text-base"
            >
              Ver demonstração interativa
            </Button>
          </a>
        </div>

        {/* Trust Guarantees */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] font-medium">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[var(--color-verde-600)] shrink-0" />
            <span>Sem necessidade de cartão de crédito</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[var(--color-verde-600)] shrink-0" />
            <span>Cancelamento a qualquer momento</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[var(--color-verde-600)] shrink-0" />
            <span>Configuração guiada em 2 minutos</span>
          </div>
        </div>

        {/* Interactive Live Stats Preview Card */}
        <HeroStatsPreview />
      </div>
    </section>
  );
};

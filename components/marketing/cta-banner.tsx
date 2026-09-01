import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Sprout } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const CtaBanner: React.FC = () => {
  return (
    <section className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-[var(--color-verde-800)] text-[var(--color-creme-50)] p-8 sm:p-12 lg:p-16 overflow-hidden shadow-2xl border border-[var(--color-verde-700)]">
          {/* Background Glow */}
          <div
            aria-hidden="true"
            className="absolute -right-20 -bottom-20 w-96 h-96 bg-[var(--color-verde-600)]/40 rounded-full blur-3xl pointer-events-none"
          />

          <div className="relative z-10 max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-verde-700)] text-[var(--color-creme-100)] text-xs font-semibold">
              <Sprout className="w-4 h-4 text-[var(--color-dourado-400)]" />
              <span>Comece sem custo hoje mesmo</span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
              Transforme a gestão da sua fazenda com inteligência e precisão.
            </h2>

            <p className="text-base sm:text-lg text-[var(--color-creme-200)] font-normal leading-relaxed">
              Junte-se a produtores que já automatizaram notas fiscais, controlam o rebanho por lote e tomam decisões embasadas em dados reais.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link href="/cadastro?plan=premium">
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="w-5 h-5" />}
                  className="bg-[var(--color-dourado-500)] text-[var(--color-verde-950)] hover:bg-[var(--color-dourado-400)] font-bold shadow-lg w-full sm:w-auto"
                >
                  Experimentar 14 dias grátis
                </Button>
              </Link>

              <Link href="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[var(--color-creme-400)]/40 text-white hover:bg-[var(--color-verde-700)] w-full sm:w-auto"
                >
                  Já sou cadastrado
                </Button>
              </Link>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-[var(--color-creme-300)]">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-dourado-400)] shrink-0" />
                <span>14 dias grátis sem cartão</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-dourado-400)] shrink-0" />
                <span>Ativação em 2 minutos</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-dourado-400)] shrink-0" />
                <span>Cancele a qualquer momento</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

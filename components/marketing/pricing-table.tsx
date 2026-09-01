import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, Sparkles, XCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FAQAccordion } from './faq-accordion';

export const PricingTable: React.FC = () => {
  const freeFeatures = [
    { text: '1 propriedade rural cadastrada', included: true },
    { text: 'Lançamento fiscal básico', included: true },
    { text: 'Controle de rebanho e pesagens', included: true },
    { text: 'Monitoramento de documentos (CAR, ITR, CCIR)', included: true },
    { text: 'Previsão do tempo básica', included: true },
    { text: 'Leitor automático de XML SEFAZ com IA', included: false },
    { text: 'Copilot Agro 24/7 com inteligência GPT-4o', included: false },
    { text: 'Cálculo de Delta T psicrométrico para pulverização', included: false },
    { text: 'Multi-fazendas com alternador instantâneo', included: false },
    { text: 'Central de Atenção & Próxima Melhor Ação', included: false },
  ];

  const premiumFeatures = [
    { text: 'Propriedades rurais ilimitadas', included: true },
    { text: 'Leitor automático de XML SEFAZ ilimitado', included: true },
    { text: 'Auto-classificação nas 27 categorias rurais', included: true },
    { text: 'Ficha individual do rebanho e taxa de lotação (UA/ha)', included: true },
    { text: 'Agrometeorologia avançada com cálculo de Delta T', included: true },
    { text: 'Copilot Agro 24/7 com inteligência GPT-4o', included: true },
    { text: 'Central de Atenção diária e Morning Brief matinal', included: true },
    { text: 'DRE rural, balanços por safra e exportação segura', included: true },
    { text: 'Monitoramento de compliance com alertas preventivos', included: true },
    { text: 'Suporte prioritário agronômico e técnico', included: true },
  ];

  return (
    <section id="planos" className="py-20 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <Badge variant="success" size="md" className="mb-4">
            Planos e preços transparentes
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
            Investimento que se paga na primeira decisão correta
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)]">
            Escolha o plano ideal para a escala da sua operação. Experimente todos os recursos do Produtor Premium por 14 dias sem cartão de crédito.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto mb-20">
          {/* Free Plan */}
          <Card
            variant="default"
            className="flex flex-col p-6 sm:p-8 border border-[var(--color-creme-400)]/80"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                Plano Gratuito
              </h3>
              <Badge variant="secondary" size="sm">
                Essencial
              </Badge>
            </div>

            <p className="text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] mb-6">
              Para pequenos produtores que desejam organizar as finanças e o rebanho de uma única fazenda.
            </p>

            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-3xl sm:text-4xl font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                R$ 0
              </span>
              <span className="text-xs text-[var(--color-cinza-500)]">/ mês para sempre</span>
            </div>

            <div className="space-y-3 mb-8 flex-1">
              {freeFeatures.map((feat, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 text-xs font-medium ${
                    feat.included
                      ? 'text-[var(--color-cinza-800)] dark:text-[var(--color-creme-200)]'
                      : 'text-[var(--color-cinza-400)] dark:text-[var(--color-creme-500)] line-through'
                  }`}
                >
                  {feat.included ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--color-verde-600)] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[var(--color-cinza-300)] shrink-0 mt-0.5" />
                  )}
                  <span>{feat.text}</span>
                </div>
              ))}
            </div>

            <Link href="/cadastro?plan=free" className="w-full">
              <Button variant="outline" size="lg" className="w-full justify-center">
                Começar gratuitamente
              </Button>
            </Link>
          </Card>

          {/* Premium Plan */}
          <Card
            variant="default"
            className="relative flex flex-col p-6 sm:p-8 border-2 border-[var(--color-verde-600)] shadow-xl bg-[var(--surface-card)] dark:bg-[var(--surface-card)]"
          >
            {/* Best Value Pill */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
              <Badge
                variant="success"
                size="md"
                className="bg-[var(--color-verde-700)] text-white shadow-sm px-4 py-1"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1" />
                <span>14 dias de teste grátis</span>
              </Badge>
            </div>

            <div className="flex items-center justify-between mb-4 mt-1">
              <h3 className="text-xl font-bold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                Produtor Premium
              </h3>
              <Badge variant="terra" size="sm">
                Mais completo
              </Badge>
            </div>

            <p className="text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] mb-6">
              Para produtores e gestores que buscam alta rentabilidade, automação de NF-e e inteligência artificial.
            </p>

            <div className="flex items-baseline gap-1 mb-2">
              <span className="text-3xl sm:text-4xl font-bold text-[var(--color-verde-700)] dark:text-[var(--color-verde-300)]">
                R$ 97,00
              </span>
              <span className="text-xs text-[var(--color-cinza-500)]">/ mês</span>
            </div>
            <p className="text-[11px] text-[var(--color-verde-700)] dark:text-[var(--color-verde-400)] font-semibold mb-6">
              14 dias grátis • Cancele quando quiser
            </p>

            <div className="space-y-3 mb-8 flex-1">
              {premiumFeatures.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 text-xs font-medium text-[var(--color-cinza-800)] dark:text-[var(--color-creme-200)]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[var(--color-verde-600)] shrink-0 mt-0.5" />
                  <span>{feat.text}</span>
                </div>
              ))}
            </div>

            <Link href="/cadastro?plan=premium" className="w-full">
              <Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="w-5 h-5" />}
                className="w-full justify-center shadow-md hover:shadow-lg"
              >
                Experimentar 14 dias grátis
              </Button>
            </Link>
          </Card>
        </div>

        {/* FAQ Subsection */}
        <div className="mt-20">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
              Perguntas frequentes sobre a plataforma
            </h3>
            <p className="mt-2 text-sm text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)]">
              Tire suas dúvidas sobre o funcionamento do teste grátis, faturamento e segurança dos dados.
            </p>
          </div>

          <FAQAccordion />
        </div>
      </div>
    </section>
  );
};

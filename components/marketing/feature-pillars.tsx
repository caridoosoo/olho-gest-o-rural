import React from 'react';
import {
  FileCode,
  Beef,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  BarChart3,
  Scale,
  Calendar,
  Wind,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const FeaturePillars: React.FC = () => {
  const pillars = [
    {
      id: 'fiscal',
      badge: 'Gestão fiscal',
      title: 'Inteligência fiscal e NF-e sem digitação',
      description:
        'Elimine horas de digitação manual de notas fiscais. Envie o XML da SEFAZ e o OLHO extrai emitente, produtos e valores para você revisar antes de classificar nas 27 contas rurais. PDFs podem ser consultados e registrados manualmente.',
      icon: <FileCode className="h-6 w-6 text-primary" />,
      features: [
        'Leitor automático de XML SEFAZ com validação instantânea',
        'Auto-classificação em 27 categorias rurais (fertilizantes, defensivos, etc.)',
        'DRE rural e relatórios contábeis com exportação segura para Excel/CSV',
        'Conciliação de receitas e despesas por centro de custo e safra',
      ],
      highlight: 'Economize até 12 horas por semana em conciliação fiscal.',
    },
    {
      id: 'rebanho',
      badge: 'Zootecnia',
      title: 'Manejo zootécnico e pecuária de precisão',
      description:
        'Controle completo do rebanho bovino por brinco individual ou lotes. Monitore a evolução de peso, ganho médio diário e taxa de lotação por piquete em UA/ha em tempo real.',
      icon: <Beef className="h-6 w-6 text-[var(--olho-clay-600)]" />,
      features: [
        'Ficha individual por brinco eletrônico ou visual',
        'Histórico zootécnico: pesagens, vacinações e movimentações',
        'Cálculo automático de UA/ha por área de pastagem formada',
        'Segregação por categorias (bezerros, garrotes, novilhas, matrizes, touros)',
      ],
      highlight: 'Visibilidade exata do ganho de arrobas e giro do rebanho.',
    },
    {
      id: 'compliance',
      badge: 'Compliance',
      title: 'Conformidade documental e proteção legal',
      description:
        'Mantenha a fazenda 100% regular perante órgãos ambientais e fiscais. Acompanhe a vigência do CAR, CCIR, ITR, GTA e licenças com alertas preventivos antes do vencimento.',
      icon: <ShieldCheck className="h-6 w-6 text-primary" />,
      features: [
        'Alertas inteligentes de vencimento aos 30, 15 e 5 dias de antecedência',
        'Armazenamento centralizado de protocolos e comprovantes fiscais',
        'Status visual por selos de conformidade (vigente, a vencer, vencido)',
        'Histórico auditável para financiamentos bancários e auditorias rurais',
      ],
      highlight: 'Zero risco de multas ou impedimentos de crédito rural por prazos perdidos.',
    },
    {
      id: 'inteligencia',
      badge: 'Copilot com IA',
      title: 'Agrometeorologia e Copilot Agro com IA',
      description:
        'Inteligência agronômica de precisão conectada à sua propriedade. Calcule a janela de pulverização ideal através da física psicrométrica do Delta T e converse com o Copilot Agro para decisões rápidas.',
      icon: <Sparkles className="h-6 w-6 text-[var(--olho-amber-500)]" />,
      features: [
        'Cálculo psicrométrico do Delta T para evitar deriva e evaporação',
        'Previsão estendida de 7 dias com alertas de chuva na colheita e dessecação',
        'Copilot Agro alimentado por GPT-4o contextualizado nos dados da sua fazenda',
        'Recomendações diárias sintetizadas no Morning Brief matinal',
      ],
      highlight: 'Aplicações de defensivos no momento exato com máxima eficácia.',
    },
  ];

  return (
    <section id="recursos" className="py-20 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <Badge variant="success" size="md" className="mb-4">
            Pilares da plataforma
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Tudo o que sua fazenda precisa em um único sistema
          </h2>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            Projetado especialmente para a realidade do campo brasileiro: intuitivo para a equipe,
            robusto para a contabilidade e inteligente para a tomada de decisões.
          </p>
        </div>

        {/* 4 Storytelling Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {pillars.map((pillar) => (
            <Card
              key={pillar.id}
              variant="default"
              className="flex flex-col p-6 sm:p-8 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="rounded-xl bg-muted/60 p-3">
                  {pillar.icon}
                </div>
                <Badge variant="outline" size="sm">
                  {pillar.badge}
                </Badge>
              </div>

              <CardTitle className="text-xl sm:text-2xl font-bold mb-3">
                {pillar.title}
              </CardTitle>

              <CardDescription className="text-sm leading-relaxed mb-6">
                {pillar.description}
              </CardDescription>

              <div className="space-y-3 mb-6 flex-1">
                {pillar.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs font-medium text-foreground sm:text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 p-3.5 text-xs font-semibold text-primary">
                <Sparkles className="h-4 w-4 shrink-0 text-primary" />
                <span>{pillar.highlight}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

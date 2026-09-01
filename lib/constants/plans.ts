/**
 * OLHO Gestão Rural — Subscription Plans & Pricing Constants
 */

export interface PlanFeature {
  name: string;
  included: boolean;
  tooltip?: string;
}

export interface PlanDefinition {
  id: 'free' | 'premium';
  name: string;
  priceMonthly: number;
  currency: string;
  description: string;
  trialDays: number;
  features: PlanFeature[];
}

export const SUBSCRIPTION_PLANS: Record<'free' | 'premium', PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Gratuito',
    priceMonthly: 0,
    currency: 'BRL',
    description: 'Gestão básica de 1 fazenda para pequenos produtores.',
    trialDays: 0,
    features: [
      { name: '1 fazenda cadastrada', included: true },
      { name: 'Lançamento de notas fiscais e despesas', included: true },
      { name: 'Controle de rebanho e pesagens', included: true },
      { name: 'Controle de documentos e compliance', included: true },
      { name: 'Previsão do tempo e janela de pulverização', included: true },
      { name: 'Relatórios fiscais básicos', included: true },
      { name: 'Copilot Agro com IA (OpenAI)', included: false, tooltip: 'Exclusivo do plano Premium' },
      { name: 'Relatórios contábeis avançados e DRE', included: false, tooltip: 'Exclusivo do plano Premium' },
      { name: 'Múltiplas fazendas e consolidação', included: false, tooltip: 'Exclusivo do plano Premium' },
    ],
  },
  premium: {
    id: 'premium',
    name: 'Produtor Premium',
    priceMonthly: 97,
    currency: 'BRL',
    description: 'Inteligência artificial, multi-fazenda e análises avançadas.',
    trialDays: 14,
    features: [
      { name: 'Fazendas ilimitadas', included: true },
      { name: 'Lançamento de notas com auto-classificação inteligente', included: true },
      { name: 'Controle de rebanho e projeção zootécnica', included: true },
      { name: 'Controle de documentos com alertas automáticos', included: true },
      { name: 'Agrometeorologia avançada com Delta T e risco de deriva', included: true },
      { name: 'Relatórios avançados, DRE e exportação auditada', included: true },
      { name: 'Copilot Agro 24/7 com GPT-4o e contexto real da fazenda', included: true },
      { name: 'Central de atenção e próxima melhor ação diária', included: true },
      { name: 'Suporte prioritário via WhatsApp', included: true },
    ],
  },
};

export const PLANOS_ASSINATURA = {
  free: {
    id: 'free',
    nome: 'Gratuito',
    precoMensal: 0,
    moeda: 'BRL',
    descricao: 'Gestão básica de 1 fazenda para pequenos produtores.',
    trialDias: 0,
    limiteFazendas: 1,
    recursos: SUBSCRIPTION_PLANS.free.features,
  },
  premium: {
    id: 'premium',
    nome: 'Produtor Premium',
    precoMensal: 97,
    moeda: 'BRL',
    descricao: 'Inteligência artificial, multi-fazenda e análises avançadas.',
    trialDias: 14,
    limiteFazendas: Infinity,
    recursos: SUBSCRIPTION_PLANS.premium.features,
  },
};


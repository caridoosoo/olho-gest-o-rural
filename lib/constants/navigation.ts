/**
 * OLHO Gestão Rural — Navigation Hierarchy & Route Metadata
 */

import { UserRole } from '@/types/tenant.types';

export interface NavItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  icon: string; // Lucide icon name
  minRole?: UserRole;
  isPremium?: boolean;
  badge?: string;
  section?: 'principal' | 'operacao' | 'inteligencia' | 'sistema';
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  // Seção Principal
  {
    id: 'dashboard',
    title: 'Visão geral',
    subtitle: 'Cockpit e indicadores operacionais',
    href: '/dashboard',
    icon: 'LayoutDashboard',
    section: 'principal',
  },
  {
    id: 'lancar-nf',
    title: 'Lançar nota fiscal',
    subtitle: 'Importação XML e auto-categorização',
    href: '/dashboard/lancar-nf',
    icon: 'Receipt',
    minRole: 'manager',
    section: 'operacao',
  },
  {
    id: 'financeiro',
    title: 'Financeiro',
    subtitle: 'Gráficos de receitas, despesas e fluxo',
    href: '/dashboard/financeiro',
    icon: 'TrendingUp',
    section: 'operacao',
  },
  {
    id: 'categorias',
    title: 'Categorias contábeis',
    subtitle: '27 contas rurais e centros de custo',
    href: '/dashboard/categorias',
    icon: 'FolderTree',
    section: 'operacao',
  },
  {
    id: 'itens-manuais',
    title: 'Itens manuais',
    subtitle: 'Insumos e serviços personalizados',
    href: '/dashboard/itens-manuais',
    icon: 'Layers',
    minRole: 'manager',
    section: 'operacao',
  },
  {
    id: 'rebanho',
    title: 'Rebanho',
    subtitle: 'Controle de bovinos, pesagem e lotação',
    href: '/dashboard/rebanho',
    icon: 'Beef',
    section: 'operacao',
  },
  {
    id: 'documentos',
    title: 'Documentos',
    subtitle: 'Compliance, CAR, ITR, CCIR e licenças',
    href: '/dashboard/documentos',
    icon: 'FileCheck',
    section: 'operacao',
  },
  {
    id: 'clima',
    title: 'Clima e previsão',
    subtitle: 'Janela de pulverização e Delta T',
    href: '/dashboard/clima',
    icon: 'CloudSun',
    section: 'inteligencia',
  },
  {
    id: 'smart-map',
    title: 'Mapa inteligente',
    subtitle: 'Piquetes e rotação de pastagens',
    href: '/dashboard/smart-map',
    icon: 'Map',
    section: 'inteligencia',
  },
  {
    id: 'copilot',
    title: 'Copilot Agro',
    subtitle: 'Assistente com inteligência artificial',
    href: '/dashboard/copilot',
    icon: 'Sparkles',
    isPremium: true,
    badge: 'Premium',
    section: 'inteligencia',
  },
  {
    id: 'timeline',
    title: 'Linha do tempo',
    subtitle: 'Histórico cronológico da fazenda',
    href: '/dashboard/timeline',
    icon: 'History',
    section: 'inteligencia',
  },
  {
    id: 'relatorios',
    title: 'Relatórios',
    subtitle: 'Exportação CSV e balanços fiscais',
    href: '/dashboard/relatorios',
    icon: 'FileSpreadsheet',
    section: 'sistema',
  },
  {
    id: 'localizacao',
    title: 'Localização e sede',
    subtitle: 'Georreferenciamento e divisas',
    href: '/dashboard/localizacao',
    icon: 'MapPin',
    minRole: 'manager',
    section: 'sistema',
  },
  {
    id: 'assinatura',
    title: 'Plano e assinatura',
    subtitle: 'Gestão da assinatura Mercado Pago',
    href: '/dashboard/assinatura',
    icon: 'CreditCard',
    section: 'sistema',
  },
  {
    id: 'perfil',
    title: 'Meu perfil',
    subtitle: 'Dados cadastrais e segurança',
    href: '/dashboard/perfil',
    icon: 'User',
    section: 'sistema',
  },
];

export const NAV_SECTIONS: { id: string; title: string }[] = [
  { id: 'principal', title: 'Principal' },
  { id: 'operacao', title: 'Operações e campo' },
  { id: 'inteligencia', title: 'Inteligência agro' },
  { id: 'sistema', title: 'Gestão e sistema' },
];

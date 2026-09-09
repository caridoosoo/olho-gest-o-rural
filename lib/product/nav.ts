/**
 * OLHO Produto — navegação principal: 4 áreas, sem IA como aba.
 * Ícones são resolvidos no shell (lucide-react); aqui só dados testáveis.
 */
export interface ProductNavItem {
  id: 'inicio' | 'fazenda' | 'movimentacoes' | 'mais';
  label: string;
  href: string;
  icon: 'home' | 'map-pin' | 'arrow-left-right' | 'menu';
  description: string;
}

export const PRODUCT_NAV: ProductNavItem[] = [
  { id: 'inicio', label: 'Início', href: '/inicio', icon: 'home', description: 'Situação da fazenda' },
  { id: 'fazenda', label: 'Fazenda', href: '/fazenda', icon: 'map-pin', description: 'Propriedade e recursos' },
  { id: 'movimentacoes', label: 'Movimentações', href: '/movimentacoes', icon: 'arrow-left-right', description: 'Documentos e valores' },
  { id: 'mais', label: 'Mais', href: '/mais', icon: 'menu', description: 'Ajustes e conta' },
];

export function navItemForPath(pathname: string): ProductNavItem {
  return PRODUCT_NAV.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)) ?? PRODUCT_NAV[0];
}

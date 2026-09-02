import type { Metadata } from 'next';
import { MarketingHome } from '@/components/marketing/marketing-home';

export const metadata: Metadata = {
  title: 'OLHO Gestão Rural — Veja sua fazenda com outros olhos',
  description:
    'Gestão rural com registros conectados, rastreabilidade e contexto para decisões financeiras e operacionais.',
};

export default function HomePage() {
  return <MarketingHome />;
}

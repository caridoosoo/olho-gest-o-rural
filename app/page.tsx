import type { Metadata } from 'next';
import { MarketingHome } from '@/components/marketing/marketing-home';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://olho-gest-o-rural.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'OLHO Gestão Rural — Veja sua fazenda com outros olhos',
  description:
    'Gestão rural com registros conectados, rastreabilidade e contexto para decisões financeiras e operacionais.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: '/',
    siteName: 'OLHO Gestão Rural',
    title: 'OLHO Gestão Rural — Veja sua fazenda com outros olhos',
    description:
      'O OLHO organiza as informações da sua fazenda: documentos, financeiro, rebanho e clima com rastreabilidade.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OLHO Gestão Rural — Veja sua fazenda com outros olhos',
    description:
      'O OLHO organiza as informações da sua fazenda: documentos, financeiro, rebanho e clima com rastreabilidade.',
  },
};

export default function HomePage() {
  return <MarketingHome />;
}

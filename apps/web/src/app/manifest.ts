import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'OLHO Gestão Rural',
    short_name: 'OLHO Rural',
    description:
      'Gestão financeira, operacional e fiscal de propriedades rurais simples de campo e pronta para funcionar offline no curral.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#F2F0E8',
    theme_color: '#0C2218',
    orientation: 'portrait',
    lang: 'pt-BR',
    categories: ['finance', 'business', 'productivity'],
    icons: [
      {
        src: '/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}

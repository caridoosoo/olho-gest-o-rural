import type { Metadata, Viewport } from 'next';
import { Archivo, Public_Sans } from 'next/font/google';
import './globals.css';
import './studio.css';

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-ui',
  display: 'swap',
});

const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  weight: 'variable',
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://olho.agro'),
  title: 'OLHO Gestão Rural',
  description:
    'Do cupom amassado na caminhonete ao LCDPR pronto para o contador, em 1 toque. Caixa, notas fiscais, rebanho ADAPEC e conciliação bancária para a fazenda, com funcionamento sem sinal.',
  applicationName: 'OLHO Rural',
  openGraph: {
    title: 'OLHO Gestão Rural',
    description:
      'Caixa da fazenda, notas SEFAZ em 1 toque, espelho de rebanho ADAPEC, conciliação BB/Sicredi/Sicoob e LCDPR pronto para o contador.',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'OLHO Gestão Rural',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OLHO Gestão Rural',
    description:
      'Do cupom amassado na caminhonete ao LCDPR pronto para o contador, em 1 toque.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'OLHO Rural',
  },
  icons: {
    icon: [
      { url: '/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' },
      { url: '/icon-512.svg', sizes: '512x512', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0D2818' },
    { media: '(prefers-color-scheme: dark)', color: '#0D2818' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      data-escala="normal"
      className={`${publicSans.variable} ${archivo.variable}`}
    >
      <body>
        <a href="#main-content" className="skip-link">
          Pular para o conteúdo principal
        </a>
        {children}
      </body>
    </html>
  );
}

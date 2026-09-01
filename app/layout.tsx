import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'OLHO Gestão Rural — Plataforma Inteligente de Gestão Agropecuária',
    template: '%s | OLHO Gestão Rural',
  },
  description:
    'Sistema inteligente de gestão rural, controle de rebanho, inteligência fiscal, clima e tomada de decisão agropecuária.',
  robots: {
    index: false,
    follow: false,
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#1a4731',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={dmSans.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--surface-canvas)] text-[var(--cinza-900)] antialiased transition-colors duration-200 selection:bg-[var(--color-verde-200)] selection:text-[var(--color-verde-950)]">
        {children}
      </body>
    </html>
  );
}

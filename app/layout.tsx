import type { Metadata, Viewport } from 'next';
import { Fraunces, Geist, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono' });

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
  themeColor: '#102A1D',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={cn(geist.variable, fraunces.variable, plexMono.variable)} suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--surface-canvas)] text-[var(--olho-ink-900)] antialiased">
        {children}
      </body>
    </html>
  );
}

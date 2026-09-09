'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Home, MapPin, Menu, Sprout } from 'lucide-react';
import { PRODUCT_NAV, navItemForPath } from '@/lib/product/nav';

const ICONS = { home: Home, 'map-pin': MapPin, 'arrow-left-right': ArrowLeftRight, menu: Menu } as const;

export function ProductShell({
  farmName,
  children,
}: {
  farmName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const current = navItemForPath(pathname);

  return (
    <div className="min-h-screen bg-[var(--olho-paper-100)] text-[var(--olho-ink-900)]">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--olho-pine-900)] focus:px-4 focus:py-2 focus:text-white"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-40 border-b border-[var(--olho-line)] bg-[var(--olho-paper-50)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/inicio" aria-label="OLHO — Início" className="inline-flex items-center gap-1.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--olho-pine-900)] text-[var(--olho-paper-50)]">
              <Sprout className="h-4 w-4" aria-hidden />
            </span>
            <span className="font-[family-name:var(--font-fraunces)] text-xl font-semibold tracking-[-0.06em] text-[var(--olho-pine-900)]">
              OLHO
            </span>
          </Link>
          <p className="truncate text-sm font-medium text-[var(--olho-ink-600)]" aria-label={`Propriedade ativa: ${farmName}`}>
            {farmName}
          </p>
        </div>
        <nav aria-label="Navegação principal" className="hidden border-t border-[var(--olho-line)] sm:block">
          <div className="mx-auto flex max-w-3xl gap-1 px-4 sm:px-6">
            {PRODUCT_NAV.map((item) => {
              const active = current.id === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--olho-pine-700)] ${
                    active
                      ? 'border-[var(--olho-pine-700)] text-[var(--olho-pine-900)]'
                      : 'border-transparent text-[var(--olho-ink-600)] hover:text-[var(--olho-pine-900)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main id="conteudo" className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pb-16">
        {children}
      </main>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--olho-line)] bg-[var(--olho-paper-50)]/98 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <div className="grid grid-cols-4" role="list">
          {PRODUCT_NAV.map((item) => {
            const Icon = ICONS[item.icon];
            const active = current.id === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                role="listitem"
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--olho-pine-700)] ${
                  active ? 'text-[var(--olho-pine-900)]' : 'text-[var(--olho-ink-600)]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

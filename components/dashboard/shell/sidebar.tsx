'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Beef, CloudSun, CreditCard, FileCheck, FileSpreadsheet, FolderTree, History, Layers, LayoutDashboard, LogOut, Map, MapPin, Receipt, Sparkles, TrendingUp, User, X } from 'lucide-react';
import { MAIN_NAV_ITEMS, NAV_SECTIONS, type NavItem } from '@/lib/constants/navigation';
import { FarmSwitcher } from './farm-switcher';
import { signOutAction } from '@/app/actions/auth.actions';
import type { Farm } from '@/types/tenant.types';

const icons: Record<string, ComponentType<{ className?: string }>> = { LayoutDashboard, Receipt, TrendingUp, FolderTree, Layers, Beef, FileCheck, CloudSun, Map, Sparkles, History, FileSpreadsheet, MapPin, CreditCard, User };
interface SidebarProps { farms: Farm[]; currentFarm: Farm | null; isOpenMobile?: boolean; onCloseMobile?: () => void; }

export function Sidebar({ farms, currentFarm, isOpenMobile, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  return <>
    {isOpenMobile && <div role="presentation" aria-hidden="true" onClick={onCloseMobile} className="fixed inset-0 z-40 bg-[rgb(12_28_20_/_0.58)] lg:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-white/10 bg-[var(--olho-pine-900)] text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${isOpenMobile ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-[68px] items-center justify-between border-b border-white/10 px-5">
        <Link href="/dashboard" className="flex items-baseline gap-1.5" aria-label="OLHO — visão geral"><span className="font-[family-name:var(--font-fraunces)] text-[25px] font-semibold tracking-[-0.08em] text-white">OLHO</span><span className="mb-1 h-1.5 w-1.5 rounded-full bg-[var(--olho-clay-600)]" aria-hidden="true" /></Link>
        {onCloseMobile && <button type="button" onClick={onCloseMobile} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Fechar navegação"><X className="h-5 w-5" /></button>}
      </div>
      <div className="border-b border-white/10 px-3 py-4"><FarmSwitcher farms={farms} currentFarm={currentFarm} /></div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Navegação principal">
        {NAV_SECTIONS.map((section) => {
          const items = MAIN_NAV_ITEMS.filter((item) => item.section === section.id);
          if (!items.length) return null;
          return <div key={section.id} className="space-y-1"><h2 className="px-3 text-[10px] font-bold uppercase tracking-wider text-white/40">{section.title}</h2>{items.map((item: NavItem) => {
            const Icon = icons[item.icon] ?? LayoutDashboard;
            const active = item.href === '/dashboard' ? pathname === item.href : pathname.startsWith(item.href);
            return <Link key={item.id} href={item.href} onClick={onCloseMobile} className={`group mt-0.5 flex min-h-10 items-center justify-between rounded-xl px-3 text-xs font-semibold transition ${active ? 'bg-[var(--olho-sage-200)] text-[var(--olho-pine-950)]' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}><span className="flex min-w-0 items-center gap-2.5"><Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-sage-500)] group-hover:text-[var(--olho-sage-200)]'}`} /><span className="truncate">{item.title}</span></span>{item.badge && <span className="rounded-md bg-[var(--olho-amber-500)]/20 px-1.5 py-0.5 text-[9px] font-bold text-[var(--olho-amber-500)]">{item.badge}</span>}</Link>;
          })}</div>;
        })}
      </nav>
      <footer className="border-t border-white/10 p-3"><Link href="/dashboard/perfil" className="mb-1 flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"><User className="h-4 w-4 text-[var(--olho-sage-500)]" />Conta e segurança</Link><form action={signOutAction}><button type="submit" className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-xs font-semibold text-white/65 transition hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4 text-white/45" />Sair da conta</button></form></footer>
    </aside>
  </>;
}

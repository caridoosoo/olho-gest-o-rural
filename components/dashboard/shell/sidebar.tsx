'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Receipt,
  TrendingUp,
  FolderTree,
  Layers,
  Beef,
  FileCheck,
  CloudSun,
  Map,
  Sparkles,
  History,
  FileSpreadsheet,
  MapPin,
  CreditCard,
  User,
  LogOut,
  X,
} from 'lucide-react';
import { MAIN_NAV_ITEMS, NAV_SECTIONS, type NavItem } from '@/lib/constants/navigation';
import { FarmSwitcher } from './farm-switcher';
import { signOutAction } from '@/app/actions/auth.actions';
import type { Farm } from '@/types/tenant.types';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Receipt,
  TrendingUp,
  FolderTree,
  Layers,
  Beef,
  FileCheck,
  CloudSun,
  Map,
  Sparkles,
  History,
  FileSpreadsheet,
  MapPin,
  CreditCard,
  User,
};

interface SidebarProps {
  farms: Farm[];
  currentFarm: Farm | null;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ farms, currentFarm, isOpenMobile, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();

  const renderNavGroup = (sectionId: string, title: string) => {
    const items = MAIN_NAV_ITEMS.filter((item) => item.section === sectionId);
    if (items.length === 0) return null;

    return (
      <div key={sectionId} className="space-y-1">
        <h2 className="px-3 text-[10px] font-bold uppercase tracking-wider text-emerald-300/50">
          {title}
        </h2>
        <div className="space-y-0.5">
          {items.map((item: NavItem) => {
            const IconComponent = ICON_MAP[item.icon] || LayoutDashboard;
            const isActive =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onCloseMobile}
                className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-950/20'
                    : 'text-stone-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <IconComponent
                    className={`h-4 w-4 shrink-0 transition ${
                      isActive ? 'text-white' : 'text-emerald-400 group-hover:text-emerald-300'
                    }`}
                  />
                  <span className="truncate">{item.title}</span>
                </div>

                {item.badge && (
                  <span className="ml-2 rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          role="presentation"
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-stone-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0f2719] text-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white font-extrabold text-lg shadow-md shadow-emerald-950/40">
              O
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-white">OLHO</span>
              <span className="ml-1 text-[11px] font-medium text-emerald-400">Gestão Rural</span>
            </div>
          </Link>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Farm Switcher */}
        <div className="border-b border-white/10 p-3">
          <FarmSwitcher farms={farms} currentFarm={currentFarm} />
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 space-y-6 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-white/10">
          {NAV_SECTIONS.map((section) => renderNavGroup(section.id, section.title))}
        </div>

        {/* Footer Logout */}
        <div className="border-t border-white/10 p-3">
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-stone-300 transition hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut className="h-4 w-4 text-stone-400" />
              <span>Sair da conta</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}

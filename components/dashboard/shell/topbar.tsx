'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, Sun, Moon, Sparkles, MapPin, Receipt } from 'lucide-react';
import type { Farm, UserRole } from '@/types/tenant.types';

interface TopbarProps {
  currentFarm: Farm | null;
  currentRole: UserRole | null;
  onOpenMobileMenu?: () => void;
}

export function Topbar({ currentFarm, currentRole, onOpenMobileMenu }: TopbarProps) {
  const [fieldMode, setFieldMode] = useState(false);

  useEffect(() => {
    try {
      const isField = localStorage.getItem('olho_field_mode') === 'true';
      setFieldMode(isField);
      if (isField) {
        document.documentElement.setAttribute('data-field-mode', 'true');
      }
    } catch {
      // Ignore
    }
  }, []);

  const toggleFieldMode = () => {
    const next = !fieldMode;
    setFieldMode(next);
    try {
      localStorage.setItem('olho_field_mode', String(next));
      if (next) {
        document.documentElement.setAttribute('data-field-mode', 'true');
      } else {
        document.documentElement.removeAttribute('data-field-mode');
      }
    } catch {
      // Ignore
    }
  };

  const getRoleLabel = (role: UserRole | null) => {
    switch (role) {
      case 'owner':
        return 'Proprietário';
      case 'manager':
        return 'Gerente';
      case 'viewer':
        return 'Consultor';
      default:
        return 'Membro';
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-cinza-200/80 bg-surface-topbar/95 px-4 backdrop-blur-md dark:border-cinza-borda sm:px-6 transition-colors duration-200">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white lg:hidden"
          aria-label="Abrir menu lateral"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-stone-900 dark:text-white sm:text-base">
              {currentFarm?.name || 'Fazenda Principal'}
            </h1>
            {currentFarm?.municipality && (
              <span className="hidden items-center gap-1 rounded-md bg-stone-200/70 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300 md:inline-flex">
                <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                {currentFarm.municipality}/{currentFarm.state_code || ''}
              </span>
            )}
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Perfil: <span className="font-semibold text-emerald-700 dark:text-emerald-400">{getRoleLabel(currentRole)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Action: Lançar NF */}
        <Link
          href="/dashboard/lancar-nf"
          className="hidden items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:inline-flex"
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>Lançar NF</span>
        </Link>

        {/* Copilot Link */}
        <Link
          href="/dashboard/copilot"
          className="flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span className="hidden md:inline">Copilot Agro</span>
        </Link>

        {/* Modo Campo Toggle */}
        <button
          onClick={toggleFieldMode}
          title="Alternar Modo Campo de alto contraste para uso sob luz solar direta"
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
            fieldMode
              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300'
          }`}
        >
          {fieldMode ? <Sun className="h-3.5 w-3.5 text-amber-500" /> : <Moon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Modo campo</span>
        </button>
      </div>
    </header>
  );
}

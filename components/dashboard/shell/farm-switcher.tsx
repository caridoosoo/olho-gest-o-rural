'use client';

import React, { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { switchFarmAction } from '@/app/actions/tenant.actions';
import type { Farm } from '@/types/tenant.types';
import { Tractor, ChevronDown } from 'lucide-react';

interface FarmSwitcherProps {
  farms: Farm[];
  currentFarm: Farm | null;
}

export function FarmSwitcher({ farms, currentFarm }: FarmSwitcherProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSelectFarm = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const targetFarmId = e.target.value;
    if (!targetFarmId || targetFarmId === currentFarm?.id) return;

    startTransition(async () => {
      await switchFarmAction(targetFarmId);
      router.refresh();
    });
  };

  if (!farms || farms.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/80">
        <Tractor className="h-4 w-4 text-[var(--olho-sage-500)] shrink-0" />
        <span className="truncate font-medium">Fazenda padrão</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white transition hover:bg-white/10">
        <Tractor className="h-4 w-4 text-[var(--olho-sage-500)] shrink-0" />
        <div className="min-w-0 flex-1">
          <label htmlFor="farm-selector" className="sr-only">
            Selecionar fazenda
          </label>
          <select
            id="farm-selector"
            aria-label="Selecionar fazenda"
            disabled={isPending}
            value={currentFarm?.id || ''}
            onChange={handleSelectFarm}
            className="w-full cursor-pointer appearance-none bg-transparent text-xs font-semibold text-white outline-none truncate pr-4 disabled:opacity-60"
          >
            {farms.map((farm) => (
              <option key={farm.id} value={farm.id} className="bg-[var(--olho-pine-900)] text-white py-1">
                {farm.name} {farm.municipality ? `(${farm.municipality}/${farm.state_code || ''})` : ''}
              </option>
            ))}
          </select>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-white/60 shrink-0 pointer-events-none" />
      </div>
    </div>
  );
}

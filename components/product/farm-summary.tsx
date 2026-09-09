import { MapPin } from 'lucide-react';
import type { Farm } from '@/types/tenant.types';

export function FarmSummary({ farm, herdTotal, areasTotal }: { farm: Farm | null; herdTotal: number; areasTotal: number }) {
  if (!farm) return null;
  const location = [farm.municipality, farm.state_code].filter(Boolean).join(' · ');
  return (
    <section aria-label="Resumo da propriedade" className="rounded-2xl bg-[var(--olho-pine-900)] p-5 text-white sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
          <MapPin className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight">{farm.name}</h2>
          {location && <p className="mt-0.5 text-sm text-white/70">{location}</p>}
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-white/10 p-3">
          <dt className="text-xs text-white/65">Área</dt>
          <dd className="mt-0.5 text-lg font-semibold">
            {farm.area_hectares != null ? `${Number(farm.area_hectares).toLocaleString('pt-BR')} ha` : '—'}
          </dd>
        </div>
        <div className="rounded-xl bg-white/10 p-3">
          <dt className="text-xs text-white/65">Rebanho</dt>
          <dd className="mt-0.5 text-lg font-semibold">{herdTotal.toLocaleString('pt-BR')}</dd>
        </div>
        <div className="rounded-xl bg-white/10 p-3">
          <dt className="text-xs text-white/65">Áreas</dt>
          <dd className="mt-0.5 text-lg font-semibold">{areasTotal.toLocaleString('pt-BR')}</dd>
        </div>
      </dl>
    </section>
  );
}

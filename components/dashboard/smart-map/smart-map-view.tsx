'use client';

import React from 'react';
import type { Farm } from '@/types/tenant.types';
import type { Animal } from '@/types/herd.types';
import { formatarHectares, formatarNumero } from '@/lib/utils/formatters';
import { Map, Trees, ExternalLink, Activity, ArrowRightLeft, Layers, Compass } from 'lucide-react';

interface SmartMapViewProps {
  farm: Farm;
  animals: Animal[];
}

export function SmartMapView({ farm, animals }: SmartMapViewProps) {
  const areaTotal = farm.area_hectares || 1200;
  const areaPastagem = farm.pasture_hectares || Math.round(areaTotal * 0.65);
  const areaReserva = Math.round(areaTotal * 0.2); // 20% legal reserve
  const areaLavoura = Math.max(0, areaTotal - areaPastagem - areaReserva);

  const activeAnimals = animals.filter((a) => a.status === 'Ativo');
  const totalCabecas = activeAnimals.length;
  const taxaLotacao = areaPastagem > 0 ? (totalCabecas / areaPastagem).toFixed(2) : '0.00';

  // Dynamic Paddock calculation
  const p1Area = Math.round(areaPastagem * 0.3);
  const p2Area = Math.round(areaPastagem * 0.25);
  const p3Area = Math.round(areaPastagem * 0.25);
  const p4Area = Math.max(1, areaPastagem - p1Area - p2Area - p3Area);

  const piquetes = [
    {
      id: 1,
      nome: 'Piquete 1 — Sede & Maternidade',
      areaHa: p1Area,
      forrageira: 'Brachiaria Brizantha (Marandu)',
      status: 'Em Pastejo',
      animais: Math.round(totalCabecas * 0.4),
      diasOcupacao: 5,
      diasDescanso: 0,
    },
    {
      id: 2,
      nome: 'Piquete 2 — Represa & Baixada',
      areaHa: p2Area,
      forrageira: 'Panicum Maximum (Mombaça)',
      status: 'Em Descanso',
      animais: 0,
      diasOcupacao: 0,
      diasDescanso: 18,
    },
    {
      id: 3,
      nome: 'Piquete 3 — Chapadão Alto',
      areaHa: p3Area,
      forrageira: 'Brachiaria Brizantha',
      status: 'Em Pastejo',
      animais: Math.round(totalCabecas * 0.6),
      diasOcupacao: 8,
      diasDescanso: 0,
    },
    {
      id: 4,
      nome: 'Piquete 4 — Divisa Sul',
      areaHa: p4Area,
      forrageira: 'Brachiaria Piatã',
      status: 'Vedação / Adubação',
      animais: 0,
      diasOcupacao: 0,
      diasDescanso: 35,
    },
  ];

  const lat = farm.latitude ?? -11.7297;
  const lng = farm.longitude ?? -49.0678;

  return (
    <div className="space-y-6">
      {/* 1. Spatial Land Use Metrics Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Área total da fazenda
          </span>
          <div className="mt-1 text-xl font-extrabold text-stone-900 dark:text-white">
            {formatarHectares(areaTotal)}
          </div>
          <span className="text-[10px] text-stone-400">100% território</span>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Pastagens formadas
          </span>
          <div className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatarHectares(areaPastagem)}
          </div>
          <span className="text-[10px] text-stone-400">
            {((areaPastagem / areaTotal) * 100).toFixed(0)}% da propriedade
          </span>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Reserva legal & APP
          </span>
          <div className="mt-1 text-xl font-extrabold text-teal-600 dark:text-teal-400">
            {formatarHectares(areaReserva)}
          </div>
          <span className="text-[10px] text-stone-400">Compliance Código Florestal</span>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Lavouras / Outras
          </span>
          <div className="mt-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">
            {formatarHectares(areaLavoura)}
          </div>
          <span className="text-[10px] text-stone-400">Agricultura e ILP</span>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Taxa de lotação atual
          </span>
          <div className="mt-1 text-xl font-extrabold text-purple-600 dark:text-purple-400">
            {taxaLotacao} <span className="text-xs font-normal">cab/ha</span>
          </div>
          <span className="text-[10px] text-stone-400">{totalCabecas} cabeças ativas</span>
        </div>
      </div>

      {/* 2. Satellite Coordinates Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900/50 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-white">
              Sede e coordenadas geodésicas (SIRGAS 2000)
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Latitude: <strong>{lat.toFixed(4)}</strong> • Longitude: <strong>{lng.toFixed(4)}</strong> • {farm.municipality || 'Gurupi'}/{farm.state_code || 'TO'}
            </p>
          </div>
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Visualizar no satélite Google Earth / Maps</span>
        </a>
      </div>

      {/* 3. Paddock Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
            Topologia de piquetes e manejo rotacionado de pastagens
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {piquetes.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-stone-800 dark:bg-stone-900/50"
            >
              <div>
                <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                  <h4 className="text-xs font-bold text-stone-900 dark:text-white leading-snug">
                    {p.nome}
                  </h4>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold whitespace-nowrap ${
                      p.status === 'Em Pastejo'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : p.status === 'Em Descanso'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Área:</span>
                    <strong className="text-stone-900 dark:text-white">{p.areaHa} ha</strong>
                  </div>
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Forrageira:</span>
                    <strong className="text-stone-900 dark:text-white text-[11px] truncate max-w-[130px]" title={p.forrageira}>
                      {p.forrageira}
                    </strong>
                  </div>
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Lotação:</span>
                    <strong className="text-stone-900 dark:text-white">
                      {p.animais > 0 ? `${p.animais} animais` : 'Pasto em repouso'}
                    </strong>
                  </div>
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Manejo rotativo:</span>
                    <strong className="text-stone-900 dark:text-white">
                      {p.animais > 0 ? `${p.diasOcupacao}d ocupação` : `${p.diasDescanso}d descanso`}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-stone-100 pt-3 dark:border-stone-800">
                <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <span className="flex items-center gap-1">
                    <ArrowRightLeft className="h-3 w-3" /> Rotacionar lote
                  </span>
                  <span>Capim vigoroso</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

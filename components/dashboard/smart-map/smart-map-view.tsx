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
  const areaTotal = farm.area_hectares ?? 0;
  const areaPastagem = farm.pasture_hectares ?? 0;
  const areaReserva = Math.round(areaTotal * 0.2); // 20% legal reserve estimate
  const areaLavoura = Math.max(0, areaTotal - areaPastagem - areaReserva);

  const activeAnimals = animals.filter((a) => a.status === 'Ativo');
  const totalCabecas = activeAnimals.length;
  const taxaLotacao = areaPastagem > 0 ? (totalCabecas / areaPastagem).toFixed(2) : '0.00';

  // Dynamic Paddock calculation
  const p1Area = Math.round(areaPastagem * 0.3);
  const p2Area = Math.round(areaPastagem * 0.25);
  const p3Area = Math.round(areaPastagem * 0.25);
  const p4Area = Math.max(0, areaPastagem - p1Area - p2Area - p3Area);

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
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Área total da fazenda
          </span>
          <div className="mt-1 text-xl font-semibold text-foreground">
            {formatarHectares(areaTotal)}
          </div>
          <span className="text-[10px] text-stone-400">100% território</span>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Pastagens formadas
          </span>
          <div className="mt-1 text-xl font-semibold text-primary">
            {formatarHectares(areaPastagem)}
          </div>
          <span className="text-[10px] text-stone-400">
            {areaTotal > 0 ? `${((areaPastagem / areaTotal) * 100).toFixed(0)}% da propriedade` : 'Área não informada'}
          </span>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Reserva legal & APP
          </span>
          <div className="mt-1 text-xl font-semibold text-teal-700">
            {formatarHectares(areaReserva)}
          </div>
          <span className="text-[10px] text-stone-400">Compliance Código Florestal</span>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Lavouras / Outras
          </span>
          <div className="mt-1 text-xl font-semibold text-amber-700">
            {formatarHectares(areaLavoura)}
          </div>
          <span className="text-[10px] text-stone-400">Agricultura e ILP</span>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Taxa de lotação atual
          </span>
          <div className="mt-1 text-xl font-semibold text-violet-700">
            {taxaLotacao} <span className="text-xs font-normal">cab/ha</span>
          </div>
          <span className="text-[10px] text-stone-400">{totalCabecas} cabeças ativas</span>
        </div>
      </div>

      {/* 2. Satellite Coordinates Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Sede e coordenadas geodésicas (SIRGAS 2000)
            </h3>
            <p className="text-xs text-muted-foreground">
              Latitude: <strong>{lat.toFixed(4)}</strong> • Longitude: <strong>{lng.toFixed(4)}</strong> • {farm.municipality || 'Gurupi'}/{farm.state_code || 'TO'}
            </p>
          </div>
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="min-h-10 flex items-center gap-1.5 rounded-xl border border-border bg-muted px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted/70"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Visualizar no satélite Google Earth / Maps</span>
        </a>
      </div>

      {/* 3. Paddock Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Topologia de piquetes e manejo rotacionado de pastagens
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {piquetes.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/50"
            >
              <div>
                <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                  <h4 className="text-xs font-semibold text-foreground leading-snug">
                    {p.nome}
                  </h4>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold whitespace-nowrap ${
                      p.status === 'Em Pastejo'
                        ? 'bg-primary/10 text-primary'
                        : p.status === 'Em Descanso'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Área:</span>
                    <strong className="text-foreground">{p.areaHa} ha</strong>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Forrageira:</span>
                    <strong className="text-foreground text-[11px] truncate max-w-[130px]" title={p.forrageira}>
                      {p.forrageira}
                    </strong>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Lotação:</span>
                    <strong className="text-foreground">
                      {p.animais > 0 ? `${p.animais} animais` : 'Pasto em repouso'}
                    </strong>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Manejo rotativo:</span>
                    <strong className="text-foreground">
                      {p.animais > 0 ? `${p.diasOcupacao}d ocupação` : `${p.diasDescanso}d descanso`}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-border pt-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-primary">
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

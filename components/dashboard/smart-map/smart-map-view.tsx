'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, LayerGroup, TileLayer } from 'leaflet';
import type { Farm } from '@/types/tenant.types';
import type { Animal } from '@/types/herd.types';
import type { FarmArea, FarmAreaGeometry, FarmAreaType, GeoPoint, SaveFarmAreaDTO } from '@/types/farm-area.types';
import { deleteFarmAreaAction, saveFarmAreaAction } from '@/app/actions/farm-areas.actions';
import { formatarHectares } from '@/lib/utils/formatters';
import { Compass, ExternalLink, Layers, Map as MapIcon, MapPinned, Pencil, Plus, Satellite, Save, Trash2, X } from 'lucide-react';

interface SmartMapViewProps { farm: Farm; animals: Animal[]; initialAreas: FarmArea[]; canEdit: boolean; }
type MapMode = 'satellite' | 'streets';

const AREA_TYPE_LABELS: Record<FarmAreaType, string> = {
  curral: 'Curral / instalações', lavoura: 'Lavoura', pastagem: 'Pastagem', reserva: 'Reserva / APP',
  sede: 'Sede', estrada: 'Estrada', agua: 'Água', outro: 'Outro',
};
const AREA_COLORS: Record<FarmAreaType, string> = {
  curral: '#A9533D', lavoura: '#C88A2E', pastagem: '#1F6B49', reserva: '#719B78',
  sede: '#102A1D', estrada: '#4F5E54', agua: '#3F7180', outro: '#4F5E54',
};

function geometryAreaHectares(geometry: FarmAreaGeometry): number {
  const ring = geometry.coordinates[0];
  if (ring.length < 4) return 0;
  const latitude = ring.reduce((sum, [, pointLat]) => sum + pointLat, 0) / ring.length;
  const metersPerDegreeX = 111320 * Math.cos((latitude * Math.PI) / 180);
  const metersPerDegreeY = 110540;
  let area = 0;
  for (let index = 0; index < ring.length - 1; index += 1) {
    const [lngA, latA] = ring[index]; const [lngB, latB] = ring[index + 1];
    area += (lngA * metersPerDegreeX) * (latB * metersPerDegreeY) - (lngB * metersPerDegreeX) * (latA * metersPerDegreeY);
  }
  return Math.abs(area / 2) / 10000;
}

function toGeometry(points: GeoPoint[]): FarmAreaGeometry {
  const first = points[0]; const last = points[points.length - 1];
  const ring = first && last && first[0] === last[0] && first[1] === last[1] ? points : [...points, first];
  return { type: 'Polygon', coordinates: [ring] };
}

export function SmartMapView({ farm, animals, initialAreas, canEdit }: SmartMapViewProps) {
  const [areas, setAreas] = useState(initialAreas);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapStatus, setMapStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mapMode, setMapMode] = useState<MapMode>('satellite');
  const [draftPoints, setDraftPoints] = useState<GeoPoint[]>([]);
  const [draft, setDraft] = useState<Partial<SaveFarmAreaDTO>>({ areaType: 'outro', color: AREA_COLORS.outro });
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null);
  const mapElementRef = useRef<HTMLDivElement>(null); const mapRef = useRef<LeafletMap | null>(null);
  const layersRef = useRef<LayerGroup | null>(null); const baseLayersRef = useRef<{ satellite: TileLayer; streets: TileLayer } | null>(null); const activeBaseLayerRef = useRef<TileLayer | null>(null); const drawingRef = useRef(false); const pointsRef = useRef<GeoPoint[]>([]);

  const activeAnimals = animals.filter((animal) => animal.status === 'Ativo').length;
  const mappedByType = useMemo(() => areas.reduce((result, area) => {
    result[area.area_type] = (result[area.area_type] ?? 0) + geometryAreaHectares(area.geometry); return result;
  }, {} as Partial<Record<FarmAreaType, number>>), [areas]);
  const areaTotal = farm.area_hectares ?? 0; const areaPastagem = mappedByType.pastagem || farm.pasture_hectares || 0;
  const areaReserva = mappedByType.reserva ?? 0; const areaLavoura = mappedByType.lavoura ?? 0;
  const taxaLotacao = areaPastagem > 0 ? (activeAnimals / areaPastagem).toFixed(2) : '0.00';
  const lat = farm.latitude as number; const lng = farm.longitude as number;
  const selectedArea = areas.find((area) => area.id === selectedId) ?? null;

  useEffect(() => {
    let disposed = false;
    setMapStatus('loading');
    void import('leaflet').then((L) => {
      if (disposed || !mapElementRef.current || mapRef.current) return;
      const map = L.map(mapElementRef.current, { doubleClickZoom: false }).setView([lat, lng], 15);
      const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri', maxZoom: 19 });
      const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 });
      [satellite, streets].forEach((tileLayer) => {
        let tileErrorCount = 0;
        tileLayer.on('tileload', () => { if (!disposed && tileLayer === activeBaseLayerRef.current) setMapStatus('ready'); });
        tileLayer.on('tileerror', () => { tileErrorCount += 1; if (!disposed && tileLayer === activeBaseLayerRef.current && tileErrorCount >= 2) setMapStatus('error'); });
      });
      baseLayersRef.current = { satellite, streets }; activeBaseLayerRef.current = satellite; satellite.addTo(map);
      layersRef.current = L.layerGroup().addTo(map);
      map.on('click', (event) => {
        if (!drawingRef.current) return;
        const next = [...pointsRef.current, [event.latlng.lng, event.latlng.lat] as GeoPoint]; pointsRef.current = next; setDraftPoints(next);
      });
      mapRef.current = map; setMapReady(true); setTimeout(() => map.invalidateSize(), 100);
    });
    return () => { disposed = true; mapRef.current?.remove(); mapRef.current = null; baseLayersRef.current = null; activeBaseLayerRef.current = null; };
  }, [lat, lng]);

  function switchMapMode(nextMode: MapMode) {
    const map = mapRef.current; const baseLayers = baseLayersRef.current; if (!map || !baseLayers || nextMode === mapMode) return;
    const nextLayer = baseLayers[nextMode]; const currentLayer = activeBaseLayerRef.current;
    if (currentLayer) map.removeLayer(currentLayer);
    setMapStatus('loading'); nextLayer.addTo(map); activeBaseLayerRef.current = nextLayer; setMapMode(nextMode); map.invalidateSize();
  }

  useEffect(() => {
    let disposed = false;
    void import('leaflet').then((L) => {
      if (disposed || !layersRef.current || !mapRef.current) return;
      layersRef.current.clearLayers();
      areas.forEach((area) => {
        const polygon = L.polygon(area.geometry.coordinates[0].map(([areaLng, areaLat]) => [areaLat, areaLng] as [number, number]), { color: area.color, fillColor: area.color, fillOpacity: selectedId === area.id ? 0.42 : 0.2, weight: selectedId === area.id ? 4 : 2 });
        polygon.bindTooltip(`${area.name} · ${AREA_TYPE_LABELS[area.area_type]}`, { sticky: true });
        polygon.on('click', () => { setSelectedId(area.id); setDraft({ ...area, farmId: farm.id, areaType: area.area_type }); }); polygon.addTo(layersRef.current!);
      });
      if (draftPoints.length >= 2) L.polyline(draftPoints.map(([pointLng, pointLat]) => [pointLat, pointLng] as [number, number]), { color: '#17211B', dashArray: '6 6' }).addTo(layersRef.current!);
    });
    return () => { disposed = true; };
  }, [areas, selectedId, draftPoints, farm.id, mapReady]);

  function startDrawing(area?: FarmArea) {
    if (!canEdit) return;
    const points = area ? area.geometry.coordinates[0].slice(0, -1) : []; pointsRef.current = points; setDraftPoints(points);
    setDraft(area ? { ...area, farmId: farm.id, areaType: area.area_type } : { farmId: farm.id, areaType: 'outro', color: AREA_COLORS.outro }); setSelectedId(area?.id ?? null);
    drawingRef.current = true; setDrawing(true); setMessage(area ? 'Clique no mapa para redesenhar os limites. Depois conclua o desenho.' : 'Clique no mapa para adicionar os pontos da área.');
  }
  function cancelDrawing() { drawingRef.current = false; pointsRef.current = []; setDraftPoints([]); setDrawing(false); setMessage(null); }
  function finishDrawing() { if (draftPoints.length < 3) return; drawingRef.current = false; setDrawing(false); setDraft((current) => ({ ...current, geometry: toGeometry(draftPoints), color: current.color || AREA_COLORS[current.areaType || 'outro'] })); setMessage('Revise os dados ao lado e salve a área.'); }
  async function saveDraft() {
    if (!draft.name?.trim() || !draft.geometry || !draft.areaType) { setMessage('Informe um nome e conclua o desenho antes de salvar.'); return; }
    setBusy(true);
    const payload: SaveFarmAreaDTO = { id: draft.id, farmId: farm.id, name: draft.name, areaType: draft.areaType, crop: draft.crop ?? null, notes: draft.notes ?? null, color: draft.color || AREA_COLORS[draft.areaType], geometry: draft.geometry };
    const result = await saveFarmAreaAction(payload); setBusy(false);
    if (!result.success || !result.data) { setMessage(result.error ?? 'Não foi possível salvar a área.'); return; }
    setAreas((current) => draft.id ? current.map((area) => area.id === result.data!.id ? result.data! : area) : [...current, result.data!]); setSelectedId(result.data.id); cancelDrawing(); setDraft({ ...result.data, farmId: farm.id, areaType: result.data.area_type }); setMessage('Área salva com sucesso.');
  }
  async function archiveSelected() {
    if (!selectedArea || !window.confirm(`Arquivar a área “${selectedArea.name}”?`)) return;
    setBusy(true); const result = await deleteFarmAreaAction(farm.id, selectedArea.id); setBusy(false);
    if (!result.success) { setMessage(result.error ?? 'Não foi possível arquivar a área.'); return; }
    setAreas((current) => current.filter((area) => area.id !== selectedArea.id)); setSelectedId(null); setDraft({ areaType: 'outro', color: AREA_COLORS.outro }); setMessage('Área arquivada.');
  }

  return <div className="space-y-6">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <Metric label="Área total da fazenda" value={formatarHectares(areaTotal)} detail="Informada no cadastro" />
      <Metric label="Pastagens mapeadas" value={formatarHectares(areaPastagem)} detail={mappedByType.pastagem ? 'Calculada pelos desenhos' : 'Cadastro da fazenda'} primary />
      <Metric label="Reserva legal & APP" value={formatarHectares(areaReserva)} detail={areaReserva ? 'Áreas desenhadas' : 'Nenhuma área classificada'} teal />
      <Metric label="Lavouras mapeadas" value={formatarHectares(areaLavoura)} detail={areaLavoura ? 'Áreas desenhadas' : 'Nenhuma área classificada'} amber />
      <Metric label="Taxa de lotação atual" value={`${taxaLotacao} cab/ha`} detail={`${activeAnimals} cabeças ativas`} violet />
    </div>
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Compass className="h-5 w-5" /></div><div><h3 className="text-sm font-semibold text-foreground">Sede e coordenadas geodésicas (SIRGAS 2000)</h3><p className="text-xs text-muted-foreground">Latitude: <strong>{lat.toFixed(4)}</strong> • Longitude: <strong>{lng.toFixed(4)}</strong> • {farm.municipality || 'Município não informado'}/{farm.state_code || 'UF'}</p></div></div><a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noreferrer" className="min-h-10 flex items-center gap-1.5 rounded-xl border border-border bg-muted px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted/70"><ExternalLink className="h-3.5 w-3.5" /> Visualizar no satélite Google Earth / Maps</a></div>
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /><div><h3 className="text-sm font-semibold text-foreground">Mapa editável da propriedade</h3><p className="text-xs text-muted-foreground">Satélite mostra talhões, estradas e estruturas mesmo fora da área urbana.</p></div></div><div className="flex flex-wrap items-center gap-2"><div className="inline-flex rounded-xl border border-border bg-muted p-1" role="group" aria-label="Camada do mapa"><button type="button" onClick={() => switchMapMode('satellite')} aria-pressed={mapMode === 'satellite'} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mapMode === 'satellite' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}><Satellite className="h-3.5 w-3.5" /> Satélite</button><button type="button" onClick={() => switchMapMode('streets')} aria-pressed={mapMode === 'streets'} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mapMode === 'streets' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}><MapIcon className="h-3.5 w-3.5" /> Ruas</button></div>{canEdit && <button type="button" onClick={() => startDrawing()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"><Plus className="h-4 w-4" /> Nova área</button>}</div></div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]"><div className="relative min-h-[560px] bg-[var(--olho-mist)]"><div ref={mapElementRef} className="absolute inset-0 z-0" />{mapStatus === 'loading' && <div className="pointer-events-none absolute bottom-4 left-4 z-[450] rounded-lg border border-border bg-card/90 px-3 py-2 text-xs text-muted-foreground shadow-sm">Carregando mapa base…</div>}{mapStatus === 'error' && <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[var(--olho-mist)]/95 p-6 text-center"><div className="max-w-xs"><MapPinned className="mx-auto mb-3 h-7 w-7 text-primary" /><h4 className="text-sm font-semibold text-foreground">Não foi possível carregar o mapa base</h4><p className="mt-2 text-xs leading-5 text-muted-foreground">Verifique a conexão e tente novamente. Os dados e áreas cadastradas continuam seguros.</p><button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90">Tentar novamente</button></div></div>}{drawing && <div className="absolute left-4 top-4 z-[500] flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/95 p-3 text-xs shadow-lg"><MapPinned className="h-4 w-4 text-primary" /><span>{draftPoints.length} ponto(s) marcado(s)</span><button type="button" onClick={finishDrawing} disabled={draftPoints.length < 3} className="rounded-lg bg-primary px-3 py-1.5 font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">Concluir desenho</button><button type="button" onClick={cancelDrawing} className="rounded-lg border border-border px-3 py-1.5 font-semibold">Cancelar</button></div>}</div>
        <aside className="border-t border-border p-5 lg:border-l lg:border-t-0"><div className="mb-4 flex items-center justify-between"><h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Áreas cadastradas ({areas.length})</h4>{!canEdit && <span className="text-[10px] text-muted-foreground">Somente leitura</span>}</div>{areas.length === 0 ? <div className="rounded-xl border border-dashed border-border p-5 text-center"><MapPinned className="mx-auto mb-2 h-5 w-5 text-muted-foreground" /><p className="text-xs text-muted-foreground">Nenhuma área desenhada ainda.</p><p className="mt-1 text-[11px] text-muted-foreground">A conta mestre ou o gestor pode começar pelo botão “Nova área”.</p></div> : <div className="space-y-2">{areas.map((area) => <button key={area.id} type="button" onClick={() => { setSelectedId(area.id); setDraft({ ...area, farmId: farm.id, areaType: area.area_type }); }} className={`w-full rounded-xl border p-3 text-left transition ${selectedId === area.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}><div className="flex items-start justify-between gap-2"><span className="text-sm font-semibold text-foreground">{area.name}</span><span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: area.color }} /></div><span className="text-[11px] text-muted-foreground">{AREA_TYPE_LABELS[area.area_type]} · {geometryAreaHectares(area.geometry).toFixed(2)} ha</span>{area.crop && <span className="mt-1 block text-[11px] text-muted-foreground">Cultura: {area.crop}</span>}</button>)}</div>}{(selectedArea || draft.geometry) && <div className="mt-5 border-t border-border pt-4"><div className="mb-3 flex items-center justify-between"><h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Detalhes da área</h4><button type="button" onClick={() => { setSelectedId(null); setDraft({ areaType: 'outro', color: AREA_COLORS.outro }); }} aria-label="Fechar detalhes"><X className="h-4 w-4 text-muted-foreground" /></button></div>{canEdit ? <><label className="mb-3 block text-xs font-medium">Nome<input value={draft.name ?? ''} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Ex.: Curral principal" className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></label><label className="mb-3 block text-xs font-medium">Tipo<select value={draft.areaType ?? 'outro'} onChange={(event) => { const type = event.target.value as FarmAreaType; setDraft((current) => ({ ...current, areaType: type, color: AREA_COLORS[type] })); }} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">{Object.entries(AREA_TYPE_LABELS).map(([type, label]) => <option key={type} value={type}>{label}</option>)}</select></label><label className="mb-3 block text-xs font-medium">Cultura / uso específico<input value={draft.crop ?? ''} onChange={(event) => setDraft((current) => ({ ...current, crop: event.target.value }))} placeholder="Ex.: Soja, milho, capim..." className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></label><label className="mb-3 block text-xs font-medium">Observações<textarea value={draft.notes ?? ''} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} rows={2} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label><div className="flex gap-2"><button type="button" onClick={saveDraft} disabled={busy || !draft.geometry} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"><Save className="h-3.5 w-3.5" /> {busy ? 'Salvando...' : 'Salvar área'}</button>{selectedArea && <button type="button" onClick={() => startDrawing(selectedArea)} disabled={busy} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-3 py-2 text-xs font-semibold" title="Redesenhar limites"><Pencil className="h-3.5 w-3.5" /></button>}{selectedArea && <button type="button" onClick={archiveSelected} disabled={busy} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[var(--olho-clay-600)]/30 px-3 py-2 text-xs font-semibold text-[var(--olho-clay-600)]"><Trash2 className="h-3.5 w-3.5" /></button>}</div></> : <p className="text-xs text-muted-foreground">Você pode visualizar os limites e detalhes. A edição está liberada para proprietário e gestor.</p>}</div>}{message && <p className="mt-4 rounded-lg bg-muted p-3 text-xs text-muted-foreground">{message}</p>}</aside>
      </div>
    </section>
  </div>;
}

function Metric({ label, value, detail, primary, teal, amber, violet }: { label: string; value: string; detail: string; primary?: boolean; teal?: boolean; amber?: boolean; violet?: boolean }) {
  const color = primary ? 'text-primary' : teal ? 'text-[var(--olho-pine-700)]' : amber ? 'text-[var(--olho-amber-500)]' : violet ? 'text-[var(--olho-sky-600)]' : 'text-foreground';
  return <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span><div className={`mt-1 text-xl font-semibold ${color}`}>{value}</div><span className="text-[10px] text-[var(--olho-ink-600)]">{detail}</span></div>;
}


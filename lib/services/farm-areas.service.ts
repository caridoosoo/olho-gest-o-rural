import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type { FarmArea, FarmAreaGeometry, GeoPoint, SaveFarmAreaDTO } from '@/types/farm-area.types';

function isPoint(value: unknown): value is GeoPoint {
  return Array.isArray(value) && value.length === 2 && Number.isFinite(Number(value[0])) && Number.isFinite(Number(value[1]))
    && Number(value[0]) >= -180 && Number(value[0]) <= 180 && Number(value[1]) >= -90 && Number(value[1]) <= 90;
}

function validateGeometry(geometry: FarmAreaGeometry): FarmAreaGeometry {
  if (geometry?.type !== 'Polygon' || !Array.isArray(geometry.coordinates) || geometry.coordinates.length !== 1) {
    throw new Error('Desenhe uma área poligonal válida.');
  }
  const ring = geometry.coordinates[0];
  if (ring.length < 4 || !ring.every(isPoint)) throw new Error('A área precisa ter pelo menos três pontos.');
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) throw new Error('Feche o desenho antes de salvar.');
  return { type: 'Polygon', coordinates: [ring.map(([lng, lat]) => [Number(lng), Number(lat)])] };
}

function validateColor(color: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error('Escolha uma cor válida para a área.');
  return color;
}

export class FarmAreasService {
  private client: SupabaseClient<Database>;

  constructor(client: any) {
    this.client = client;
  }

  async loadAreas(farmId: string): Promise<FarmArea[]> {
    const { data, error } = await this.client.from('farm_areas').select('*').eq('farm_id', farmId).is('deleted_at', null).order('created_at');
    if (error) throw new Error(`Falha ao carregar áreas do mapa: ${error.message}`);
    return (data ?? []) as unknown as FarmArea[];
  }

  async saveArea(dto: SaveFarmAreaDTO, userId: string): Promise<FarmArea> {
    const name = dto.name.trim();
    if (name.length < 1 || name.length > 120) throw new Error('Informe um nome de área entre 1 e 120 caracteres.');
    const geometry = validateGeometry(dto.geometry);
    const color = validateColor(dto.color);
    const base = {
      farm_id: dto.farmId,
      name,
      area_type: dto.areaType,
      crop: dto.crop?.trim() || null,
      notes: dto.notes?.trim() || null,
      color,
      geometry: geometry as unknown as Database['public']['Tables']['farm_areas']['Insert']['geometry'],
      updated_at: new Date().toISOString(),
    };

    if (dto.id) {
      const { data, error } = await this.client.from('farm_areas').update(base).eq('id', dto.id).eq('farm_id', dto.farmId).select('*').single();
      if (error || !data) throw new Error(`Falha ao atualizar área: ${error?.message ?? 'registro não encontrado'}`);
      return data as unknown as FarmArea;
    }

    const { data, error } = await this.client.from('farm_areas').insert({ ...base, created_by: userId }).select('*').single();
    if (error || !data) throw new Error(`Falha ao criar área: ${error?.message ?? 'registro não criado'}`);
    return data as unknown as FarmArea;
  }

  async deleteArea(farmId: string, areaId: string): Promise<void> {
    const { error } = await this.client.from('farm_areas').update({ deleted_at: new Date().toISOString() }).eq('id', areaId).eq('farm_id', farmId).is('deleted_at', null);
    if (error) throw new Error(`Falha ao remover área: ${error.message}`);
  }
}

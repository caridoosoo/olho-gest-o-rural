/**
 * OLHO Gestão Rural — Livestock & Herd Domain Service
 * Zootechnical metrics, stocking rate (UA/ha), cattle records CRUD and CSV export.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type {
  Animal,
  AnimalCategory,
  AnimalStatus,
  HerdMetrics,
  HerdFilter,
  CreateAnimalDTO,
  UpdateAnimalDTO,
} from '@/types/herd.types';
import { gerarConteudoCSV } from '@/lib/utils/export';

export class HerdService {
  private client: SupabaseClient<Database>;

  constructor(client: SupabaseClient<Database>) {
    this.client = client;
  }

  /**
   * Computes comprehensive zootechnical metrics and pasture stocking rate (UA/ha).
   */
  calculateHerdMetrics(animals: Animal[], pastureHectares: number | null = null): HerdMetrics {
    const active = animals.filter((a) => a.status === 'Ativo');
    const sold = animals.filter((a) => a.status === 'Vendido');
    const dead = animals.filter((a) => a.status === 'Morto');

    const matrizes = active.filter((a) => a.category === 'Vaca' || a.category === 'Novilha').length;
    const bulls = active.filter((a) => a.category === 'Touro').length;
    const calves = active.filter((a) => a.category === 'Bezerra' || a.category === 'Bezerro').length;
    const heifers = active.filter((a) => a.category === 'Novilha' || a.category === 'Garrote').length;
    const steers = active.filter((a) => a.category === 'Boi').length;

    // Weight average
    const withWeight = active.filter((a) => a.weight_kg != null && a.weight_kg > 0);
    const totalWeight = withWeight.reduce((acc, a) => acc + (a.weight_kg || 0), 0);
    const averageWeightKg = withWeight.length > 0 ? totalWeight / withWeight.length : 0;

    // Stocking rate UA (Unidade Animal):
    // 1 Vaca / Touro / Boi = 1.0 UA (450kg base)
    // 1 Novilha / Garrote = 0.75 UA
    // 1 Bezerro / Bezerra = 0.25 UA
    let totalUA = 0;
    for (const a of active) {
      if (a.category === 'Vaca' || a.category === 'Touro' || a.category === 'Boi') {
        totalUA += 1.0;
      } else if (a.category === 'Novilha' || a.category === 'Garrote') {
        totalUA += 0.75;
      } else if (a.category === 'Bezerro' || a.category === 'Bezerra') {
        totalUA += 0.25;
      } else {
        totalUA += 1.0;
      }
    }

    const effectivePasture = pastureHectares && pastureHectares > 0 ? pastureHectares : 1;
    const stockingRateUA = pastureHectares && pastureHectares > 0 ? totalUA / effectivePasture : 0;

    return {
      totalActive: active.length,
      matrizes,
      bulls,
      calves,
      heifers,
      steers,
      soldCount: sold.length,
      mortalityCount: dead.length,
      averageWeightKg: Number(averageWeightKg.toFixed(1)),
      stockingRateUA: Number(stockingRateUA.toFixed(2)),
    };
  }

  /**
   * Loads animal registry for the specified farm.
   */
  async loadHerd(farmId: string, filter: HerdFilter = {}): Promise<Animal[]> {
    let query = this.client
      .from('animals')
      .select('*')
      .eq('farm_id', farmId)
      .is('deleted_at', null)
      .order('tag_number', { ascending: true });

    if (filter.category && filter.category !== 'all') {
      query = query.eq('category', filter.category);
    }
    if (filter.status && filter.status !== 'all') {
      query = query.eq('status', filter.status);
    }
    if (filter.breed && filter.breed.trim()) {
      query = query.ilike('breed', `%${filter.breed.trim()}%`);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Falha ao carregar rebanho: ${error.message}`);
    }

    let animals: Animal[] = (data || []).map((row) => ({
      id: row.id,
      farm_id: row.farm_id,
      tag_number: row.tag_number,
      category: row.category as AnimalCategory,
      breed: row.breed,
      weight_kg: row.weight_kg != null ? Number(row.weight_kg) : null,
      birth_date: row.birth_date,
      status: row.status as AnimalStatus,
      notes: row.notes,
      created_by: row.created_by,
      created_at: row.created_at,
      updated_at: row.updated_at,
      deleted_at: row.deleted_at,
    }));

    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      animals = animals.filter(
        (a) =>
          a.tag_number.toLowerCase().includes(term) ||
          (a.breed && a.breed.toLowerCase().includes(term)) ||
          (a.notes && a.notes.toLowerCase().includes(term))
      );
    }

    return animals;
  }

  /**
   * Creates or updates an animal record.
   */
  async saveAnimal(dto: CreateAnimalDTO | UpdateAnimalDTO, userId: string): Promise<Animal> {
    if (!dto.farm_id || !dto.tag_number.trim()) {
      throw new Error('Fazenda e número do brinco são obrigatórios.');
    }

    const isUpdate = 'id' in dto && Boolean(dto.id);
    const tagClean = dto.tag_number.trim();

    const recordPayload: Database['public']['Tables']['animals']['Insert'] = {
      farm_id: dto.farm_id,
      tag_number: tagClean,
      category: dto.category || 'Vaca',
      breed: dto.breed?.trim() || null,
      weight_kg: dto.weight_kg != null && !isNaN(Number(dto.weight_kg)) ? Number(dto.weight_kg) : null,
      birth_date: dto.birth_date || null,
      status: dto.status || 'Ativo',
      notes: dto.notes?.trim() || null,
      created_by: userId,
      updated_at: new Date().toISOString(),
    };

    if (isUpdate) {
      const updateDto = dto as UpdateAnimalDTO;
      const { data, error } = await this.client
        .from('animals')
        .update(recordPayload)
        .eq('id', updateDto.id)
        .eq('farm_id', dto.farm_id)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(`Falha ao atualizar animal: ${error?.message || 'Erro desconhecido'}`);
      }

      return {
        id: data.id,
        farm_id: data.farm_id,
        tag_number: data.tag_number,
        category: data.category as AnimalCategory,
        breed: data.breed,
        weight_kg: data.weight_kg != null ? Number(data.weight_kg) : null,
        birth_date: data.birth_date,
        status: data.status as AnimalStatus,
        notes: data.notes,
        created_by: data.created_by,
        created_at: data.created_at,
        updated_at: data.updated_at,
        deleted_at: data.deleted_at,
      };
    } else {
      const { data, error } = await this.client
        .from('animals')
        .insert(recordPayload)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(`Falha ao registrar animal: ${error?.message || 'Erro desconhecido'}`);
      }

      return {
        id: data.id,
        farm_id: data.farm_id,
        tag_number: data.tag_number,
        category: data.category as AnimalCategory,
        breed: data.breed,
        weight_kg: data.weight_kg != null ? Number(data.weight_kg) : null,
        birth_date: data.birth_date,
        status: data.status as AnimalStatus,
        notes: data.notes,
        created_by: data.created_by,
        created_at: data.created_at,
        updated_at: data.updated_at,
        deleted_at: data.deleted_at,
      };
    }
  }

  /**
   * Soft-deletes an animal record.
   */
  async deleteAnimal(farmId: string, animalId: string): Promise<void> {
    const { error } = await this.client
      .from('animals')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', animalId)
      .eq('farm_id', farmId);

    if (error) {
      throw new Error(`Falha ao remover animal: ${error.message}`);
    }
  }

  /**
   * Exports herd data to formula-safe CSV format.
   */
  exportHerdCSV(animals: Animal[]): string {
    const headers = [
      'Brinco / Identificação',
      'Categoria Zootécnica',
      'Raça',
      'Peso (kg)',
      'Data de Nascimento',
      'Status',
      'Observações',
      'Data de Cadastro',
    ];

    const rows = animals.map((a) => [
      a.tag_number,
      a.category,
      a.breed || '',
      a.weight_kg != null ? String(a.weight_kg) : '',
      a.birth_date || '',
      a.status,
      a.notes || '',
      a.created_at ? a.created_at.substring(0, 10) : '',
    ]);

    return gerarConteudoCSV([headers, ...rows]);
  }
}

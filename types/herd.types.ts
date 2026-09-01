/**
 * OLHO Gestão Rural — Livestock & Herd Domain Types
 */

export type AnimalCategory =
  | 'Vaca'
  | 'Touro'
  | 'Bezerra'
  | 'Bezerro'
  | 'Novilha'
  | 'Garrote'
  | 'Boi';

export type AnimalStatus = 'Ativo' | 'Vendido' | 'Morto';

export interface Animal {
  id: string;
  farm_id: string;
  tag_number: string;
  category: AnimalCategory;
  breed: string | null;
  weight_kg: number | null;
  birth_date: string | null;
  status: AnimalStatus;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface HerdMetrics {
  totalActive: number;
  matrizes: number; // Vacas
  bulls: number; // Touros
  calves: number; // Bezerros + Bezerras
  heifers: number; // Novilhas + Garrotes
  steers: number; // Bois
  soldCount: number;
  mortalityCount: number;
  averageWeightKg: number;
  stockingRateUA: number; // Animal units per hectare (UA/ha)
}

export interface HerdFilter {
  category?: AnimalCategory | 'all';
  status?: AnimalStatus | 'all';
  breed?: string;
  searchTerm?: string;
}

export interface CreateAnimalDTO {
  farm_id: string;
  tag_number: string;
  category: AnimalCategory;
  breed?: string | null;
  weight_kg?: number | null;
  birth_date?: string | null;
  status?: AnimalStatus;
  notes?: string | null;
}

export interface UpdateAnimalDTO extends Partial<CreateAnimalDTO> {
  id: string;
}

/**
 * OLHO Livestock & Herd Management Service
 * Version: 2.0.0
 * Architecture: Supabase PostgREST Gateway for Livestock Telemetry & Health Records
 */

import { getSupabaseClient } from './supabase.service.js';
import { getState, setState } from '../core/state.js';
import { emit, EVENT_CHANNELS } from '../core/events.js';

/**
 * Computes aggregate metrics for cattle herd.
 * @param {Array<any>} animals
 */
export function calculateHerdMetrics(animals = []) {
  const active = animals.filter(a => a.status === 'Ativo');
  return {
    totalActive: active.length,
    matrizes: active.filter(a => a.categoria === 'Vaca' || a.categoria === 'Novilha').length,
    bulls: active.filter(a => a.categoria === 'Touro').length,
    calves: active.filter(a => a.categoria === 'Bezerra' || a.categoria === 'Bezerro').length
  };
}

/**
 * Loads active livestock records for a farm.
 * @param {string} farmId
 */
export async function loadHerd(farmId) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('animals')
    .select('id, tag_number, category, breed, weight_kg, birth_date, status, notes, created_at')
    .eq('farm_id', farmId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  const mapped = (data || []).map(a => ({
    id: a.id,
    brinco: a.tag_number,
    categoria: a.category,
    raca: a.breed || '',
    peso: a.weight_kg != null ? a.weight_kg : '',
    nascimento: a.birth_date || '',
    status: a.status,
    obs: a.notes || ''
  }));

  const metrics = calculateHerdMetrics(mapped);

  if (getState().tenant?.activeFarmId === farmId) {
    setState(prev => ({
      herd: {
        ...prev.herd,
        animals: mapped,
        metrics
      }
    }), 'LOAD_HERD');
  }

  return mapped;
}

/**
 * Registers or updates an animal in `public.animals`.
 * 
 * @param {Object} payload
 */
export async function saveAnimal(payload) {
  const { id, farmId, tagNumber, category, breed, weightKg, birthDate, status, notes } = payload;
  const { auth } = getState();
  const supabase = getSupabaseClient();

  const record = {
    farm_id: farmId,
    tag_number: String(tagNumber).trim(),
    category: category || 'Vaca',
    breed: breed ? String(breed).trim() : null,
    weight_kg: weightKg != null && weightKg !== '' ? Number(weightKg) : null,
    birth_date: birthDate || null,
    status: status || 'Ativo',
    notes: notes ? String(notes).trim() : null,
    created_by: auth.user?.id || null
  };

  const query = id
    ? supabase.from('animals').update(record).eq('id', id).eq('farm_id', farmId).select().single()
    : supabase.from('animals').insert(record).select().single();

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  await loadHerd(farmId);
  emit(EVENT_CHANNELS.ANIMAL_MUTATED, { action: id ? 'update' : 'create', animal: data });
  return data;
}

/**
 * Soft-deletes an animal record.
 * @param {string} farmId
 * @param {string} animalId
 */
export async function deleteAnimal(farmId, animalId) {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('animals')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', animalId)
    .eq('farm_id', farmId);

  if (error) {
    throw error;
  }

  setState(prev => {
    const updated = prev.herd.animals.filter(a => a.id !== animalId);
    return {
      herd: {
        ...prev.herd,
        animals: updated,
        metrics: calculateHerdMetrics(updated)
      }
    };
  }, 'DELETE_ANIMAL');

  emit(EVENT_CHANNELS.ANIMAL_MUTATED, { action: 'delete', animalId });
}

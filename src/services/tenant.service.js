/**
 * OLHO Multi-Tenant & Farm Management Service
 * Version: 2.0.0
 * Architecture: PostgreSQL RLS Tenant Boundary & RBAC Context Manager
 */

import { getSupabaseClient } from './supabase.service.js';
import { getState, setState, clearFarmData } from '../core/state.js';
import { emit, EVENT_CHANNELS } from '../core/events.js';

/**
 * Invokes PostgreSQL RPC `ensure_my_tenant` to guarantee profile, organization,
 * farm, membership, and owner role bindings exist for authenticated user.
 * 
 * @returns {Promise<{ farm_id: string, organization_id: string }>}
 */
export async function ensureMyTenant() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('ensure_my_tenant');
  if (error) {
    throw error;
  }
  return data;
}

/**
 * Lists all active farms where user has an active membership.
 * @returns {Promise<Array<any>>}
 */
export async function listUserFarms() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .is('deleted_at', null)
    .order('name');

  if (error) {
    throw error;
  }

  setState(prev => ({
    tenant: {
      ...prev.tenant,
      farms: data || []
    }
  }), 'SET_FARMS');

  return data || [];
}

/**
 * Creates a new farm under an existing organization.
 * @param {string} organizationId
 * @param {string} farmName
 * @returns {Promise<string>}
 */
export async function createOrganizationFarm(organizationId, farmName) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('farms')
    .insert({
      organization_id: organizationId,
      name: String(farmName || '').trim()
    })
    .select('id')
    .single();

  if (error) {
    throw error;
  }

  await listUserFarms();
  return data.id;
}

/**
 * Switches the active farm context, resetting previous farm data and triggering reload.
 * 
 * @param {string} targetFarmId
 * @param {boolean} [notify=true]
 */
export async function switchActiveFarm(targetFarmId, notify = true) {
  const { tenant } = getState();
  const farm = tenant.farms.find(f => f.id === targetFarmId);

  if (!farm) {
    throw new Error('Fazenda não encontrada ou não autorizada para esta sessão.');
  }

  // Invalidate previous farm data
  clearFarmData();

  setState(prev => ({
    tenant: {
      ...prev.tenant,
      activeFarmId: farm.id,
      activeOrganizationId: farm.organization_id,
      currentFarm: farm,
      isLoading: true
    }
  }), 'SWITCH_ACTIVE_FARM');

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('olho_active_farm_id', farm.id);
    }
  } catch (_) {}

  emit(EVENT_CHANNELS.FARM_CHANGED, { farmId: farm.id, farm, notify });
  return farm;
}

/**
 * Updates farm registration and geographical metadata.
 * 
 * @param {string} farmId
 * @param {Object} farmData
 */
export async function updateFarmMetadata(farmId, farmData) {
  const supabase = getSupabaseClient();
  const payload = {
    name: String(farmData.name || '').trim(),
    registration_number: farmData.registration_number ? String(farmData.registration_number).trim() : null,
    area_hectares: farmData.area_hectares != null ? Number(farmData.area_hectares) : null,
    productive_area_hectares: farmData.productive_area_hectares != null ? Number(farmData.productive_area_hectares) : null,
    latitude: farmData.latitude != null ? Number(farmData.latitude) : null,
    longitude: farmData.longitude != null ? Number(farmData.longitude) : null,
    municipality: farmData.municipality ? String(farmData.municipality).trim() : null,
    state_code: farmData.state_code ? String(farmData.state_code).trim() : null
  };

  const { data, error } = await supabase
    .from('farms')
    .update(payload)
    .eq('id', farmId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  setState(prev => ({
    tenant: {
      ...prev.tenant,
      currentFarm: data,
      farms: prev.tenant.farms.map(f => (f.id === farmId ? data : f))
    }
  }), 'UPDATE_FARM_METADATA');

  return data;
}

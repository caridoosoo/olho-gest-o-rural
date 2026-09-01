/**
 * OLHO Gestão Rural — Tenant & Farm Management Service
 * Multi-farm context resolution, listing, creation, and metadata management.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type {
  Farm,
  Organization,
  CreateFarmDTO,
  UpdateFarmDTO,
  TenantContext,
  UserRole,
} from '@/types/tenant.types';

export class TenantService {
  private client: SupabaseClient<Database>;

  constructor(client: SupabaseClient<Database>) {
    this.client = client;
  }

  /**
   * Guarantees profile, organization, default farm and role bindings exist.
   */
  async ensureMyTenant(): Promise<{ farmId: string; organizationId: string } | null> {
    const { data, error } = await this.client.rpc('ensure_my_tenant');
    if (error || !data || data.length === 0) {
      return null;
    }
    const row = data[0];
    return {
      farmId: row.farm_id,
      organizationId: row.organization_id,
    };
  }

  /**
   * Lists all active farms accessible by the current authenticated user.
   */
  async listUserFarms(): Promise<Farm[]> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) return [];

    const { data, error } = await this.client
      .from('farm_members')
      .select(`
        farm_id,
        status,
        farms:farm_id (
          id,
          organization_id,
          name,
          registration_number,
          legal_name,
          tax_id,
          area_hectares,
          pasture_hectares,
          productive_area_hectares,
          main_activity,
          postal_code,
          address_line,
          address_number,
          address_complement,
          district,
          municipality,
          state_code,
          latitude,
          longitude,
          created_at,
          updated_at,
          deleted_at
        )
      `)
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (error || !data) {
      return [];
    }

    const farms: Farm[] = [];
    for (const record of data) {
      if (record.farms && !Array.isArray(record.farms)) {
        const farm = record.farms as unknown as Farm;
        if (!farm.deleted_at) {
          farms.push(farm);
        }
      }
    }

    return farms;
  }

  /**
   * Fetches a specific farm by UUID.
   */
  async getFarmById(farmId: string): Promise<Farm | null> {
    const { data, error } = await this.client
      .from('farms')
      .select('*')
      .eq('id', farmId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !data) return null;
    return data as Farm;
  }

  /**
   * Fetches organization by ID.
   */
  async getOrganizationById(organizationId: string): Promise<Organization | null> {
    const { data, error } = await this.client
      .from('organizations')
      .select('*')
      .eq('id', organizationId)
      .maybeSingle();

    if (error || !data) return null;
    return data as Organization;
  }

  /**
   * Creates a new farm under an existing organization and links the user as owner/manager.
   */
  async createFarm(dto: CreateFarmDTO): Promise<Farm> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado.');

    const insertPayload: Database['public']['Tables']['farms']['Insert'] = {
      organization_id: dto.organizationId,
      name: dto.name.trim(),
      registration_number: dto.registrationNumber?.trim() || null,
      legal_name: dto.legalName?.trim() || null,
      tax_id: dto.taxId ? dto.taxId.replace(/\D/g, '') : null,
      area_hectares: dto.areaHectares != null ? Number(dto.areaHectares) : null,
      pasture_hectares: dto.pastureHectares != null ? Number(dto.pastureHectares) : null,
      productive_area_hectares: dto.productiveAreaHectares != null ? Number(dto.productiveAreaHectares) : null,
      main_activity: dto.mainActivity?.trim() || null,
      postal_code: dto.postalCode ? dto.postalCode.replace(/\D/g, '') : null,
      address_line: dto.addressLine?.trim() || null,
      address_number: dto.addressNumber?.trim() || null,
      address_complement: dto.addressComplement?.trim() || null,
      district: dto.district?.trim() || null,
      municipality: dto.municipality?.trim() || null,
      state_code: dto.stateCode?.trim().toUpperCase() || null,
      latitude: dto.latitude != null ? Number(dto.latitude) : null,
      longitude: dto.longitude != null ? Number(dto.longitude) : null,
    };

    const { data: farm, error: farmError } = await this.client
      .from('farms')
      .insert(insertPayload)
      .select('*')
      .single();

    if (farmError || !farm) {
      throw new Error(`Falha ao cadastrar fazenda: ${farmError?.message || 'Erro desconhecido'}`);
    }

    // Ensure farm membership
    const { data: member, error: memberError } = await this.client
      .from('farm_members')
      .insert({
        farm_id: farm.id,
        organization_id: dto.organizationId,
        user_id: user.id,
        status: 'active',
      })
      .select('id')
      .single();

    if (!memberError && member) {
      // Find 'owner' or 'manager' role
      const { data: ownerRole } = await this.client
        .from('roles')
        .select('id')
        .eq('code', 'owner')
        .maybeSingle();

      if (ownerRole) {
        await this.client.from('role_bindings').insert({
          farm_member_id: member.id,
          role_id: ownerRole.id,
          organization_id: dto.organizationId,
          farm_id: farm.id,
          granted_by: user.id,
        });
      }
    }

    return farm as Farm;
  }

  /**
   * Updates farm registration, dimensions, or geographic coordinates.
   */
  async updateFarm(dto: UpdateFarmDTO): Promise<Farm> {
    const updatePayload: Database['public']['Tables']['farms']['Update'] = {
      updated_at: new Date().toISOString(),
    };

    if (dto.name !== undefined) updatePayload.name = dto.name.trim();
    if (dto.registrationNumber !== undefined) updatePayload.registration_number = dto.registrationNumber?.trim() || null;
    if (dto.legalName !== undefined) updatePayload.legal_name = dto.legalName?.trim() || null;
    if (dto.taxId !== undefined) updatePayload.tax_id = dto.taxId ? dto.taxId.replace(/\D/g, '') : null;
    if (dto.areaHectares !== undefined) updatePayload.area_hectares = dto.areaHectares != null ? Number(dto.areaHectares) : null;
    if (dto.pastureHectares !== undefined) updatePayload.pasture_hectares = dto.pastureHectares != null ? Number(dto.pastureHectares) : null;
    if (dto.productiveAreaHectares !== undefined) updatePayload.productive_area_hectares = dto.productiveAreaHectares != null ? Number(dto.productiveAreaHectares) : null;
    if (dto.mainActivity !== undefined) updatePayload.main_activity = dto.mainActivity?.trim() || null;
    if (dto.postalCode !== undefined) updatePayload.postal_code = dto.postalCode ? dto.postalCode.replace(/\D/g, '') : null;
    if (dto.addressLine !== undefined) updatePayload.address_line = dto.addressLine?.trim() || null;
    if (dto.addressNumber !== undefined) updatePayload.address_number = dto.addressNumber?.trim() || null;
    if (dto.addressComplement !== undefined) updatePayload.address_complement = dto.addressComplement?.trim() || null;
    if (dto.district !== undefined) updatePayload.district = dto.district?.trim() || null;
    if (dto.municipality !== undefined) updatePayload.municipality = dto.municipality?.trim() || null;
    if (dto.stateCode !== undefined) updatePayload.state_code = dto.stateCode?.trim().toUpperCase() || null;
    if (dto.latitude !== undefined) updatePayload.latitude = dto.latitude != null ? Number(dto.latitude) : null;
    if (dto.longitude !== undefined) updatePayload.longitude = dto.longitude != null ? Number(dto.longitude) : null;

    const { data, error } = await this.client
      .from('farms')
      .update(updatePayload)
      .eq('id', dto.id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`Falha ao atualizar fazenda: ${error?.message || 'Erro desconhecido'}`);
    }

    return data as Farm;
  }

  /**
   * Resolves complete Tenant Context with selected farm ID.
   */
  async getTenantContext(preferredFarmId?: string): Promise<TenantContext> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) {
      return {
        organization: null,
        farms: [],
        currentFarm: null,
        currentRole: null,
        permissions: [],
        isLoading: false,
      };
    }

    let farms = await this.listUserFarms();

    if (farms.length === 0) {
      await this.ensureMyTenant();
      farms = await this.listUserFarms();
    }

    if (farms.length === 0) {
      return {
        organization: null,
        farms: [],
        currentFarm: null,
        currentRole: null,
        permissions: [],
        isLoading: false,
      };
    }

    const currentFarm = (preferredFarmId && farms.find((f) => f.id === preferredFarmId)) || farms[0];
    const organization = await this.getOrganizationById(currentFarm.organization_id);

    // Get current user role in the farm
    const { data: member } = await this.client
      .from('farm_members')
      .select(`
        id,
        role_bindings (
          roles:role_id (
            code
          )
        )
      `)
      .eq('farm_id', currentFarm.id)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    let currentRole: UserRole = 'viewer';
    if (member?.role_bindings && Array.isArray(member.role_bindings) && member.role_bindings.length > 0) {
      const firstBinding = member.role_bindings[0] as unknown as { roles: { code: UserRole } };
      if (firstBinding?.roles?.code) {
        currentRole = firstBinding.roles.code;
      }
    }

    return {
      organization,
      farms,
      currentFarm,
      currentRole,
      permissions: [],
      isLoading: false,
    };
  }
}

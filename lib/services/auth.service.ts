/**
 * OLHO Gestão Rural — Strongly Typed Auth Service
 * High-level orchestration of Supabase Auth, Profiles, Tenant context & RBAC.
 */

import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type { Profile, TenantContext, UserRole } from '@/types/tenant.types';

export interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
  cpfCnpj: string;
  farmName: string;
  phone?: string;
  redirectTo?: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export class AuthService {
  private client: SupabaseClient<Database>;

  constructor(client: SupabaseClient<Database>) {
    this.client = client;
  }

  /**
   * Signs in a user with email and password credentials.
   */
  async signIn({ email, password }: SignInPayload) {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      throw error;
    }

    return data;
  }

  /**
   * Registers a new agricultural producer account.
   * Metadata is automatically processed by Postgres trigger `handle_new_user()`
   * to instantiate Profile, Organization, Initial Farm and Owner Role Binding.
   */
  async signUp(payload: SignUpPayload) {
    const { email, password, fullName, cpfCnpj, farmName, phone, redirectTo } = payload;

    const cleanCpfCnpj = cpfCnpj.replace(/\D/g, '');

    const { data, error } = await this.client.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          nome: fullName.trim(),
          full_name: fullName.trim(),
          fazenda: farmName.trim(),
          farm_name: farmName.trim(),
          cpf_cnpj: cleanCpfCnpj,
          telefone: phone ? phone.trim() : null,
        },
      },
    });

    if (error) {
      throw error;
    }

    return data;
  }

  /**
   * Sends password recovery email with a secure reset magic link.
   */
  async requestPasswordReset(email: string, redirectTo?: string) {
    const { data, error } = await this.client.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo,
      }
    );

    if (error) {
      throw error;
    }

    return data;
  }

  /**
   * Updates authenticated user password following recovery token exchange.
   */
  async resetPassword(newPassword: string) {
    const { data, error } = await this.client.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw error;
    }

    return data;
  }

  /**
   * Signs out current user session.
   */
  async signOut() {
    const { error } = await this.client.auth.signOut();
    if (error) {
      throw error;
    }
  }

  /**
   * Fetches validated current user from Supabase Auth server.
   */
  async getCurrentUser(): Promise<User | null> {
    const {
      data: { user },
      error,
    } = await this.client.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  }

  /**
   * Fetches producer profile from public.profiles table.
   */
  async getCurrentProfile(): Promise<Profile | null> {
    const user = await this.getCurrentUser();
    if (!user) return null;

    const { data, error } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data as Profile;
  }

  /**
   * Invokes ensure_my_tenant() idempotent procedure to guarantee
   * organization, farm and role existence for current user.
   */
  async ensureTenant(): Promise<{ farmId: string; organizationId: string } | null> {
    const { data, error } = await this.client.rpc('ensure_my_tenant');
    if (error || !data || data.length === 0) {
      return null;
    }
    const record = data[0];
    return {
      farmId: record.farm_id,
      organizationId: record.organization_id,
    };
  }

  /**
   * Constructs complete multi-tenant context including active organization,
   * available farms, current active farm, and user role.
   */
  async getTenantContext(): Promise<TenantContext> {
    const user = await this.getCurrentUser();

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

    // Query farm members for active user
    const { data: memberRecords, error: memberError } = await this.client
      .from('farm_members')
      .select(`
        id,
        farm_id,
        organization_id,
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
        ),
        organizations:organization_id (
          id,
          name,
          created_by,
          created_at,
          updated_at
        )
      `)
      .eq('user_id', user.id)
      .eq('status', 'active');

    let activeRecords = memberRecords;

    if (memberError || !activeRecords || activeRecords.length === 0) {
      // Attempt tenant self-heal via ensure_my_tenant
      await this.ensureTenant();

      // Re-query member records to hydrate context after self-healing
      const { data: healedRecords } = await this.client
        .from('farm_members')
        .select(`
          id,
          farm_id,
          organization_id,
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
          ),
          organizations:organization_id (
            id,
            name,
            created_by,
            created_at,
            updated_at
          )
        `)
        .eq('user_id', user.id)
        .eq('status', 'active');

      activeRecords = healedRecords;
    }

    if (!activeRecords || activeRecords.length === 0) {
      return {
        organization: null,
        farms: [],
        currentFarm: null,
        currentRole: null,
        permissions: [],
        isLoading: false,
      };
    }

    const firstRecord = activeRecords[0];
    const organization = firstRecord.organizations as unknown as TenantContext['organization'];

    const farms = activeRecords
      .map((m) => m.farms as unknown as TenantContext['farms'][number])
      .filter(Boolean);

    const currentFarm = farms[0] || null;

    // Fetch user role bindings
    let currentRole: UserRole = 'viewer';
    const permissions: string[] = [];

    if (currentFarm) {
      const { data: bindings } = await this.client
        .from('role_bindings')
        .select(`
          id,
          roles:role_id (
            code,
            name
          )
        `)
        .eq('farm_member_id', firstRecord.id)
        .limit(1);

      if (bindings && bindings.length > 0) {
        const roleData = bindings[0].roles as unknown as { code: UserRole; name: string };
        if (roleData?.code) {
          currentRole = roleData.code;
        }
      }
    }

    return {
      organization,
      farms,
      currentFarm,
      currentRole,
      permissions,
      isLoading: false,
    };
  }
}

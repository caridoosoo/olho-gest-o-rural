/**
 * OLHO Gestão Rural — Multi-Tenant & RBAC Domain Types
 */

export type UserRole = 'owner' | 'manager' | 'viewer';

export type MembershipStatus = 'active' | 'invited' | 'suspended';

export interface Profile {
  id: string;
  full_name: string;
  cpf_cnpj: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Farm {
  id: string;
  organization_id: string;
  name: string;
  registration_number: string | null;
  legal_name: string | null;
  tax_id: string | null;
  area_hectares: number | null;
  pasture_hectares: number | null;
  productive_area_hectares: number | null;
  main_activity: string | null;
  postal_code: string | null;
  address_line: string | null;
  address_number: string | null;
  address_complement: string | null;
  district: string | null;
  municipality: string | null;
  state_code: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface FarmMember {
  id: string;
  farm_id: string;
  organization_id: string;
  user_id: string;
  status: MembershipStatus;
  joined_at: string;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  roles?: UserRole[];
}

export interface RoleBinding {
  id: string;
  farm_member_id: string;
  role_id: string;
  organization_id: string;
  farm_id: string;
  granted_by: string | null;
  created_at: string;
  role_code?: UserRole;
}

export interface TenantContext {
  organization: Organization | null;
  farms: Farm[];
  currentFarm: Farm | null;
  currentRole: UserRole | null;
  permissions: string[];
  isLoading: boolean;
}

export interface CreateFarmDTO {
  name: string;
  organizationId: string;
  registrationNumber?: string;
  legalName?: string;
  taxId?: string;
  areaHectares?: number;
  pastureHectares?: number;
  productiveAreaHectares?: number;
  mainActivity?: string;
  postalCode?: string;
  addressLine?: string;
  addressNumber?: string;
  addressComplement?: string;
  district?: string;
  municipality?: string;
  stateCode?: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateFarmDTO extends Partial<CreateFarmDTO> {
  id: string;
}

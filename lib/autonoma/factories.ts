import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { defineFactory } from '@autonoma-ai/sdk';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { DocumentsService } from '@/lib/services/documents.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { TenantService } from '@/lib/services/tenant.service';
import { FarmAreasService } from '@/lib/services/farm-areas.service';
import type { Database } from '@/types/database.types';

const TEST_PASSWORD = 'Autonoma-OLHO-Test-2026!';

type FactoryContext = {
  refs: Record<string, Record<string, unknown>[]>;
  testRunId: string;
};

type SupabaseAny = ReturnType<typeof createAdminClient> & { [key: string]: any };

let adminClient: SupabaseAny | undefined;
const authenticatedClients = new Map<string, any>();

function getAdminClient(): SupabaseAny {
  adminClient ??= createAdminClient() as SupabaseAny;
  return adminClient;
}

function getPublicSupabaseConfig(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      'Autonoma factories require NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).'
    );
  }
  return { url, key };
}

function requireRecord(
  records: Record<string, unknown>[] | undefined,
  predicate: (record: Record<string, unknown>) => boolean,
  description: string
): Record<string, unknown> {
  const record = records?.find(predicate);
  if (!record) throw new Error(`Autonoma reference not found: ${description}`);
  return record;
}

async function getAuthenticatedClient(userId: string, context: FactoryContext) {
  const cacheKey = `${context.testRunId}:${userId}`;
  const cached = authenticatedClients.get(cacheKey);
  if (cached) return cached;

  const userRef = requireRecord(context.refs.User, (record) => record.id === userId, `User ${userId}`);
  const email = typeof userRef.email === 'string' ? userRef.email : undefined;
  if (!email) throw new Error(`Autonoma User ${userId} has no email for authentication.`);

  const { url, key } = getPublicSupabaseConfig();
  const client = createSupabaseClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error || !data.session) {
    throw new Error(`Autonoma could not authenticate seeded user: ${error?.message ?? 'session missing'}`);
  }
  const { error: sessionError } = await client.auth.setSession(data.session);
  if (sessionError) throw new Error(`Autonoma could not establish seeded session: ${sessionError.message}`);

  authenticatedClients.set(cacheKey, client);
  return client;
}

const userInput = z.object({
  email: z.string().email(),
  fullName: z.string().min(1).max(160),
  cpfCnpj: z.string().max(18).nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  farmName: z.string().min(1).max(160).default('Minha Fazenda'),
  createTenant: z.boolean().default(true),
});

const userRef = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  organizationId: z.string().uuid().optional(),
});

const User = defineFactory({
  inputSchema: userInput,
  refSchema: userRef,
  create: async (data) => {
    const admin = getAdminClient();
    const { data: created, error } = await admin.auth.admin.createUser({
      email: data.email.trim().toLowerCase(),
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: {
        nome: data.fullName.trim(),
        full_name: data.fullName.trim(),
        cpf_cnpj: data.cpfCnpj ?? null,
        telefone: data.phone ?? null,
        fazenda: data.farmName.trim(),
        farm_name: data.farmName.trim(),
      },
    });
    if (error || !created.user) {
      throw new Error(`Autonoma could not create seeded user: ${error?.message ?? 'user missing'}`);
    }

    const { data: profile, error: profileError } = await admin
      .from('profiles').select('id, full_name').eq('id', created.user.id).single();
    if (profileError || !profile) {
      throw new Error(`Autonoma user trigger did not create profile: ${profileError?.message ?? 'profile missing'}`);
    }
    const { data: organizations, error: organizationError } = await admin
      .from('organizations').select('id').eq('created_by', created.user.id)
      .order('created_at', { ascending: true });
    if (organizationError || !organizations?.[0]) {
      throw new Error(`Autonoma user trigger did not create organization: ${organizationError?.message ?? 'organization missing'}`);
    }

    if (!data.createTenant) {
      for (const organization of organizations) {
        const { error: cleanupError } = await admin.from('organizations').delete().eq('id', organization.id);
        if (cleanupError) throw cleanupError;
      }
      return {
        id: created.user.id,
        email: created.user.email ?? data.email.trim().toLowerCase(),
        name: profile.full_name,
      };
    }

    return {
      id: created.user.id,
      email: created.user.email ?? data.email.trim().toLowerCase(),
      name: profile.full_name,
      organizationId: organizations[0].id,
    };
  },
  teardown: async (record) => {
    const admin = getAdminClient();
    const { data: organizations, error: organizationError } = await admin
      .from('organizations').select('id').eq('created_by', record.id);
    if (organizationError) throw organizationError;
    for (const organization of organizations ?? []) {
      const { error: cleanupError } = await admin.from('organizations').delete().eq('id', organization.id);
      if (cleanupError) throw cleanupError;
    }
    const { error } = await admin.auth.admin.deleteUser(record.id);
    if (error && !error.message.toLowerCase().includes('not found')) throw error;
  },
});

const organizationInput = z.object({ createdBy: z.string().uuid(), name: z.string().min(1).max(160) });
const organizationRef = z.object({ id: z.string().uuid(), name: z.string(), createdBy: z.string().uuid() });

const Organizations = defineFactory({
  inputSchema: organizationInput,
  refSchema: organizationRef,
  create: async (data) => {
    const admin = getAdminClient();
    const { data: organization, error } = await admin
      .from('organizations').select('id, name, created_by').eq('created_by', data.createdBy)
      .order('created_at', { ascending: true }).limit(1).maybeSingle();
    if (error || !organization) throw error ?? new Error('Autonoma organization trigger row missing.');

    if (organization.name !== data.name) {
      const { data: renamed, error: renameError } = await admin
        .from('organizations').update({ name: data.name.trim() }).eq('id', organization.id)
        .select('id, name, created_by').single();
      if (renameError || !renamed) throw renameError ?? new Error('Autonoma organization rename failed.');
      return { id: renamed.id, name: renamed.name, createdBy: renamed.created_by };
    }
    return { id: organization.id, name: organization.name, createdBy: organization.created_by };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('organizations').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const farmInput = z.object({
  organizationId: z.string().uuid(), createdBy: z.string().uuid(),
  name: z.string().min(1).max(160), registrationNumber: z.string().max(80).nullable().optional(),
  areaHectares: z.number().nonnegative().nullable().optional(), pastureHectares: z.number().nonnegative().nullable().optional(),
  municipality: z.string().max(120).nullable().optional(), stateCode: z.string().length(2).toUpperCase().nullable().optional(),
});
const farmRef = z.object({ id: z.string().uuid(), organizationId: z.string().uuid() });

const Farms = defineFactory({
  inputSchema: farmInput,
  refSchema: farmRef,
  create: async (data, context) => {
    const farm = await new TenantService(await getAuthenticatedClient(data.createdBy, context)).createFarm({
      organizationId: data.organizationId, name: data.name,
      registrationNumber: data.registrationNumber ?? undefined,
      areaHectares: data.areaHectares ?? undefined, pastureHectares: data.pastureHectares ?? undefined,
      municipality: data.municipality ?? undefined, stateCode: data.stateCode ?? undefined,
    });
    return { id: farm.id, organizationId: farm.organization_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('farms').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const membershipInput = z.object({
  farmId: z.string().uuid(), organizationId: z.string().uuid(), userId: z.string().uuid(),
  status: z.enum(['active', 'invited', 'suspended']).default('active'),
});
const membershipRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid() });

const FarmMembers = defineFactory({
  inputSchema: membershipInput,
  refSchema: membershipRef,
  create: async (data) => {
    const { data: member, error } = await getAdminClient().from('farm_members').insert({
      farm_id: data.farmId, organization_id: data.organizationId, user_id: data.userId, status: data.status,
    }).select('id, farm_id').single();
    if (error || !member) throw error ?? new Error('Autonoma membership insert failed.');
    return { id: member.id, farmId: member.farm_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('farm_members').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const roleBindingInput = z.object({
  farmMemberId: z.string().uuid(), organizationId: z.string().uuid(), farmId: z.string().uuid(),
  roleCode: z.enum(['owner', 'manager', 'viewer']), grantedBy: z.string().uuid(),
});
const roleBindingRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid() });

const RoleBindings = defineFactory({
  inputSchema: roleBindingInput,
  refSchema: roleBindingRef,
  create: async (data) => {
    const admin = getAdminClient();
    const { data: role, error: roleError } = await admin.from('roles').select('id').eq('code', data.roleCode).single();
    if (roleError || !role) throw roleError ?? new Error(`Autonoma role ${data.roleCode} is missing.`);
    const { data: binding, error } = await admin.from('role_bindings').insert({
      farm_member_id: data.farmMemberId, role_id: role.id, organization_id: data.organizationId,
      farm_id: data.farmId, granted_by: data.grantedBy,
    }).select('id, farm_id').single();
    if (error || !binding) throw error ?? new Error('Autonoma role binding insert failed.');
    return { id: binding.id, farmId: binding.farm_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('role_bindings').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const partyInput = z.object({
  farmId: z.string().uuid(), name: z.string().min(1).max(180), taxId: z.string().max(18).nullable().optional(),
  isSupplier: z.boolean().default(false), isCustomer: z.boolean().default(false), notes: z.string().max(2000).nullable().optional(),
}).refine((value) => value.isSupplier || value.isCustomer, 'A party must be a supplier or customer.');
const partyRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid(), name: z.string() });

const Parties = defineFactory({
  inputSchema: partyInput,
  refSchema: partyRef,
  create: async (data) => {
    const { data: party, error } = await getAdminClient().from('parties').insert({
      farm_id: data.farmId, name: data.name.trim(), tax_id: data.taxId ?? null,
      is_supplier: data.isSupplier, is_customer: data.isCustomer, notes: data.notes ?? null,
    }).select('id, farm_id, name').single();
    if (error || !party) throw error ?? new Error('Autonoma party insert failed.');
    return { id: party.id, farmId: party.farm_id, name: party.name };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('parties').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const categoryItemInput = z.object({
  farmId: z.string().uuid(), categoryCode: z.string().min(1).max(20), name: z.string().min(1).max(160),
  defaultUnit: z.string().max(30).nullable().optional(), notes: z.string().max(1000).nullable().optional(),
});
const categoryItemRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid(), categoryId: z.string().uuid() });

const FinanceCategoryItems = defineFactory({
  inputSchema: categoryItemInput,
  refSchema: categoryItemRef,
  create: async (data) => {
    const admin = getAdminClient();
    const { data: category, error: categoryError } = await admin.from('finance_categories').select('id')
      .eq('code', data.categoryCode).is('farm_id', null).is('deleted_at', null).single();
    if (categoryError || !category) throw categoryError ?? new Error(`Autonoma category ${data.categoryCode} is missing.`);
    const item = await new FinanceService(admin).saveCustomItem({
      farmId: data.farmId, categoryId: category.id, name: data.name,
      defaultUnit: data.defaultUnit ?? undefined, notes: data.notes ?? undefined,
    });
    return { id: item.id, farmId: data.farmId, categoryId: category.id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('finance_category_items').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const entryItemInput = z.object({
  categoryCode: z.string().min(1).max(20), categoryItemId: z.string().uuid().nullable().optional(),
  description: z.string().max(1000).nullable().optional(), quantity: z.number().positive(),
  unit: z.string().max(30).nullable().optional(), unitAmount: z.number().nonnegative().nullable().optional(),
  totalAmount: z.number().positive(),
});
const financialEntryInput = z.object({
  farmId: z.string().uuid(), entryType: z.enum(['expense', 'revenue']), documentNumber: z.string().min(1).max(80),
  issueDate: z.string().date(), partyName: z.string().max(180).nullable().optional(), partyTaxId: z.string().max(18).nullable().optional(),
  description: z.string().max(2000).nullable().optional(), totalAmount: z.number().positive(), notes: z.string().max(4000).nullable().optional(),
  source: z.enum(['manual', 'nfe_xml', 'local_import']).default('manual'), createdBy: z.string().uuid(),
  items: z.array(entryItemInput).min(1),
});
const financialEntryRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid() });

const FinancialEntries = defineFactory({
  inputSchema: financialEntryInput,
  refSchema: financialEntryRef,
  create: async (data) => {
    const admin = getAdminClient();
    const categoryIds = new Map<string, string>();
    const items: { category_id: string; category_item_id: string | null; description?: string; quantity: number; unit?: string; unit_amount?: number; total_amount: number }[] = [];
    for (const item of data.items) {
      let categoryId = categoryIds.get(item.categoryCode);
      if (!categoryId) {
        const { data: category, error } = await admin.from('finance_categories').select('id')
          .eq('code', item.categoryCode).is('farm_id', null).is('deleted_at', null).single();
        if (error || !category) throw error ?? new Error(`Autonoma category ${item.categoryCode} is missing.`);
        categoryId = category.id;
        categoryIds.set(item.categoryCode, categoryId);
      }
      items.push({
        category_id: categoryId, category_item_id: item.categoryItemId ?? null,
        description: item.description ?? undefined, quantity: item.quantity, unit: item.unit ?? undefined,
        unit_amount: item.unitAmount ?? undefined, total_amount: item.totalAmount,
      });
    }
    const entry = await new FinanceService(admin).createFinancialEntry({
      farm_id: data.farmId, entry_type: data.entryType, document_number: data.documentNumber, issue_date: data.issueDate,
      party_name: data.partyName ?? undefined, party_tax_id: data.partyTaxId ?? undefined, description: data.description ?? undefined,
      total_amount: data.totalAmount, notes: data.notes ?? undefined, source: data.source, items,
    }, data.createdBy);
    return { id: entry.id, farmId: entry.farm_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('financial_entries').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const animalInput = z.object({
  farmId: z.string().uuid(), tagNumber: z.string().min(1).max(80), category: z.string().min(1).max(80),
  breed: z.string().max(120).nullable().optional(), weightKg: z.number().nonnegative().nullable().optional(),
  birthDate: z.string().date().nullable().optional(), status: z.enum(['Ativo', 'Vendido', 'Morto']).default('Ativo'), createdBy: z.string().uuid(),
});
const animalRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid(), tagNumber: z.string() });

const Animals = defineFactory({
  inputSchema: animalInput,
  refSchema: animalRef,
  create: async (data) => {
    const animal = await new HerdService(getAdminClient()).saveAnimal({
      farm_id: data.farmId, tag_number: data.tagNumber, category: data.category as any,
      breed: data.breed ?? undefined, weight_kg: data.weightKg ?? undefined, birth_date: data.birthDate ?? undefined,
      status: data.status as any,
    }, data.createdBy);
    return { id: animal.id, farmId: animal.farm_id, tagNumber: animal.tag_number };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('animals').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const documentInput = z.object({
  farmId: z.string().uuid(), documentType: z.string().min(1).max(160), documentNumber: z.string().max(120).nullable().optional(),
  issuedOn: z.string().date().nullable().optional(), expiresOn: z.string().date().nullable().optional(),
  notes: z.string().max(4000).nullable().optional(), createdBy: z.string().uuid(),
});
const documentRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid() });

const Documents = defineFactory({
  inputSchema: documentInput,
  refSchema: documentRef,
  create: async (data) => {
    const document = await new DocumentsService(getAdminClient()).saveDocument({
      farm_id: data.farmId, document_type: data.documentType, document_number: data.documentNumber ?? undefined,
      issued_on: data.issuedOn ?? undefined, expires_on: data.expiresOn ?? undefined, notes: data.notes ?? undefined,
    }, data.createdBy);
    return { id: document.id, farmId: document.farm_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('documents').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const farmAreaInput = z.object({
  farmId: z.string().uuid(), createdBy: z.string().uuid(), name: z.string().min(1).max(120),
  areaType: z.enum(['curral', 'lavoura', 'pastagem', 'reserva', 'sede', 'estrada', 'agua', 'outro']),
  crop: z.string().max(120).nullable().optional(), notes: z.string().max(2000).nullable().optional(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).default('#1F6B49'),
  geometry: z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))).length(1) }),
});
const farmAreaRef = z.object({ id: z.string().uuid(), farmId: z.string().uuid() });

const FarmAreas = defineFactory({
  inputSchema: farmAreaInput,
  refSchema: farmAreaRef,
  create: async (data, context) => {
    const area = await new FarmAreasService(await getAuthenticatedClient(data.createdBy, context)).saveArea({
      farmId: data.farmId, name: data.name, areaType: data.areaType, crop: data.crop ?? null,
      notes: data.notes ?? null, color: data.color, geometry: data.geometry as any,
    }, data.createdBy);
    return { id: area.id, farmId: area.farm_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('farm_areas').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const subscriptionInput = z.object({
  organizationId: z.string().uuid(), plan: z.enum(['free', 'premium']), status: z.enum(['trial', 'active', 'past_due', 'cancelled', 'expired']),
  trialStart: z.string().datetime(), trialEnd: z.string().datetime(), mercadopagoPreapprovalId: z.string().max(120).nullable().optional(),
});
const subscriptionRef = z.object({ id: z.string().uuid(), organizationId: z.string().uuid() });

const Subscriptions = defineFactory({
  inputSchema: subscriptionInput,
  refSchema: subscriptionRef,
  create: async (data) => {
    const admin = getAdminClient();
    const { data: current, error: readError } = await admin.from('subscriptions').select('id')
      .eq('organization_id', data.organizationId).maybeSingle();
    if (readError || !current) throw readError ?? new Error('Autonoma organization subscription trigger row is missing.');
    const { data: subscription, error } = await admin.from('subscriptions').update({
      plan: data.plan, status: data.status, trial_start: data.trialStart, trial_end: data.trialEnd,
      mercadopago_preapproval_id: data.mercadopagoPreapprovalId ?? null,
    }).eq('id', current.id).select('id, organization_id').single();
    if (error || !subscription) throw error ?? new Error('Autonoma subscription update failed.');
    return { id: subscription.id, organizationId: subscription.organization_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('subscriptions').delete().eq('id', record.id);
    if (error) throw error;
  },
});

const subscriptionEventInput = z.object({
  subscriptionId: z.string().uuid(), organizationId: z.string().uuid(), eventType: z.string().min(1).max(80),
  previousStatus: z.string().max(40).nullable().optional(), newStatus: z.string().max(40).nullable().optional(),
  externalReference: z.string().max(160).nullable().optional(), payload: z.record(z.string(), z.unknown()).default({}),
});
const subscriptionEventRef = z.object({ id: z.string().uuid(), organizationId: z.string().uuid() });

const SubscriptionEvents = defineFactory({
  inputSchema: subscriptionEventInput,
  refSchema: subscriptionEventRef,
  create: async (data) => {
    const { data: event, error } = await getAdminClient().from('subscription_events').insert({
      subscription_id: data.subscriptionId, organization_id: data.organizationId, event_type: data.eventType,
      previous_status: data.previousStatus ?? null, new_status: data.newStatus ?? '', payload: data.payload as any,
      external_reference: data.externalReference ?? null,
    } as any).select('id, organization_id').single();
    if (error || !event) throw error ?? new Error('Autonoma subscription event insert failed.');
    return { id: event.id, organizationId: event.organization_id };
  },
  teardown: async (record) => {
    const { error } = await getAdminClient().from('subscription_events').delete().eq('id', record.id);
    if (error) throw error;
  },
});

export const autonomaFactories = {
  User,
  organizations: Organizations,
  farms: Farms,
  farm_members: FarmMembers,
  role_bindings: RoleBindings,
  parties: Parties,
  finance_category_items: FinanceCategoryItems,
  financial_entries: FinancialEntries,
  animals: Animals,
  documents: Documents,
  farm_areas: FarmAreas,
  subscriptions: Subscriptions,
  subscription_events: SubscriptionEvents,
};

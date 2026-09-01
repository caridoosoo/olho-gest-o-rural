import { createClient } from '@/lib/supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type {
  OrganizationEntitlement,
  SubscriptionPlan,
  SubscriptionStatus,
} from '@/types/subscription.types';

/**
 * Evaluates the effective subscription entitlement for an organization.
 * Returns whether the organization has active premium access (either via an active paid
 * subscription or an unexpired 14-day trial period).
 *
 * @param organizationId - The unique ID of the target organization.
 * @param supabaseClient - Optional Supabase client (Server Client or Admin Client).
 * @returns Typed OrganizationEntitlement object.
 */
export async function getOrganizationEntitlement(
  organizationId: string,
  supabaseClient?: SupabaseClient<Database>
): Promise<OrganizationEntitlement> {
  if (!organizationId) {
    return {
      organizationId: '',
      plan: 'free',
      status: 'expired',
      hasPremiumAccess: false,
      isTrial: false,
      trialDaysLeft: 0,
      trialEnd: null,
      currentPeriodEnd: null,
      mercadopagoPreapprovalId: null,
    };
  }

  const client = supabaseClient || (await createClient());

  const { data: sub, error } = await client
    .from('subscriptions')
    .select('*')
    .eq('organization_id', organizationId)
    .maybeSingle();

  const now = Date.now();

  if (error || !sub) {
    // If no subscription record exists or query fails, treat as expired free tier
    return {
      organizationId,
      plan: 'free',
      status: 'expired',
      hasPremiumAccess: false,
      isTrial: false,
      trialDaysLeft: 0,
      trialEnd: null,
      currentPeriodEnd: null,
      mercadopagoPreapprovalId: null,
    };
  }

  const trialEndMs = sub.trial_end ? new Date(sub.trial_end).getTime() : 0;
  const isTrialActive = sub.status === 'trial' && trialEndMs > now;
  const trialDaysLeft = isTrialActive
    ? Math.max(0, Math.ceil((trialEndMs - now) / (1000 * 60 * 60 * 24)))
    : 0;

  const isPaidActive = sub.plan === 'premium' && sub.status === 'active';
  const hasPremiumAccess = isPaidActive || isTrialActive;

  return {
    organizationId,
    plan: sub.plan as SubscriptionPlan,
    status: sub.status as SubscriptionStatus,
    hasPremiumAccess,
    isTrial: isTrialActive,
    trialDaysLeft,
    trialEnd: sub.trial_end,
    currentPeriodEnd: sub.current_period_end,
    mercadopagoPreapprovalId: sub.mercadopago_preapproval_id,
  };
}

/**
 * Entitlement error thrown when a user/org attempts to execute a premium-restricted operation.
 */
export class PremiumRequiredError extends Error {
  public readonly code = 'PREMIUM_REQUIRED';
  public readonly trialDaysLeft: number;

  constructor(
    message = 'Esta funcionalidade é exclusiva para assinantes do Plano Premium ou durante o período de teste de 14 dias.',
    trialDaysLeft = 0
  ) {
    super(message);
    this.name = 'PremiumRequiredError';
    this.trialDaysLeft = trialDaysLeft;
  }
}

/**
 * Asserts that an organization has active premium access.
 * Throws PremiumRequiredError if access is not granted.
 */
export async function assertPremiumAccess(
  organizationId: string,
  supabaseClient?: SupabaseClient<Database>
): Promise<OrganizationEntitlement> {
  const entitlement = await getOrganizationEntitlement(organizationId, supabaseClient);
  if (!entitlement.hasPremiumAccess) {
    throw new PremiumRequiredError(undefined, entitlement.trialDaysLeft);
  }
  return entitlement;
}

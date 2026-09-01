import { createClient } from '@/lib/supabase/server';
import { getOrganizationEntitlement } from '@/lib/entitlements/entitlement.service';
import type { Subscription, SubscriptionEvent, OrganizationEntitlement } from '@/types/subscription.types';

/**
 * Service for querying and managing organization subscriptions and billing history.
 */
export class SubscriptionService {
  /**
   * Retrieves the current subscription record for an organization.
   */
  static async getSubscription(organizationId: string): Promise<Subscription | null> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('organization_id', organizationId)
      .maybeSingle();

    if (error) {
      console.error('[SubscriptionService.getSubscription] Error:', error);
      return null;
    }

    return data as Subscription | null;
  }

  /**
   * Retrieves the effective entitlement for an organization.
   */
  static async getEntitlement(organizationId: string): Promise<OrganizationEntitlement> {
    const supabase = await createClient();
    return await getOrganizationEntitlement(organizationId, supabase);
  }

  /**
   * Retrieves audit billing event logs for an organization.
   */
  static async getBillingEvents(
    organizationId: string,
    limit = 20
  ): Promise<SubscriptionEvent[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('subscription_events')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[SubscriptionService.getBillingEvents] Error:', error);
      return [];
    }

    return (data || []) as unknown as SubscriptionEvent[];
  }
}

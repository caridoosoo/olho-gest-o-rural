/**
 * OLHO Gestão Rural — Subscription & Mercado Pago Billing Domain Types
 */

export type SubscriptionPlan = 'free' | 'premium';

export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired';

export interface Subscription {
  id: string;
  organization_id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  trial_start: string;
  trial_end: string;
  mercadopago_preapproval_id: string | null;
  mercadopago_payer_id: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionEvent {
  id: string;
  subscription_id: string;
  organization_id: string;
  event_type: string;
  previous_status: SubscriptionStatus | null;
  new_status: SubscriptionStatus;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface OrganizationEntitlement {
  organizationId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  hasPremiumAccess: boolean;
  isTrial: boolean;
  trialDaysLeft: number;
  trialEnd: string | null;
  currentPeriodEnd: string | null;
  mercadopagoPreapprovalId: string | null;
}

export interface MercadoPagoPreapprovalRequest {
  payer_email: string;
  back_url: string;
  reason: string;
  auto_recurring: {
    frequency: number;
    frequency_type: 'months' | 'days';
    transaction_amount: number;
    currency_id: 'BRL';
  };
  external_reference: string;
}

export interface MercadoPagoWebhookPayload {
  action?: string;
  api_version?: string;
  data?: {
    id: string;
  };
  date_created?: string;
  id?: number | string;
  live_mode?: boolean;
  type?: string;
  user_id?: string;
}

export interface CheckoutSessionResponse {
  initPoint: string;
  preapprovalId?: string;
}

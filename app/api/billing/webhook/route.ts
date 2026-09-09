import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { verifyMercadoPagoWebhookSignature } from '@/lib/mercadopago/webhook-validator';
import { getSubscriptionPreapproval } from '@/lib/mercadopago/client';
import type { SubscriptionPlan, SubscriptionStatus } from '@/types/subscription.types';

export async function POST(req: NextRequest) {
  try {
    const signatureHeader = req.headers.get('x-signature');
    const requestIdHeader = req.headers.get('x-request-id');

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: 'Payload JSON inválido.' },
        { status: 400 }
      );
    }

    const action = body.action || body.type || 'unknown_event';
    const dataId = body.data?.id || body.id;

    if (!dataId) {
      return NextResponse.json(
        { error: 'MISSING_DATA_ID', message: 'Identificador do recurso ausente no webhook.' },
        { status: 400 }
      );
    }

    // 1. Signature Verification with Replay Guard (FAIL-CLOSED — SEC-03)
    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('[MercadoPago Webhook] MERCADOPAGO_WEBHOOK_SECRET não configurado.');
      return NextResponse.json(
        { error: 'SERVER_MISCONFIGURED', message: 'Webhook indisponível.' },
        { status: 500 }
      );
    }

    {
      const verification = verifyMercadoPagoWebhookSignature({
        signatureHeader,
        requestIdHeader,
        dataId: String(dataId),
        secret: webhookSecret,
      });

      if (!verification.isValid) {
        console.warn(
          `[MercadoPago Webhook] Rejeitada assinatura inválida: ${verification.reason}`
        );
        return NextResponse.json(
          { error: 'INVALID_SIGNATURE', reason: verification.reason },
          { status: 401 }
        );
      }
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      console.error('[MercadoPago Webhook] SUPABASE_SERVICE_ROLE_KEY não configurado.');
      return NextResponse.json(
        { error: 'SERVER_MISCONFIGURED', message: 'Chave administrativa não configurada.' },
        { status: 500 }
      );
    }

    // 2. Fetch authoritative Preapproval resource from Mercado Pago
    let preapproval: any = null;
    try {
      preapproval = await getSubscriptionPreapproval(String(dataId));
    } catch (err: unknown) {
      console.warn(`[MercadoPago Webhook] Não foi possível obter recurso ${dataId}:`, err);
      // If resource is not preapproval (e.g. payment notification test), return 200 to acknowledge MP
      return NextResponse.json({ status: 'RESOURCE_FETCH_SKIPPED' }, { status: 200 });
    }

    if (!preapproval || !preapproval.id) {
      return NextResponse.json({ status: 'RESOURCE_NOT_FOUND' }, { status: 200 });
    }

    const externalRef = preapproval.external_reference; // e.g. "org_uuid"
    if (!externalRef || !externalRef.startsWith('org_')) {
      return NextResponse.json({ status: 'IGNORED_NO_ORG_REF' }, { status: 200 });
    }

    const organizationId = externalRef.replace('org_', '');

    // 3. Map Mercado Pago preapproval status to OLHO domain status
    let status: SubscriptionStatus = 'active';
    let plan: SubscriptionPlan = 'premium';

    switch (preapproval.status) {
      case 'authorized':
        status = 'active';
        plan = 'premium';
        break;
      case 'paused':
      case 'pending':
        status = 'past_due';
        plan = 'premium';
        break;
      case 'cancelled':
        status = 'cancelled';
        plan = 'free';
        break;
      default:
        status = 'active';
        plan = 'premium';
    }

    const supabaseAdmin = createAdminClient();

    // Query previous subscription record for audit tracking
    const { data: previousSub } = await supabaseAdmin
      .from('subscriptions')
      .select('id, status, plan')
      .eq('organization_id', organizationId)
      .maybeSingle();

    // 4. Update Subscriptions Table (Upsert)
    const { data: updatedSub, error: updateError } = await supabaseAdmin
      .from('subscriptions')
      .upsert(
        {
          organization_id: organizationId,
          plan,
          status,
          mercadopago_preapproval_id: preapproval.id,
          mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
          current_period_start: preapproval.date_created || new Date().toISOString(),
          current_period_end: preapproval.next_payment_date || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'organization_id' }
      )
      .select('id')
      .single();

    if (updateError) {
      console.error('[MercadoPago Webhook] Erro ao atualizar subscription:', updateError);
      return NextResponse.json(
        { error: 'SUBSCRIPTION_UPDATE_FAILED', details: updateError.message },
        { status: 500 }
      );
    }

    // 5. Insert Immutable Audit Log in subscription_events
    const { error: eventError } = await (supabaseAdmin as any).from('subscription_events').insert({
      subscription_id: updatedSub?.id || previousSub?.id || '',
      organization_id: organizationId,
      event_type: action,
      previous_status: previousSub?.status || null,
      new_status: status,
      payload: preapproval,
      external_reference: externalRef,
    });

    if (eventError) {
      console.error('[MercadoPago Webhook] Erro ao registrar subscription_event:', eventError);
    }

    return NextResponse.json({
      status: 'PROCESSED',
      organizationId,
      plan,
      newStatus: status,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno no webhook.';
    console.error('[MercadoPago Webhook Exception]:', err);
    return NextResponse.json({ error: 'WEBHOOK_PROCESSING_FAILED', message }, { status: 500 });
  }
}

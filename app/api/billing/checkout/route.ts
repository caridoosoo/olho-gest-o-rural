import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createSubscriptionPreapproval } from '@/lib/mercadopago/client';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // 1. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { organizationId, returnUrl } = body;

    if (!organizationId) {
      return NextResponse.json(
        { error: 'MISSING_ORGANIZATION_ID', message: 'ID da organização é obrigatório.' },
        { status: 400 }
      );
    }

    // 2. Validate user has manager/owner permission in the organization
    const { data: org } = await (supabase as any)
      .from('organizations')
      .select('id, created_by')
      .eq('id', organizationId)
      .maybeSingle();

    let isAuthorized = org?.created_by === user.id;

    if (!isAuthorized) {
      const { data: members } = await supabase
        .from('farm_members')
        .select('id, farms!inner(organization_id)')
        .eq('user_id', user.id)
        .eq('farms.organization_id', organizationId)
        .eq('status', 'active');

      if (members && members.length > 0) {
        // Active member in farm under this organization
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        {
          error: 'FORBIDDEN',
          message: 'Apenas proprietários ou gestores podem gerenciar a assinatura da organização.',
        },
        { status: 403 }
      );
    }

    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      return NextResponse.json(
        {
          error: 'BILLING_GATEWAY_NOT_CONFIGURED',
          message: 'Gateway de pagamento Mercado Pago não configurado no servidor.',
        },
        { status: 500 }
      );
    }

    const origin = req.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    // returnUrl só vale se for caminho relativo interno — nunca URL externa (open redirect).
    const safeReturnUrl =
      typeof returnUrl === 'string' && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
        ? returnUrl
        : null;
    const finalBackUrl = safeReturnUrl || `${origin}/dashboard/assinatura?billing=success`;

    // 3. Initiate Mercado Pago Preapproval
    const preapproval = await createSubscriptionPreapproval({
      payerEmail: user.email || 'contato@olhorural.com.br',
      organizationId,
      backUrl: finalBackUrl,
      planName: 'OLHO Gestão Rural — Plano Premium Mensal',
      amount: 97.0,
    });

    return NextResponse.json({
      initPoint: preapproval.initPoint,
      preapprovalId: preapproval.id,
      status: preapproval.status,
    });
  } catch (err: unknown) {
    console.error('[Billing Checkout Route Error]:', err);
    return NextResponse.json(
      { error: 'CHECKOUT_INITIALIZATION_FAILED', message: 'Falha ao iniciar checkout.' },
      { status: 500 }
    );
  }
}

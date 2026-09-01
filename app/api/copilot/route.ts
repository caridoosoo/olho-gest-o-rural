import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOrganizationEntitlement } from '@/lib/entitlements/entitlement.service';
import { copilotRateLimiter } from '@/lib/ai/rate-limiter';
import { gatherFarmContext } from '@/lib/ai/prompt-builder';
import { generateCopilotAnswer } from '@/lib/ai/openai.client';
import type { CopilotQueryRequest } from '@/types/copilot.types';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // 1. Session Authentication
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

    // 2. Parse Request Body
    const body: CopilotQueryRequest = await req.json().catch(() => null);
    if (!body || !body.farmId || !body.prompt || !body.prompt.trim()) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: 'Identificador da fazenda e pergunta são obrigatórios.' },
        { status: 400 }
      );
    }

    const { farmId, prompt, conversationHistory } = body;

    // 3. Farm Membership Verification (scoped through RLS)
    const { data: farm, error: farmError } = await (supabase as any)
      .from('farms')
      .select('id, organization_id, name')
      .eq('id', farmId)
      .is('deleted_at', null)
      .maybeSingle();

    if (farmError || !farm) {
      return NextResponse.json(
        { error: 'FARM_NOT_FOUND', message: 'Fazenda não encontrada ou acesso não autorizado.' },
        { status: 403 }
      );
    }

    // 4. Premium Entitlement Enforcement (Server-side check)
    const entitlement = await getOrganizationEntitlement(farm.organization_id, supabase);
    if (!entitlement.hasPremiumAccess) {
      return NextResponse.json(
        {
          error: 'PREMIUM_REQUIRED',
          message:
            'O Copilot Agro é um recurso exclusivo do Plano Premium. Faça o upgrade para desbloquear inteligência artificial ilimitada para sua fazenda.',
          upgradeUrl: '/dashboard/assinatura',
          plan: entitlement.plan,
          status: entitlement.status,
          trialDaysLeft: entitlement.trialDaysLeft,
        },
        { status: 403 }
      );
    }

    // 5. Sliding Window Rate Limiting (20 req/min per user)
    const rateLimit = copilotRateLimiter.check(user.id);
    if (!rateLimit.allowed) {
      const retryAfterSec = Math.ceil(rateLimit.resetMs / 1000);
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message:
            'Limite de consultas ao Copilot Agro atingido temporariamente. Por favor, aguarde alguns instantes.',
          retryAfterSeconds: retryAfterSec,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfterSec),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    // 6. Gather Grounded Multi-Domain Farm Context
    const farmContext = await gatherFarmContext(farmId, supabase as any);
    if (!farmContext) {
      return NextResponse.json(
        { error: 'CONTEXT_RESOLUTION_FAILED', message: 'Falha ao carregar dados da propriedade.' },
        { status: 500 }
      );
    }

    // 7. Execute AI Copilot Query (OpenAI gpt-4o with automatic Heuristic Fallback)
    const copilotResponse = await generateCopilotAnswer({
      prompt: prompt.trim(),
      context: farmContext,
      conversationHistory: conversationHistory?.map((c) => ({
        role: c.role === 'assistant' ? 'assistant' : 'user',
        content: c.content,
      })),
    });

    return NextResponse.json(copilotResponse, {
      status: 200,
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
    });
  } catch (err: unknown) {
    console.error('[Copilot Route Handler Error]:', err);
    const message = err instanceof Error ? err.message : 'Erro interno ao processar consulta do Copilot.';
    return NextResponse.json(
      { error: 'INTERNAL_SERVER_ERROR', message },
      { status: 500 }
    );
  }
}

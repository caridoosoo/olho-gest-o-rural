import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { FinanceService } from '@/lib/services/finance.service';
import { OverviewService } from '@/lib/services/overview.service';
import { copilotRateLimiter } from '@/lib/ai/rate-limiter';
import { buildOlhoContext, buildOlhoSystemPrompt, resolveTenantFarm } from '@/lib/intelligence/context';
import { answerDeterministic } from '@/lib/intelligence/questions';
import { callLlmJson, getProviderSpec } from '@/lib/intelligence/provider';
import { logIntelligenceOp } from '@/lib/intelligence/audit';
import { sanitizeDataField } from '@/lib/intelligence/sanitize';
import { getRequestId, REQUEST_ID_HEADER } from '@/lib/observability/correlation';

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req.headers);
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' }, { status: 401 });
    }
    const body = await req.json().catch(() => null);
    const farmId = body?.farmId?.trim?.();
    const question = sanitizeDataField(body?.question ?? '');
    if (!farmId || !question) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: 'Informe a fazenda e a pergunta.' },
        { status: 400 }
      );
    }
    if (question.length > 500) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: 'Pergunta muito longa. Resuma em uma frase.' },
        { status: 400 }
      );
    }

    // Tenant/farm sempre resolvidos pela sessão — nunca pelo browser.
    const resolved = await resolveTenantFarm(supabase, farmId);
    if (!resolved) {
      return NextResponse.json(
        { error: 'FARM_NOT_FOUND', message: 'Fazenda não encontrada ou acesso não autorizado.' },
        { status: 403 }
      );
    }

    const rate = copilotRateLimiter.check(`${user.id}:${farmId}`);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'RATE_LIMIT_EXCEEDED', message: 'Muitas perguntas em pouco tempo. Aguarde um instante.' },
        { status: 429 }
      );
    }

    const finance = new FinanceService(supabase);
    const overview = new OverviewService(supabase);
    const [entries, jobs] = await Promise.all([
      finance.loadFinancialLedger(farmId).catch(() => []),
      overview.getRecentJobs(farmId, 20).catch(() => []),
    ]);
    const reviewCount = (jobs as any[]).filter((j) => j.status === 'review_required').length;
    const failedCount = (jobs as any[]).filter((j) => j.status === 'failed').length;

    // 1. Determinístico primeiro — perguntas simples nunca chamam LLM.
    const direct = answerDeterministic({
      question,
      farmName: resolved.farmName,
      entries: entries as any,
      reviewCount,
      failedCount,
    });
    if (direct) {
      logIntelligenceOp({
        userId: user.id,
        organizationId: resolved.organizationId,
        farmId,
        operation: 'ask',
        at: new Date().toISOString(),
        requestId,
        provider: 'deterministic',
        model: null,
        status: 'ok',
      });
      return NextResponse.json(direct, { headers: { [REQUEST_ID_HEADER]: requestId } });
    }

    // 2. LLM opcional só para interpretação/síntese, com contexto mínimo.
    const ctx = await buildOlhoContext(supabase, farmId);
    if (!ctx) {
      return NextResponse.json(
        { error: 'CONTEXT_RESOLUTION_FAILED', message: 'Não consegui carregar os dados da fazenda.' },
        { status: 500 }
      );
    }
    const spec = getProviderSpec();
    const raw = await callLlmJson({ system: buildOlhoSystemPrompt(ctx), user: question });
    if (!raw) {
      logIntelligenceOp({
        userId: user.id,
        organizationId: resolved.organizationId,
        farmId,
        operation: 'ask',
        at: new Date().toISOString(),
        requestId,
        provider: 'deterministic',
        model: null,
        status: 'fallback',
      });
      return NextResponse.json({
        intent: 'general',
        answer: 'Não consegui gerar uma explicação agora. Seus dados continuam disponíveis normalmente.',
        period: ctx.periodLabel,
        recordCount: ctx.recordCount,
        sources: [`Movimentações de ${ctx.periodLabel.toLowerCase()}`],
        confidence: 'baixa',
        deterministic: true,
      }, { headers: { [REQUEST_ID_HEADER]: requestId } });
    }
    let answer = 'Não consegui gerar uma explicação agora. Seus dados continuam disponíveis normalmente.';
    try {
      const parsed = JSON.parse(raw) as { answer?: string };
      if (parsed.answer && typeof parsed.answer === 'string' && parsed.answer.trim().length > 0) {
        answer = parsed.answer.trim().slice(0, 1200);
      }
    } catch {
      // mantém fallback
    }
    logIntelligenceOp({
      userId: user.id,
      organizationId: resolved.organizationId,
      farmId,
      operation: 'ask',
      at: new Date().toISOString(),
      provider: 'openai',
      model: spec.model,
      status: 'ok',
    });
    return NextResponse.json({
      intent: 'general',
      answer,
      period: ctx.periodLabel,
      recordCount: ctx.recordCount,
      sources: [`Movimentações de ${ctx.periodLabel.toLowerCase()}`, 'Documentos recebidos'],
      confidence: ctx.recordCount > 0 ? 'media' : 'baixa',
      deterministic: false,
    }, { headers: { [REQUEST_ID_HEADER]: requestId } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno.';
    return NextResponse.json({ error: 'INTERNAL_SERVER_ERROR', message }, { status: 500 });
  }
}

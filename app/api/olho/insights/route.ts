import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { FinanceService } from '@/lib/services/finance.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { OverviewService } from '@/lib/services/overview.service';
import { resolveTenantFarm } from '@/lib/intelligence/context';
import { buildFarmInsights } from '@/lib/intelligence/insights';
import { logIntelligenceOp } from '@/lib/intelligence/audit';
import { getRequestId, REQUEST_ID_HEADER } from '@/lib/observability/correlation';

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req.headers);
  try {
    const supabase = await createClient();
    const farmId = req.nextUrl.searchParams.get('farmId')?.trim();
    if (!farmId) {
      return NextResponse.json({ error: 'INVALID_PAYLOAD', message: 'Informe a fazenda.' }, { status: 400 });
    }
    const resolved = await resolveTenantFarm(supabase, farmId);
    if (!resolved) {
      return NextResponse.json(
        { error: 'FARM_NOT_FOUND', message: 'Fazenda não encontrada ou acesso não autorizado.' },
        { status: 403 }
      );
    }
    const finance = new FinanceService(supabase);
    const documents = new DocumentsService(supabase);
    const overview = new OverviewService(supabase);
    const [entries, docs, jobs] = await Promise.all([
      finance.loadFinancialLedger(farmId).catch(() => []),
      documents.loadDocuments(farmId).catch(() => []),
      overview.getRecentJobs(farmId, 20).catch(() => []),
    ]);
    const insights = buildFarmInsights({
      farmId,
      farmName: resolved.farmName,
      entries: entries as any,
      jobs: jobs as any,
      documents: docs as any,
    });
    logIntelligenceOp({
      userId: resolved.userId,
      organizationId: resolved.organizationId,
      farmId,
      operation: 'insights',
      at: new Date().toISOString(),
      provider: 'deterministic',
      model: null,
      status: 'ok',
      requestId,
    });
    return NextResponse.json({ insights }, { headers: { [REQUEST_ID_HEADER]: requestId } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno.';
    return NextResponse.json({ error: 'INTERNAL_SERVER_ERROR', message }, { status: 500 });
  }
}

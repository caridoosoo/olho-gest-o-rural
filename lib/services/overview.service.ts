/**
 * OLHO Produto — OverviewService: agregados do Início/Fazenda/Movimentações.
 * Reutiliza os services de domínio (sem duplicar consultas na UI).
 * DATABASE → SERVICE → ANALYSIS → UI. Nenhum número é inventado: vazio é vazio.
 */
import { FinanceService } from '@/lib/services/finance.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { HerdService } from '@/lib/services/herd.service';
import { FarmAreasService } from '@/lib/services/farm-areas.service';
import { TenantService } from '@/lib/services/tenant.service';
import type { Farm } from '@/types/tenant.types';
import type { IngestionStatus } from '@/types/ingestion.types';

export interface RecentJob {
  id: string;
  source: string;
  status: IngestionStatus;
  originalFilename: string | null;
  recordsDetected: number;
  recordsImported: number;
  recordsRejected: number;
  receivedAt: string;
}

export interface PendingAction {
  kind: 'review' | 'expiring_document' | 'failed';
  title: string;
  detail: string;
  href: string;
}

export interface FarmOverview {
  farm: Farm | null;
  farmCount: number;
  monthRevenue: number;
  monthExpenses: number;
  monthKey: string;
  documentsTotal: number;
  documentsExpiring: number;
  herdTotal: number;
  areasTotal: number;
  jobsNew: number;
  jobsRegistered: number;
  jobsNeedReview: number;
  automationConnected: boolean;
  automationLastReceivedAt: string | null;
}

const currentMonthKey = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const daysUntil = (iso: string | null): number | null => {
  if (!iso) return null;
  const ms = Date.parse(iso) - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 86_400_000);
};

export class OverviewService {
  private client: any;
  private finance: FinanceService;
  private documents: DocumentsService;
  private herd: HerdService;
  private areas: FarmAreasService;
  private tenant: TenantService;

  constructor(client: any) {
    this.client = client;
    this.finance = new FinanceService(client);
    this.documents = new DocumentsService(client);
    this.herd = new HerdService(client);
    this.areas = new FarmAreasService(client);
    this.tenant = new TenantService(client);
  }

  /** Jobs de ingestão recentes (RLS do usuário; mais novos primeiro). */
  async getRecentJobs(farmId: string, limit = 10): Promise<RecentJob[]> {
    const { data, error } = await this.client
      .from('import_jobs')
      .select('id, source, status, original_filename, records_detected, records_imported, records_rejected, received_at')
      .eq('farm_id', farmId)
      .order('received_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return (data as any[]).map((row) => ({
      id: row.id,
      source: row.source,
      status: row.status as IngestionStatus,
      originalFilename: row.original_filename ?? null,
      recordsDetected: row.records_detected ?? 0,
      recordsImported: row.records_imported ?? 0,
      recordsRejected: row.records_rejected ?? 0,
      receivedAt: row.received_at,
    }));
  }

  /** Agregado do Início: uma rodada de consultas paralelas, sem N+1 na UI. */
  async getFarmOverview(farmId: string): Promise<FarmOverview> {
    const monthKey = currentMonthKey();
    const [farms, summary, docs, animals, farmAreas, jobs, endpoints] = await Promise.all([
      this.tenant.listUserFarms().catch(() => []),
      this.finance.getFinancialSummary(farmId, { startDate: `${monthKey}-01` }).catch(() => null),
      this.documents.loadDocuments(farmId).catch(() => []),
      this.herd.loadHerd(farmId).catch(() => []),
      this.areas.loadAreas(farmId).catch(() => []),
      this.getRecentJobs(farmId, 50).catch(() => [] as RecentJob[]),
      this.client
        .from('ingestion_endpoints')
        .select('enabled, last_used_at')
        .eq('farm_id', farmId)
        .then((res: any) => (res?.data ?? []) as any[])
        .catch(() => [] as any[]),
    ]);

    const farm = farms.find((f: Farm) => f.id === farmId) ?? farms[0] ?? null;
    const expiring = docs.filter((d: any) => {
      const left = daysUntil(d.expires_on ?? null);
      return left !== null && left <= 30;
    }).length;

    const needReview = jobs.filter((j) => j.status === 'review_required').length;
    const registered = jobs.filter((j) => j.status === 'completed').length;
    const lastJob = jobs[0] ?? null;

    return {
      farm,
      farmCount: farms.length,
      monthRevenue: summary?.totalRevenue ?? 0,
      monthExpenses: summary?.totalExpenses ?? 0,
      monthKey,
      documentsTotal: docs.length,
      documentsExpiring: expiring,
      herdTotal: animals.filter((a: any) => !a.deleted_at && (a.status ?? 'Ativo') === 'Ativo').length,
      areasTotal: farmAreas.filter((a: any) => !a.deleted_at).length,
      jobsNew: jobs.length,
      jobsRegistered: registered,
      jobsNeedReview: needReview,
      automationConnected: endpoints.some((e: any) => e.enabled),
      automationLastReceivedAt: lastJob?.receivedAt ?? null,
    };
  }

  /** Ações pendentes reais: revisão, documentos vencendo, falhas. */
  async getPendingActions(farmId: string): Promise<PendingAction[]> {
    const [jobs, docs] = await Promise.all([
      this.getRecentJobs(farmId, 20).catch(() => [] as RecentJob[]),
      this.documents.loadDocuments(farmId).catch(() => []),
    ]);
    const actions: PendingAction[] = [];
    for (const job of jobs.filter((j) => j.status === 'review_required').slice(0, 5)) {
      actions.push({
        kind: 'review',
        title: job.originalFilename ?? 'Documento recebido',
        detail: `${job.recordsDetected} ${job.recordsDetected === 1 ? 'item encontrado' : 'itens encontrados'} para conferir`,
        href: '/movimentacoes',
      });
    }
    for (const job of jobs.filter((j) => j.status === 'failed').slice(0, 3)) {
      actions.push({
        kind: 'failed',
        title: job.originalFilename ?? 'Documento',
        detail: 'Não conseguimos registrar — envie novamente',
        href: '/movimentacoes',
      });
    }
    const expiringDocs = docs
      .map((d: any) => ({ doc: d, left: daysUntil(d.expires_on ?? null) }))
      .filter((x) => x.left !== null && (x.left as number) <= 30)
      .sort((a, b) => (a.left as number) - (b.left as number))
      .slice(0, 5);
    for (const { doc, left } of expiringDocs) {
      actions.push({
        kind: 'expiring_document',
        title: String(doc.document_type ?? 'Documento'),
        detail: (left as number) < 0 ? 'Vencido' : (left as number) === 0 ? 'Vence hoje' : `Vence em ${left} dias`,
        href: '/fazenda',
      });
    }
    return actions;
  }
}

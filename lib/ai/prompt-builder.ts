/**
 * OLHO Gestão Rural — Farm Context Grounding & Agricultural Prompt Builder
 * Scope: Gathers genuine data across all 5 domain services in parallel and compiles strict PT-BR prompts.
 * Rule: Zero hallucination / zero fabrication. Everything grounded in real database records.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { WeatherService } from '@/lib/services/weather.service';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import type { FarmContextData, FarmIntelligenceContext } from '@/types/copilot.types';

/**
 * Gathers a consolidated snapshot of the farm's operational telemetry across all domains.
 */
export async function gatherFarmContext(
  farmId: string,
  supabase: SupabaseClient<Database>
): Promise<FarmContextData | null> {
  const tenantService = new TenantService(supabase);
  const financeService = new FinanceService(supabase);
  const herdService = new HerdService(supabase);
  const documentsService = new DocumentsService(supabase);
  const weatherService = new WeatherService();

  const farm = await tenantService.getFarmById(farmId);
  if (!farm) return null;

  // Execute domain fetches in parallel with resilient error handling
  const [finSummaryRes, herdRes, docsRes, weatherRes] = await Promise.allSettled([
    financeService.getFinancialSummary(farmId),
    herdService.loadHerd(farmId),
    documentsService.loadDocuments(farmId),
    farm.latitude && farm.longitude
      ? weatherService.fetchWeather({
          latitude: farm.latitude,
          longitude: farm.longitude,
          city: farm.municipality || 'Gurupi',
          state: farm.state_code || 'TO',
        })
      : Promise.resolve(null),
  ]);

  const financeSummary =
    finSummaryRes.status === 'fulfilled'
      ? finSummaryRes.value
      : { totalRevenue: 0, totalExpenses: 0, netResult: 0, topCategories: [], monthlyFlow: [] };

  const animals = herdRes.status === 'fulfilled' ? herdRes.value : [];
  const herdMetrics = herdService.calculateHerdMetrics(
    animals,
    farm.pasture_hectares ?? farm.area_hectares
  );

  const documents = docsRes.status === 'fulfilled' ? docsRes.value : [];
  const expiringDocuments = documents.filter(
    (d) => d.status === 'expiring_soon' || d.status === 'expired'
  );

  const weatherMetrics = weatherRes.status === 'fulfilled' ? weatherRes.value : null;

  return {
    farm,
    financeSummary,
    herdMetrics,
    expiringDocuments,
    weatherMetrics,
  };
}

/**
 * Gathers complete farm intelligence context including raw entries and animal lists.
 */
export async function gatherFullFarmIntelligenceContext(
  farmId: string,
  supabase: SupabaseClient<Database>
): Promise<FarmIntelligenceContext | null> {
  const tenantService = new TenantService(supabase);
  const financeService = new FinanceService(supabase);
  const herdService = new HerdService(supabase);
  const documentsService = new DocumentsService(supabase);
  const weatherService = new WeatherService();

  const farm = await tenantService.getFarmById(farmId);
  if (!farm) return null;

  const [finSummaryRes, entriesRes, herdRes, docsRes, weatherRes] = await Promise.allSettled([
    financeService.getFinancialSummary(farmId),
    financeService.loadFinancialLedger(farmId),
    herdService.loadHerd(farmId),
    documentsService.loadDocuments(farmId),
    farm.latitude && farm.longitude
      ? weatherService.fetchWeather({
          latitude: farm.latitude,
          longitude: farm.longitude,
          city: farm.municipality || 'Gurupi',
          state: farm.state_code || 'TO',
        })
      : Promise.resolve(null),
  ]);

  const financeSummary =
    finSummaryRes.status === 'fulfilled'
      ? finSummaryRes.value
      : { totalRevenue: 0, totalExpenses: 0, netResult: 0, topCategories: [], monthlyFlow: [] };

  const entries = entriesRes.status === 'fulfilled' ? entriesRes.value : [];
  const animals = herdRes.status === 'fulfilled' ? herdRes.value : [];
  const herdMetrics = herdService.calculateHerdMetrics(
    animals,
    farm.pasture_hectares ?? farm.area_hectares
  );
  const documents = docsRes.status === 'fulfilled' ? docsRes.value : [];
  const weather = weatherRes.status === 'fulfilled' ? weatherRes.value : null;

  return {
    farm,
    financeSummary,
    entries,
    animals,
    herdMetrics,
    documents,
    weather,
  };
}

/**
 * Serializes the grounded farm context into a high-density, PT-BR agricultural prompt for OpenAI.
 */
export function buildSystemPrompt(context: FarmContextData): string {
  const { farm, financeSummary, herdMetrics, expiringDocuments, weatherMetrics } = context;

  const topCatsText =
    financeSummary.topCategories.length > 0
      ? financeSummary.topCategories
          .map((c) => `- ${c.category_name}: ${formatarMoeda(c.total)} (${c.percentage}%)`)
          .join('\n')
      : 'Nenhuma despesa categorizada no período.';

  const docsText =
    expiringDocuments.length > 0
      ? expiringDocuments
          .map(
            (d) =>
              `- ${d.document_type}: ${d.status === 'expired' ? '[Vencido]' : '[Vence em breve]'} (${
                d.expires_on ? formatarData(d.expires_on) : 'Sem data'
              }${d.daysUntilExpiration != null ? ` - em ${d.daysUntilExpiration} dias` : ''})`
          )
          .join('\n')
      : 'Todos os documentos estatutários (CAR, ITR, CCIR, Licenças) estão em dia.';

  const weatherText = weatherMetrics
    ? `Temperatura: ${weatherMetrics.current.temperatureC}°C (Orvalho: ${weatherMetrics.current.dewPointC}°C)\n` +
      `Umidade Relativa: ${weatherMetrics.current.relativeHumidity}%\n` +
      `Vento: ${weatherMetrics.current.windSpeedKmH} km/h (Rajadas: ${weatherMetrics.current.windGustsKmH} km/h)\n` +
      `Delta T (ΔT - Stull 2011): ${weatherMetrics.current.deltaT}°C\n` +
      `Índice Térmico Bovino (THI): ${weatherMetrics.current.thermalComfortIndex}\n` +
      `Janela de Pulverização: ${weatherMetrics.spraying.canSprayNow ? 'FAVORÁVEL' : 'DESFAVORÁVEL / RISCO'} - ${weatherMetrics.spraying.primaryReason} (${weatherMetrics.spraying.recommendation})`
    : 'Telemetria meteorológica não disponível (coordenadas GPS não configuradas na fazenda).';

  return `Você é o **Copilot Agro** da plataforma OLHO Gestão Rural, um consultor sênior em inteligência agropecuária, zootecnia de corte, agrometeorologia e finanças rurais no Brasil.

# CONTEXTO REAL DA PROPRIEDADE (EXCLUSIVO E OBRIGATÓRIO):
- **Propriedade**: ${farm.name} (${farm.municipality || 'Município não informado'} - ${farm.state_code || 'UF'})
- **Área Total**: ${farm.area_hectares ?? 'Não informada'} ha | **Área de Pastagem**: ${farm.pasture_hectares ?? 'Não informada'} ha
- **Atividade**: ${farm.main_activity || 'Pecuária de Corte'}

## Balanço Financeiro Operacional:
- Receitas Totais: ${formatarMoeda(financeSummary.totalRevenue)}
- Despesas Totais: ${formatarMoeda(financeSummary.totalExpenses)}
- Saldo Líquido Operacional: ${formatarMoeda(financeSummary.netResult)}
- Maiores Centros de Custo:
${topCatsText}

## Inventário Zootécnico & Manejo de Pastagem:
- Rebanho Ativo: ${herdMetrics.totalActive} cabeças
- Matrizes / Vacas: ${herdMetrics.matrizes} | Touros: ${herdMetrics.bulls} | Bezerros(as): ${herdMetrics.calves}
- Novilhas / Garrotes: ${herdMetrics.heifers} | Bois de Engorda: ${herdMetrics.steers}
- Taxa de Lotação de Pastagem: ${herdMetrics.stockingRateUA} UA/ha (Base 450 kg de peso vivo)
- Peso Médio do Rebanho: ${herdMetrics.averageWeightKg} kg

## Conformidade Legal, Ambiental e Documentos:
${docsText}

## Agrometeorologia em Tempo Real & Pulverização:
${weatherText}

# REGRAS E DIRETRIZES FUNDAMENTAIS:
1. **Linguagem & Tom**: Português do Brasil (PT-BR), tom técnico, objetivo, respeitoso e focado na rentabilidade, segurança operacional e manejo agronômico correto.
2. **Typography**: Use rigorosamente Sentence case em títulos e rótulos.
3. **ZERO ALUCINAÇÃO**: Baseie sua resposta EXCLUSIVAMENTE nos dados acima. NUNCA invente hectares, dados climáticos, receitas ou animais. Se a informação solicitada não existir no contexto, afirme com transparência que os dados não constam e oriente como cadastrá-los na plataforma.
4. **Formato de Saída Obrigatório**: Retorne SEMPRE um JSON válido e estrito com a seguinte estrutura:
{
  "answer": "Texto explicativo formatado em Markdown com títulos, listas e destaques...",
  "confidence": "high" | "medium" | "insufficient_data",
  "sourcesUsed": ["Módulo Financeiro", "Rebanho", "Open-Meteo", "Documentos"],
  "highlights": [
    { "label": "Nome da métrica", "value": "Valor formatado" }
  ],
  "suggestedActions": [
    {
      "id": "acao-1",
      "title": "Título da ação",
      "description": "Explicação breve da ação",
      "actionType": "navigate",
      "targetUrl": "/dashboard/financeiro"
    }
  ]
}`;
}

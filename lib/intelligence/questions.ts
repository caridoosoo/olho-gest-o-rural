/**
 * OLHO M4 — Pipeline de perguntas do "Pergunte ao Olho".
 * Pergunta → intent → services (via contexto) → cálculo determinístico →
 * contexto estruturado → LLM opcional → validação → resposta + fontes.
 * Perguntas simples NUNCA chamam LLM (custo, latência, alucinação).
 */
import type { AskAnswer, AskIntent } from '@/types/intelligence.types';
import type { FinancialEntry } from '@/types/finance.types';
import { getSpendingTrend, monthKeyOf, totalForCategoryInMonth } from './analytics';
import { evidenceLine, sanitizeDataField } from './sanitize';

function norm(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ' ');
}

export function detectIntent(question: string): AskIntent {
  const q = norm(question);
  if (/(quanto.*gastei|gasto.*mes|despesa.*mes|total.*gasto|quanto.*gasto)/.test(q)) return 'month_spending';
  if (/(maior.*despesa|maior.*gasto|onde.*gastei.*mais|principal.*custo)/.test(q)) return 'biggest_expense';
  if (/(combustivel|diesel|semente|fertilizante|adubo|defensivo|racao|sal mineral|mao de obra|energia|frete)/.test(q))
    return 'category_spending';
  if (/(documento.*revisao|precisam.*revisao|pendente|revisar|nao.*registrado|falha)/.test(q)) return 'pending_documents';
  if (/(o que mudou|mudanca|resumo.*mes|visao.*geral|situacao)/.test(q)) return 'farm_changes';
  if (/(saldo|sobra|lucro|receita|faturamento|caixa)/.test(q)) return 'balance';
  return 'general';
}

interface AnswerInput {
  question: string;
  farmName: string;
  entries: FinancialEntry[];
  reviewCount: number;
  failedCount: number;
  now?: Date;
}

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function answerDeterministic(input: AnswerInput): AskAnswer | null {
  const now = input.now ?? new Date();
  const intent = detectIntent(input.question);
  const trend = getSpendingTrend(input.entries, now);
  const cur = trend.current;
  const period = cur.label;
  const farm = sanitizeDataField(input.farmName);

  switch (intent) {
    case 'month_spending': {
      if (cur.count === 0) {
        return {
          intent,
          answer: `Não encontrei movimentações registradas em ${period.toLowerCase()}.`,
          period,
          recordCount: 0,
          sources: [`Movimentações de ${period.toLowerCase()}`],
          confidence: 'alta',
          deterministic: true,
        };
      }
      return {
        intent,
        answer:
          `Você gastou ${brl(cur.expenses)} em ${period.toLowerCase()}.\n\n` +
          `${evidenceLine(cur.count, period.toLowerCase())}`,
        period,
        recordCount: cur.count,
        sources: [`Movimentações de ${period.toLowerCase()}`],
        confidence: cur.count >= 3 ? 'alta' : 'media',
        deterministic: true,
      };
    }
    case 'biggest_expense': {
      const top = trend.topCategories[0];
      if (!top) {
        return {
          intent,
          answer: `Não encontrei despesas categorizadas em ${period.toLowerCase()}.`,
          period,
          recordCount: cur.count,
          sources: [`Movimentações de ${period.toLowerCase()}`],
          confidence: 'alta',
          deterministic: true,
        };
      }
      return {
        intent,
        answer:
          `Sua maior despesa em ${period.toLowerCase()} foi ${top.category_name}: ${brl(top.total)} (${top.percentage}% das saídas).\n\n` +
          `${evidenceLine(cur.count, period.toLowerCase())}`,
        period,
        recordCount: cur.count,
        sources: [`Movimentações de ${period.toLowerCase()}`],
        confidence: 'alta',
        deterministic: true,
      };
    }
    case 'category_spending': {
      const q = norm(input.question);
      const keywords = ['combustivel', 'diesel', 'semente', 'fertilizante', 'adubo', 'defensivo', 'racao', 'energia', 'frete', 'mao de obra'];
      const hit = keywords.find((k) => q.includes(k)) ?? '';
      const r = totalForCategoryInMonth(input.entries, cur.key, hit.replace('combustivel', 'combust'));
      if (r.count === 0) {
        return {
          intent,
          answer: `Não encontrei movimentações de ${hit || 'essa categoria'} registradas em ${period.toLowerCase()}.`,
          period,
          recordCount: 0,
          sources: [`Movimentações de ${period.toLowerCase()}`],
          confidence: 'alta',
          deterministic: true,
        };
      }
      return {
        intent,
        answer:
          `Você gastou ${brl(r.total)} com ${r.matchedName ?? hit} em ${period.toLowerCase()}.\n\n` +
          `${evidenceLine(r.count, period.toLowerCase())}`,
        period,
        recordCount: r.count,
        sources: [`Movimentações de ${period.toLowerCase()}`],
        confidence: 'alta',
        deterministic: true,
      };
    }
    case 'pending_documents': {
      const total = input.reviewCount + input.failedCount;
      if (total === 0) {
        return {
          intent,
          answer: 'Nenhum documento pendente. Tudo registrado.',
          period: 'Últimos documentos recebidos',
          recordCount: 0,
          sources: ['Documentos recebidos'],
          confidence: 'alta',
          deterministic: true,
        };
      }
      const parts: string[] = [];
      if (input.reviewCount > 0)
        parts.push(`${input.reviewCount} precisando de revisão`);
      if (input.failedCount > 0) parts.push(`${input.failedCount} que não foram registrados`);
      return {
        intent,
        answer: `Você tem ${parts.join(' e ')}. Confira em Movimentações.`,
        period: 'Últimos documentos recebidos',
        recordCount: total,
        sources: ['Documentos recebidos'],
        confidence: 'alta',
        deterministic: true,
      };
    }
    case 'balance': {
      if (cur.count === 0) {
        return {
          intent,
          answer: `Não encontrei movimentações registradas em ${period.toLowerCase()}.`,
          period,
          recordCount: 0,
          sources: [`Movimentações de ${period.toLowerCase()}`],
          confidence: 'alta',
          deterministic: true,
        };
      }
      return {
        intent,
        answer:
          `Em ${period.toLowerCase()}: entradas ${brl(cur.revenue)}, saídas ${brl(cur.expenses)}, saldo ${brl(cur.net)}.\n\n` +
          `${evidenceLine(cur.count, period.toLowerCase())}`,
        period,
        recordCount: cur.count,
        sources: [`Movimentações de ${period.toLowerCase()}`],
        confidence: 'alta',
        deterministic: true,
      };
    }
    case 'farm_changes': {
      if (cur.count === 0 && input.reviewCount === 0) {
        return {
          intent,
          answer: `Nada novo em ${farm}: sem movimentações nem documentos pendentes no período.`,
          period,
          recordCount: 0,
          sources: [`Movimentações de ${period.toLowerCase()}`, 'Documentos recebidos'],
          confidence: 'alta',
          deterministic: true,
        };
      }
      const v = trend.variationPct;
      const varTxt = v === null ? '' : v >= 0 ? ` Gastos ${v}% acima do mês anterior.` : ` Gastos ${Math.abs(v)}% abaixo do mês anterior.`;
      return {
        intent,
        answer:
          `Em ${period.toLowerCase()}: ${brl(cur.expenses)} em saídas em ${cur.count} movimentações.${varTxt}` +
          (input.reviewCount > 0 ? ` ${input.reviewCount} documento(s) aguardando revisão.` : ''),
        period,
        recordCount: cur.count,
        sources: [`Movimentações de ${period.toLowerCase()}`, 'Documentos recebidos'],
        confidence: 'media',
        deterministic: true,
      };
    }
    default:
      return null;
  }
}

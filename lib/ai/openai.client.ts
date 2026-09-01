/**
 * OLHO Gestão Rural — Server-Only OpenAI Client & Copilot Execution Engine
 * Scope: Server-side isolated OpenAI client with deterministic fallback resilience.
 * Security: 'server-only' boundary ensures OpenAI keys and SDK are never exposed to client bundles.
 */

import 'server-only';
import OpenAI from 'openai';
import type { CopilotQueryResponse, FarmContextData, CopilotMessageRole } from '@/types/copilot.types';
import { buildSystemPrompt } from './prompt-builder';
import { fallbackCopilotEngine } from './fallback-engine';

let openaiClientInstance: OpenAI | null = null;

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'dummy' || apiKey.trim() === '') {
    return null;
  }

  if (!openaiClientInstance) {
    openaiClientInstance = new OpenAI({
      apiKey,
      timeout: 15 * 1000, // 15-second timeout
      maxRetries: 1,
    });
  }

  return openaiClientInstance;
}

export interface GenerateCopilotAnswerParams {
  prompt: string;
  context: FarmContextData;
  conversationHistory?: { role: CopilotMessageRole; content: string }[];
}

/**
 * Generates an intelligent agricultural copilot response using OpenAI gpt-4o,
 * with automatic fallback to the deterministic expert heuristic engine.
 */
export async function generateCopilotAnswer(
  params: GenerateCopilotAnswerParams
): Promise<CopilotQueryResponse> {
  const { prompt, context, conversationHistory = [] } = params;

  const openai = getOpenAIClient();
  if (!openai) {
    // Graceful deterministic heuristic fallback when no API key is set
    return fallbackCopilotEngine(prompt, context);
  }

  try {
    const systemPrompt = buildSystemPrompt(context);

    const historyMessages = conversationHistory.slice(-4).map((m) => ({
      role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: m.content,
    }));

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        ...historyMessages,
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
      max_tokens: 1200,
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      return fallbackCopilotEngine(prompt, context);
    }

    const parsed = JSON.parse(rawContent);

    return {
      answer: parsed.answer || 'Não foi possível sintetizar a resposta com os dados fornecidos.',
      confidence: parsed.confidence === 'high' || parsed.confidence === 'medium' || parsed.confidence === 'insufficient_data'
        ? parsed.confidence
        : 'high',
      sourcesUsed: Array.isArray(parsed.sourcesUsed) && parsed.sourcesUsed.length > 0
        ? parsed.sourcesUsed
        : ['Dados da Propriedade', 'Telemetria do Sistema'],
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      suggestedActions: Array.isArray(parsed.suggestedActions) ? parsed.suggestedActions : [],
      dataFreshness: new Date().toISOString(),
    };
  } catch (error) {
    console.warn('[OpenAI Copilot Execution Warn - Invoking Heuristic Fallback]:', error instanceof Error ? error.message : error);
    return fallbackCopilotEngine(prompt, context);
  }
}

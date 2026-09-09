/**
 * OLHO M4 — Abstração de provider LLM (server-only).
 * Não acopla o sistema a um modelo único. Modelo via env.
 * Custo: LLM só para interpretação/explicação/síntese — nunca para
 * soma, média, percentual ou consulta trivial (isso é determinístico).
 */
import 'server-only';

export interface ProviderSpec {
  name: 'openai' | 'none';
  model: string | null;
}

export function getProviderSpec(): ProviderSpec {
  const key = process.env.OPENAI_API_KEY;
  if (!key || key.trim() === '' || key === 'dummy') return { name: 'none', model: null };
  return { name: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' };
}

export interface LlmCallOptions {
  system: string;
  user: string;
  maxTokens?: number;
  timeoutMs?: number;
}

/**
 * Chamada mínima e econômica ao OpenAI (JSON). Retorna null em qualquer
 * falha — o chamador aplica fallback determinístico e nunca quebra a UI.
 */
export async function callLlmJson(options: LlmCallOptions): Promise<string | null> {
  const spec = getProviderSpec();
  if (spec.name === 'none') return null;
  const apiKey = process.env.OPENAI_API_KEY!;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: spec.model,
        temperature: 0.2,
        max_tokens: options.maxTokens ?? 700,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: options.system },
          { role: 'user', content: options.user },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return json.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

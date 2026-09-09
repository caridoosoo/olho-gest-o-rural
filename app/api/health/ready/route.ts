import { NextResponse } from 'next/server';

/**
 * Readiness: dependências críticas configuradas + alcançáveis.
 * Checagem leve (sem query pesada). Nunca expõe segredos.
 */
export async function GET() {
  const checks: Record<string, 'ok' | 'missing' | 'unreachable'> = {};
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  checks.supabase_env = url ? 'ok' : 'missing';
  checks.billing_env = process.env.MERCADOPAGO_ACCESS_TOKEN ? 'ok' : 'missing';

  if (url) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/health`, {
        signal: controller.signal,
      });
      clearTimeout(t);
      checks.supabase_reachable = res.ok ? 'ok' : 'unreachable';
    } catch {
      checks.supabase_reachable = 'unreachable';
    }
  } else {
    checks.supabase_reachable = 'unreachable';
  }

  const ready = checks.supabase_env === 'ok' && checks.supabase_reachable === 'ok';
  return NextResponse.json(
    { status: ready ? 'ready' : 'degraded', checks, ts: new Date().toISOString() },
    { status: ready ? 200 : 503 }
  );
}

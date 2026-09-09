import { NextResponse } from 'next/server';
import { createHandler } from '@autonoma-ai/server-web';
import { autonomaFactories } from '@/lib/autonoma/factories';

const handler = createHandler({
  scopeField: 'organizationId',
  sharedSecret: process.env.AUTONOMA_SHARED_SECRET!,
  signingSecret: process.env.AUTONOMA_SIGNING_SECRET!,
  factories: autonomaFactories,
  auth: async (user) => {
    if (!user || typeof user.email !== 'string') return {};
    return {
      credentials: { email: user.email, password: 'Autonoma-OLHO-Test-2026!' },
    };
  },
});

export const runtime = 'nodejs';

/**
 * Fábrica de dados de teste (M5): indisponível em produção.
 * O endpoint existe para provisionar massa de teste em dev/staging;
 * em produção ele responderia com credencial de teste fixa em repo.
 */
export const POST = (request: Request) => {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'NOT_AVAILABLE', message: 'Recurso indisponível.' },
      { status: 403 }
    );
  }
  return handler(request);
};

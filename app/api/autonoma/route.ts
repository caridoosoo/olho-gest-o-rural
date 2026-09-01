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
export const POST = (request: Request) => handler(request);

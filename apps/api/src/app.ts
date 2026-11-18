import { randomUUID } from 'node:crypto';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  type ZodTypeProvider,
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AuthVerifierPort, SupabaseJwtAuthVerifier } from './auth/auth-context.js';
import { AppError, sanitizePublicErrorMessage } from './errors.js';
import {
  type AuthRateLimitOptions,
  registerRawBodyParser,
} from './plugins/security-hardening.js';
import { InMemoryRlsRepository } from './repositories/in-memory-rls.repository.js';
import type { OlhoRepository } from './repositories/olho.repository.js';
import { SupabaseOlhoRepository } from './repositories/supabase-olho.repository.js';
import { registerEtapa6Routes } from './routes/etapa6.routes.js';
import { registerEtapa7Routes } from './routes/etapa7.routes.js';
import { registerEtapa8Routes } from './routes/etapa8.routes.js';
import { registerEtapa9LaunchRoutes } from './routes/etapa9-launch.routes.js';
import { registerFinanceiroRoutes } from './routes/financeiro.routes.js';
import { registerFiscalRoutes } from './routes/fiscal.routes.js';
import { registerOnboardingRoutes } from './routes/onboarding.routes.js';

export interface BuildOlhoApiOptions {
  repository?: OlhoRepository;
  authVerifier?: AuthVerifierPort;
  webhookSecret?: string;
  whatsappWebhookSecret?: string;
  mpAccessToken?: string;
  mpWebhookSecret?: string;
  inboundDomain?: string;
  authRateLimitOptions?: AuthRateLimitOptions;
}

function resolveDefaultDependencies(): {
  repository: OlhoRepository;
  authVerifier: AuthVerifierPort;
  storageMode: 'supabase' | 'in_memory_fallback';
} {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || anon;
  const isRealSupabase =
    Boolean(url && anon) &&
    !/seu-project-ref|sua-anon/i.test(`${url}:${anon}`);

  if (isRealSupabase) {
    return {
      repository: new SupabaseOlhoRepository({
        supabaseUrl: url,
        supabaseAnonKey: anon,
        serviceRoleKey: service,
      }),
      authVerifier: new SupabaseJwtAuthVerifier({
        supabaseUrl: url,
        supabaseAnonKey: anon,
        serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
      }),
      storageMode: 'supabase',
    };
  }

  const mem = new InMemoryRlsRepository();
  return {
    repository: mem,
    authVerifier: mem,
    storageMode: 'in_memory_fallback',
  };
}

export async function buildOlhoApiApp(
  options: BuildOlhoApiOptions = {},
): Promise<FastifyInstance> {
  const defaults =
    options.repository && options.authVerifier
      ? {
          repository: options.repository,
          authVerifier: options.authVerifier,
          storageMode: 'in_memory_fallback' as const,
        }
      : resolveDefaultDependencies();

  const repository = options.repository ?? defaults.repository;
  const authVerifier = options.authVerifier ?? defaults.authVerifier;
  const webhookSecret =
    options.webhookSecret ??
    process.env.INBOUND_EMAIL_WEBHOOK_SECRET ??
    'dev-only-webhook-secret-change-me';
  const whatsappWebhookSecret =
    options.whatsappWebhookSecret ??
    process.env.WHATSAPP_WEBHOOK_SECRET ??
    'dev-only-whatsapp-secret-change-me';
  const mpAccessToken =
    options.mpAccessToken ??
    process.env.MP_ACCESS_TOKEN ??
    process.env.MERCADOPAGO_ACCESS_TOKEN ??
    '';
  const mpWebhookSecret =
    options.mpWebhookSecret ??
    process.env.MP_WEBHOOK_SECRET ??
    process.env.MERCADOPAGO_WEBHOOK_SECRET ??
    'dev-only-mp-webhook-secret-change-me';
  const inboundDomain =
    options.inboundDomain ?? process.env.INBOUND_EMAIL_DOMAIN ?? 'notas.olho.agro';

  const app = Fastify({
    logger: false,
    bodyLimit: 5 * 1024 * 1024, // 5 MB max JSON payload
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerRawBodyParser(app);

  // Propaga cabeçalho explícito de Impersonation (`x-impersonate-tenant-id`) para o verificador
  app.addHook('onRequest', async (req) => {
    const impTenant = req.headers['x-impersonate-tenant-id'];
    const auth = req.headers.authorization;
    if (
      typeof impTenant === 'string' &&
      impTenant.trim() &&
      typeof auth === 'string' &&
      auth.startsWith('Bearer ') &&
      !auth.includes('::impersonate::')
    ) {
      req.headers.authorization = `${auth.trim()}::impersonate::${impTenant.trim()}`;
    }
  });

  // Headers de segurança HTTP em todas as respostas
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('Cache-Control', 'no-store');
    return payload;
  });

  // Tratador global sanitizado: NUNCA vaza stack trace, senhas .pfx ou segredos internos
  app.setErrorHandler((err, request, reply) => {
    console.error(`[Fastify Error on ${request.method} ${request.url}]:`, err);
    if (hasZodFastifySchemaValidationErrors(err)) {
      return reply.status(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Os dados enviados são inválidos. Verifique os campos obrigatórios.',
        requestId: request.id,
      });
    }

    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        code: err.code,
        message: sanitizePublicErrorMessage(err.message),
        requestId: request.id,
      });
    }

    return reply.status(500).send({
      code: 'INTERNAL_ERROR',
      message: 'Erro interno ao processar a solicitação.',
      requestId: request.id,
    });
  });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'OLHO - Gestão Rural API',
        description:
          'API-First & Offline-First para gestão financeira, operacional e fiscal de propriedades rurais (PWA Web, Mobile App, WhatsApp Bot & IoT).',
        version: '0.2.0',
      },
    },
    transform: jsonSchemaTransform,
  });

  app.withTypeProvider<ZodTypeProvider>().get(
    '/health',
    {
      schema: {
        tags: ['Infraestrutura'],
        summary: 'Healthcheck do Backend OLHO',
        response: {
          200: z.object({
            status: z.literal('ok'),
            service: z.literal('olho-api'),
            fiscalProvider: z.string(),
            storageMode: z.enum(['supabase', 'in_memory_fallback']),
            timestamp: z.string(),
          }),
        },
      },
    },
    async () => ({
      status: 'ok' as const,
      service: 'olho-api' as const,
      fiscalProvider:
        process.env.FISCAL_GATEWAY_PROVIDER ?? process.env.FISCAL_PROVIDER ?? 'mock',
      storageMode: defaults.storageMode,
      timestamp: new Date().toISOString(),
    }),
  );

  app.get('/openapi.json', async () => app.swagger());

  // Em modo Dual-Mode Local (quando SUPABASE_URL ainda não foi preenchido no .env),
  // expõe bootstrap de sessão local para o PWA funcionar 100% sem travar.
  // Desativado estritamente quando storageMode === 'supabase'!
  if (
    defaults.storageMode === 'in_memory_fallback' &&
    repository instanceof InMemoryRlsRepository &&
    process.env.NODE_ENV !== 'production'
  ) {
    app.withTypeProvider<ZodTypeProvider>().post(
      '/v1/auth/dev-session',
      {
        schema: {
          tags: ['Infraestrutura'],
          summary: 'Cria sessão de desenvolvimento local (ativo exclusivamente em Dual-Mode sem Supabase Cloud).',
          body: z
            .object({
              nomeProdutor: z.string().min(2).max(120).default('Produtor Rural OLHO'),
              email: z.string().email().default('produtor@olho.agro'),
            })
            .default({
              nomeProdutor: 'Produtor Rural OLHO',
              email: 'produtor@olho.agro',
            }),
        },
      },
      async (req) => {
        const token = `dev_${randomUUID().replace(/-/g, '')}`;
        const usuarioId = randomUUID();
        repository.registerTestToken(token, {
          usuarioId,
          email: req.body.email,
          nomeCompleto: req.body.nomeProdutor,
        });
        return {
          accessToken: token,
          usuarioId,
          storageMode: 'in_memory_fallback' as const,
        };
      },
    );
  }

  await registerOnboardingRoutes(app, { repository, authVerifier, inboundDomain });
  await registerFiscalRoutes(app, { repository, authVerifier, webhookSecret });
  await registerFinanceiroRoutes(app, { repository, authVerifier });
  await registerEtapa6Routes(app, {
    repository,
    authVerifier,
    storageMode: defaults.storageMode,
    authRateLimitOptions: options.authRateLimitOptions,
  });
  await registerEtapa7Routes(app, {
    repository,
    authVerifier,
    whatsappWebhookSecret,
    storageMode: defaults.storageMode,
  });
  await registerEtapa8Routes(app, {
    repository,
    authVerifier,
  });
  await registerEtapa9LaunchRoutes(app, {
    repository,
    authVerifier,
    storageMode: defaults.storageMode,
    inboundDomain,
    mpAccessToken,
    mpWebhookSecret,
    authRateLimitOptions: options.authRateLimitOptions,
  });

  return app;
}

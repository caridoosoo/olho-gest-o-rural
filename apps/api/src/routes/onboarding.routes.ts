import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { OnboardingCreateSchema, PropriedadeUpdateConfigSchema } from '@olho/shared';
import { type AuthVerifierPort, requireMembership } from '../auth/auth-context.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';

export async function registerOnboardingRoutes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
    inboundDomain: string;
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    '/v1/onboarding',
    {
      schema: {
        tags: ['Onboarding & Fazendas'],
        summary:
          'Cria a conta rural (Tenant), propriedade inicial, contas caixa e (por padrão) a Fazenda Modelo com 2 notas para teste em 1 toque.',
        body: OnboardingCreateSchema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const created = await deps.repository.executarOnboarding(
        session.principal,
        request.body,
        deps.inboundDomain,
      );
      return reply.status(201).send(created);
    },
  );

  r.get(
    '/v1/propriedades',
    {
      schema: {
        tags: ['Onboarding & Fazendas'],
        summary: 'Lista as propriedades permitidas ao usuário autenticado no Tenant ativo.',
        querystring: z.object({
          tenantId: z.string().uuid().optional(),
        }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
        request.query.tenantId,
      );
      const member = requireMembership(session);
      const items = await deps.repository.listarPropriedades(member, deps.inboundDomain);
      return { items };
    },
  );

  r.delete(
    '/v1/propriedades/:id/limpar-demonstracao',
    {
      schema: {
        tags: ['Onboarding & Fazendas'],
        summary:
          'Apaga em 1 clique 100% dos dados de exemplo da Fazenda Modelo e libera a propriedade para uso real.',
        params: z.object({
          id: z.string().uuid(),
        }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.limparDadosDemonstracao(member, request.params.id);
    },
  );

  r.patch(
    '/v1/propriedades/:id/configuracoes',
    {
      schema: {
        tags: ['Onboarding & Fazendas'],
        summary:
          'Atualiza Perfil Produtivo (Pecuária/Lavoura/Misto), Modo de Interface e ativação do Galpão/Estoque Sombra.',
        params: z.object({ id: z.string().uuid() }),
        body: PropriedadeUpdateConfigSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.atualizarConfiguracoesPropriedade(
        member,
        request.params.id,
        request.body,
        deps.inboundDomain,
      );
    },
  );

  r.get(
    '/v1/propriedades/:id/centros',
    {
      schema: {
        tags: ['Onboarding & Fazendas'],
        summary: 'Lista os Centros Operacionais da propriedade (Pastos, Lotes, Talhões, Máquinas).',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      const items = await deps.repository.listarCentrosOperacionais(member, request.params.id);
      return { items };
    },
  );
}

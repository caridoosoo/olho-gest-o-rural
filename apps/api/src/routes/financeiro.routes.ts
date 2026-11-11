import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  LancamentoFinanceiroCreateSchema,
  ParcelaBaixarSchema,
  SyncOfflineBatchRequestSchema,
} from '@olho/shared';
import { type AuthVerifierPort, requireMembership } from '../auth/auth-context.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';

export async function registerFinanceiroRoutes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    '/v1/lancamentos',
    {
      schema: {
        tags: ['Financeiro & Sync Offline'],
        summary:
          'Registra despesa, receita ou Suprimento de Caixa do Gerente (Quant x Unit = Total) com idempotência por clientMutationId.',
        body: LancamentoFinanceiroCreateSchema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      const created = await deps.repository.criarLancamentoFinanceiro(member, request.body);
      return reply.status(created.deduplicadoPorClientMutationId ? 200 : 201).send(created);
    },
  );

  r.post(
    '/v1/parcelas/:id/baixar',
    {
      schema: {
        tags: ['Financeiro & Sync Offline'],
        summary:
          'Liquida parcela financeira no Regime de Caixa do LCDPR separando retenção FUNRURAL/SENAR de desconto comercial.',
        params: z.object({ id: z.string().uuid() }),
        body: ParcelaBaixarSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.baixarParcelaFinanceira(member, request.params.id, request.body);
    },
  );

  r.get(
    '/v1/propriedades/:id/resumo-caixa',
    {
      schema: {
        tags: ['Financeiro & Sync Offline'],
        summary:
          'Retorna o Resumo Executivo "Lucro no Bolso" (Regime de Caixa) + saldos da Conta Banco e Suprimento do Vaqueiro/Gerente.',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.obterResumoCaixaPropriedade(member, request.params.id);
    },
  );

  r.get(
    '/v1/propriedades/:id/lancamentos',
    {
      schema: {
        tags: ['Financeiro & Sync Offline'],
        summary: 'Lista os lançamentos financeiros recentes e suas parcelas da propriedade.',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      const items = await deps.repository.listarLancamentosRecentes(member, request.params.id);
      return { items };
    },
  );

  r.post(
    '/v1/sync/mutations',
    {
      schema: {
        tags: ['Financeiro & Sync Offline'],
        summary:
          'Sincroniza lote idempotente de mutações Offline-First (PWA Dexie.js / Mobile Expo) com isolamento por item.',
        body: SyncOfflineBatchRequestSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.processarBatchMutacoesOffline(member, request.body.mutations);
    },
  );
}

import {
  BancoRuralHomologadoEnum,
  ConciliarLoteInputSchema,
  ContratoProducaoBarterCreateSchema,
  ImportarExtratoInputSchema,
  StatusContratoBarterEnum,
} from '@olho/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AuthVerifierPort, requireMembership } from '../auth/auth-context.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';

export async function registerEtapa8Routes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  // =========================================================================
  // BLOCO 1 — CONCILIAÇÃO BANCÁRIA RURAL (BB, SICREDI, SICOOB — OFX / CSV)
  // =========================================================================
  r.post(
    '/v1/propriedades/:id/contas/:contaId/extratos/gerar-exemplo',
    {
      schema: {
        tags: ['Conciliação Bancária Rural (BB / Sicredi / Sicoob)'],
        summary:
          'Gera extrato OFX Febraban sintético (BB 001, Sicredi 748, Sicoob 756) alinhado às parcelas em aberto da fazenda para demonstração imediata.',
        params: z.object({
          id: z.string().uuid(),
          contaId: z.string().uuid(),
        }),
        body: z
          .object({
            banco: BancoRuralHomologadoEnum.default('sicredi'),
          })
          .default({ banco: 'sicredi' }),
      },
    },
    async (req) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.gerarExtratoOfxExemplo(
        member,
        req.params.id,
        req.params.contaId,
        req.body.banco,
      );
    },
  );

  r.post(
    '/v1/propriedades/:id/contas/:contaId/extratos/importar',
    {
      schema: {
        tags: ['Conciliação Bancária Rural (BB / Sicredi / Sicoob)'],
        summary:
          'Importa arquivo OFX ou CSV bancário com deduplicação idempotente por FITID e motor de sugestão automática de baixas.',
        params: z.object({
          id: z.string().uuid(),
          contaId: z.string().uuid(),
        }),
        body: ImportarExtratoInputSchema,
      },
    },
    async (req) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.importarExtratoBancario(
        member,
        req.params.id,
        req.params.contaId,
        req.body,
      );
    },
  );

  r.get(
    '/v1/propriedades/:id/contas/:contaId/conciliacao',
    {
      schema: {
        tags: ['Conciliação Bancária Rural (BB / Sicredi / Sicoob)'],
        summary:
          'Lista itens pendentes do extrato bancário pareados contra parcelas abertas e tarifas sugeridas.',
        params: z.object({
          id: z.string().uuid(),
          contaId: z.string().uuid(),
        }),
      },
    },
    async (req) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.listarPendenciasConciliacao(
        member,
        req.params.id,
        req.params.contaId,
      );
    },
  );

  r.post(
    '/v1/propriedades/:id/conciliacao/confirmar-lote',
    {
      schema: {
        tags: ['Conciliação Bancária Rural (BB / Sicredi / Sicoob)'],
        summary:
          'Confirma em 1 toque todas as baixas pareadas e lançamentos avulsos (tarifas/PIX) selecionados.',
        params: z.object({
          id: z.string().uuid(),
        }),
        body: ConciliarLoteInputSchema,
      },
    },
    async (req) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.confirmarConciliacaoLote(member, req.params.id, req.body);
    },
  );

  // =========================================================================
  // BLOCO 2 — CONTRATOS DE VENDA FUTURA, TRAVA DE ARROBA E BARTER
  // =========================================================================
  r.get(
    '/v1/propriedades/:id/contratos-barter',
    {
      schema: {
        tags: ['Contratos Futuros & Barter'],
        summary:
          'Retorna carteira de contratos de venda futura, travas de arroba e Barter com posição comprometida vs. saldo livre.',
        params: z.object({
          id: z.string().uuid(),
        }),
      },
    },
    async (req) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.listarContratosBarter(member, req.params.id);
    },
  );

  r.post(
    '/v1/propriedades/:id/contratos-barter',
    {
      schema: {
        tags: ['Contratos Futuros & Barter'],
        summary: 'Registra novo contrato de venda futura, trava a termo ou operação de Barter.',
        params: z.object({
          id: z.string().uuid(),
        }),
        body: ContratoProducaoBarterCreateSchema.omit({ propriedadeId: true }),
      },
    },
    async (req, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      const created = await deps.repository.criarContratoBarter(member, {
        ...req.body,
        propriedadeId: req.params.id,
      });
      return reply.status(201).send(created);
    },
  );

  r.patch(
    '/v1/propriedades/:id/contratos-barter/:contratoId/status',
    {
      schema: {
        tags: ['Contratos Futuros & Barter'],
        summary: 'Atualiza o status de entrega/liquidação de um contrato futuro ou Barter.',
        params: z.object({
          id: z.string().uuid(),
          contratoId: z.string().uuid(),
        }),
        body: z.object({
          status: StatusContratoBarterEnum,
        }),
      },
    },
    async (req) => {
      const session = await deps.authVerifier.verifyBearerHeader(req.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.atualizarStatusContratoBarter(
        member,
        req.params.id,
        req.params.contratoId,
        req.body.status,
      );
    },
  );
}

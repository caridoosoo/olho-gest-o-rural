import { randomUUID } from 'node:crypto';
import { createOlhoUserClient } from '@olho/database';
import {
  AuthLoginSenhaSchema,
  AuthSolicitarOtpSchema,
  AuthVerificarOtpSchema,
  CriarSessaoContadorDemoSchema,
  EmitirNfpeRapidaSchema,
  ExportarLcdprQuerySchema,
  MovimentacaoRebanhoCreateSchema,
  SincronizarAdapecSchema,
} from '@olho/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  type AuthVerifierPort,
  assertIsTenantOwner,
  requireMembership,
} from '../auth/auth-context.js';
import {
  AppError,
  forbiddenPropertyError,
  unauthorizedError,
} from '../errors.js';
import {
  type AuthRateLimitOptions,
  createAuthRateLimitPreHandler,
} from '../plugins/security-hardening.js';
import { InMemoryRlsRepository } from '../repositories/in-memory-rls.repository.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';

const MovimentarRebanhoRouteBodySchema = MovimentacaoRebanhoCreateSchema.omit({
  propriedadeId: true,
}).extend({
  propriedadeId: z.string().uuid().optional(),
});

export async function registerEtapa6Routes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
    storageMode: 'supabase' | 'in_memory_fallback';
    authRateLimitOptions?: AuthRateLimitOptions;
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const authRateLimit = createAuthRateLimitPreHandler(deps.authRateLimitOptions);

  // =========================================================================
  // 1. LOGIN SEM ATRITO NO CAMPO (OTP 6 DÍGITOS + SENHA COM VERIFICAÇÃO SEGURA)
  // =========================================================================
  r.post(
    '/v1/auth/otp/solicitar',
    {
      preHandler: [authRateLimit],
      schema: {
        tags: ['Autenticação Sem Atrito'],
        summary:
          'Solicita código numérico de 6 dígitos (OTP) por e-mail ou WhatsApp/SMS para login rápido no campo.',
        body: AuthSolicitarOtpSchema,
      },
    },
    async (request) => {
      const identificador = request.body.identificador.trim();
      if (
        deps.storageMode === 'in_memory_fallback' &&
        deps.repository instanceof InMemoryRlsRepository
      ) {
        const challenge = deps.repository.requestLocalOtp(identificador);
        return {
          desafioEnviado: true,
          expiraEmSegundos: challenge.expiraEmSegundos,
          storageMode: 'in_memory_fallback' as const,
          devOtpPreview: challenge.codigoOtp,
        };
      }

      const supabaseUrl = process.env.SUPABASE_URL ?? '';
      const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? '';
      const client = createOlhoUserClient({ supabaseUrl, supabaseAnonKey, accessToken: '' });

      const isEmail = identificador.includes('@');
      const { error } = isEmail
        ? await client.auth.signInWithOtp({ email: identificador })
        : await client.auth.signInWithOtp({ phone: identificador });

      if (error) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Não foi possível enviar o código de 6 dígitos agora. Confira o e-mail ou telefone informado.',
        );
      }

      return {
        desafioEnviado: true,
        expiraEmSegundos: 600,
        storageMode: 'supabase' as const,
      };
    },
  );

  r.post(
    '/v1/auth/otp/verificar',
    {
      preHandler: [authRateLimit],
      schema: {
        tags: ['Autenticação Sem Atrito'],
        summary: 'Valida o código numérico de 6 dígitos (OTP) e devolve sessão JWT autenticada.',
        body: AuthVerificarOtpSchema,
      },
    },
    async (request) => {
      const { identificador, codigoOtp } = request.body;
      if (
        deps.storageMode === 'in_memory_fallback' &&
        deps.repository instanceof InMemoryRlsRepository
      ) {
        const verified = deps.repository.verifyLocalOtp(identificador, codigoOtp);
        return {
          ...verified,
          storageMode: 'in_memory_fallback' as const,
        };
      }

      const supabaseUrl = process.env.SUPABASE_URL ?? '';
      const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? '';
      const client = createOlhoUserClient({ supabaseUrl, supabaseAnonKey, accessToken: '' });
      const isEmail = identificador.includes('@');

      const { data, error } = isEmail
        ? await client.auth.verifyOtp({
            email: identificador.trim(),
            token: codigoOtp,
            type: 'email',
          })
        : await client.auth.verifyOtp({
            phone: identificador.trim(),
            token: codigoOtp,
            type: 'sms',
          });

      if (error || !data.session || !data.user) {
        throw unauthorizedError('Código de 6 dígitos inválido ou expirado.');
      }

      return {
        accessToken: data.session.access_token,
        usuarioId: data.user.id,
        identificador: identificador.trim().toLowerCase(),
        storageMode: 'supabase' as const,
      };
    },
  );

  r.post(
    '/v1/auth/login-senha',
    {
      preHandler: [authRateLimit],
      schema: {
        tags: ['Autenticação Sem Atrito'],
        summary: 'Autentica ou cria acesso rural com e-mail e senha (com comparação em tempo constante).',
        body: AuthLoginSenhaSchema,
      },
    },
    async (request) => {
      if (
        deps.storageMode === 'in_memory_fallback' &&
        deps.repository instanceof InMemoryRlsRepository
      ) {
        const res = deps.repository.loginOrRegisterLocalPassword(request.body);
        return {
          ...res,
          storageMode: 'in_memory_fallback' as const,
        };
      }

      const supabaseUrl = process.env.SUPABASE_URL ?? '';
      const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? '';
      const client = createOlhoUserClient({ supabaseUrl, supabaseAnonKey, accessToken: '' });
      const email = request.body.email.trim().toLowerCase();
      const password = request.body.senha.trim();

      const signInRes = await client.auth.signInWithPassword({ email, password });
      if (signInRes.data.session && signInRes.data.user) {
        return {
          accessToken: signInRes.data.session.access_token,
          usuarioId: signInRes.data.user.id,
          novoCadastro: false,
          storageMode: 'supabase' as const,
        };
      }

      if (request.body.nomeProdutor) {
        const signUpRes = await client.auth.signUp({
          email,
          password,
          options: {
            data: { nome_completo: request.body.nomeProdutor.trim() },
          },
        });
        if (signUpRes.data.session && signUpRes.data.user) {
          return {
            accessToken: signUpRes.data.session.access_token,
            usuarioId: signUpRes.data.user.id,
            novoCadastro: true,
            storageMode: 'supabase' as const,
          };
        }
      }

      throw unauthorizedError('E-mail ou senha inválidos.');
    },
  );

  // =========================================================================
  // 2. ESPELHO DE REBANHO (PASTO REAL vs. FICHA FISCAL ADAPEC / SEFAZ)
  // =========================================================================
  r.get(
    '/v1/propriedades/:id/rebanho/espelho',
    {
      schema: {
        tags: ['Rebanho & Defesa Agropecuária (ADAPEC)'],
        summary:
          'Retorna o comparativo lado a lado entre o Gado no Pasto Real e a Ficha Fiscal Declarada na ADAPEC/SEFAZ.',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.obterEspelhoRebanho(member, request.params.id);
    },
  );

  r.post(
    '/v1/propriedades/:id/rebanho/movimentar',
    {
      schema: {
        tags: ['Rebanho & Defesa Agropecuária (ADAPEC)'],
        summary:
          'Registra nascimento, morte/perda, evolução de era ou manejo em 1 toque (bloqueado para Contador).',
        params: z.object({ id: z.string().uuid() }),
        body: MovimentarRebanhoRouteBodySchema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      if (
        request.body.propriedadeId &&
        request.body.propriedadeId !== request.params.id
      ) {
        throw forbiddenPropertyError(
          'Divergência de propriedade no payload da movimentação (bloqueio BOLA/IDOR).',
        );
      }

      const created = await deps.repository.registrarMovimentacaoRebanho(member, {
        ...request.body,
        propriedadeId: request.params.id,
      });
      return reply.status(201).send(created);
    },
  );

  r.post(
    '/v1/propriedades/:id/rebanho/sincronizar-adapec',
    {
      schema: {
        tags: ['Rebanho & Defesa Agropecuária (ADAPEC)'],
        summary:
          'Registra declaração de campanha/atualização na Ficha ADAPEC igualando o saldo fiscal ao Pasto Real.',
        params: z.object({ id: z.string().uuid() }),
        body: SincronizarAdapecSchema.default({}),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.sincronizarFichaAdapec(member, request.params.id, request.body);
    },
  );

  // =========================================================================
  // 3. EMISSOR DE NFP-e EM < 1 MINUTO ("RECEITAS PRONTAS" EM 3 TOQUES)
  // =========================================================================
  r.post(
    '/v1/propriedades/:id/notas/emitir-nfpe',
    {
      schema: {
        tags: ['Emissor NFP-e (< 1 min)'],
        summary:
          'Emite NFP-e de Produtor em 3 toques (Venda de Gado, Venda de Grãos ou Remessa p/ Conserto) integrando Financeiro, FUNRURAL e Rebanho.',
        params: z.object({ id: z.string().uuid() }),
        body: EmitirNfpeRapidaSchema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      const emitted = await deps.repository.emitirNfpeRapida(
        member,
        request.params.id,
        request.body,
      );
      return reply.status(201).send(emitted);
    },
  );

  // =========================================================================
  // 4. EXPORTADOR OFICIAL LCDPR (.TXT RECEITA FEDERAL) & ACESSO DO CONTADOR
  // =========================================================================
  r.get(
    '/v1/propriedades/:id/lcdpr/exportar',
    {
      schema: {
        tags: ['LCDPR & Portal do Contador'],
        summary:
          'Gera o arquivo oficial .txt do LCDPR (Blocos 0000, 0040, 0045, 0050, Q100, Q200 e 9999). Liberado para Proprietário e Contador.',
        params: z.object({ id: z.string().uuid() }),
        querystring: ExportarLcdprQuerySchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.exportarLcdprTxt(member, request.params.id, request.query);
    },
  );

  if (
    deps.storageMode === 'in_memory_fallback' &&
    deps.repository instanceof InMemoryRlsRepository
  ) {
    const memRepo = deps.repository;
    r.post(
      '/v1/propriedades/:id/contador/sessao-demo',
      {
        schema: {
          tags: ['LCDPR & Portal do Contador'],
          summary:
            'Gera um token real de Contador (somente-leitura RBAC) para testar o Portal do Contador e validar o bloqueio 403 contra escrita.',
          params: z.object({ id: z.string().uuid() }),
          body: CriarSessaoContadorDemoSchema.default({
            nomeContador: 'Contabilidade Agro Audit',
            emailContador: 'contador@escritoriorural.com.br',
          }),
        },
      },
      async (request, reply) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        const member = requireMembership(session);
        const props = await memRepo.listarPropriedades(member, 'notas.olho.agro');
        const target = props.find((p) => p.id === request.params.id);
        if (!target) {
          throw forbiddenPropertyError();
        }
        assertIsTenantOwner(member, target.tenantId, target.id);

        const contadorToken = `cnt_${randomUUID().replace(/-/g, '')}`;
        const contadorUserId = randomUUID();
        memRepo.addMemberToTenant({
          token: contadorToken,
          usuarioId: contadorUserId,
          tenantId: target.tenantId,
          papel: 'contador',
          propriedadesPermitidasIds: [target.id],
        });

        return reply.status(201).send({
          accessToken: contadorToken,
          usuarioId: contadorUserId,
          papel: 'contador' as const,
          propriedadeId: target.id,
          nomeContador: request.body.nomeContador,
          emailContador: request.body.emailContador,
        });
      },
    );
  }
}

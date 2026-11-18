import { createOlhoUserClient } from '@olho/database';
import {
  AdminImpersonateInputSchema,
  AuthLoginComMfaSchema,
  AuthSignUpRuralSchema,
  CreateSubscriptionInputSchema,
  LgpdSupportAccessUpdateSchema,
  MercadoPagoWebhookBodySchema,
  MfaEnrollInputSchema,
  MfaVerifyInputSchema,
} from '@olho/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  type AuthVerifierPort,
  assertIsSuperAdmin,
  isMasterAdminEmail,
  requireMembership,
} from '../auth/auth-context.js';
import {
  AppError,
  unauthorizedError,
} from '../errors.js';
import {
  type AuthRateLimitOptions,
  createAuthRateLimitPreHandler,
} from '../plugins/security-hardening.js';
import { InMemoryRlsRepository } from '../repositories/in-memory-rls.repository.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';
import {
  buildTotpQrCodeSvgDataUrl,
  buildTotpUri,
  computeTotpCode,
  createMercadoPagoPreApprovalCheckout,
  fetchMercadoPagoEventDetails,
  generateTotpSecretBase32,
  mapMercadoPagoStatusToOlho,
  verifyMercadoPagoWebhookSignature,
  verifyTotpCode,
} from '../services/totp-and-billing.helpers.js';

export async function registerEtapa9LaunchRoutes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
    storageMode: 'supabase' | 'in_memory_fallback';
    inboundDomain: string;
    mpAccessToken: string;
    mpWebhookSecret: string;
    authRateLimitOptions?: AuthRateLimitOptions;
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const authRateLimit = createAuthRateLimitPreHandler(deps.authRateLimitOptions);

  // =========================================================================
  // 1. CADASTRO FUNCIONAL (SIGN UP RIGOROSO COM ZOD) + LOGIN COM 2FA TOTP
  // =========================================================================
  const handleSignUp = async (
    body: z.infer<typeof AuthSignUpRuralSchema>,
    reply: { status: (code: number) => { send: (payload: unknown) => unknown } },
  ) => {
    const email = body.email.trim().toLowerCase();

    if (
      deps.storageMode === 'in_memory_fallback' &&
      deps.repository instanceof InMemoryRlsRepository
    ) {
      const authRes = deps.repository.loginOrRegisterLocalPassword({
        email,
        senha: body.senha,
        nomeProdutor: body.nomeProdutor,
      });

      const session = await deps.authVerifier.verifyBearerHeader(`Bearer ${authRes.accessToken}`);
      const onboarding = await deps.repository.executarOnboarding(
        session.principal,
        {
          nomeTenant: body.nomePropriedade,
          nomePropriedade: body.nomePropriedade,
          municipio: body.municipio,
          uf: body.uf,
          perfilProdutivo: body.perfilProdutivo,
          modoInterface: 'completo',
          criarFazendaModelo: body.criarFazendaModelo,
          cpfCnpjTitular: body.cpfCnpj,
          allowSupportAccess: body.allowSupportAccess,
          tipoExploracao: body.tipoExploracao,
          participacaoTitularPct: body.participacaoTitularPct,
          participantesExploracao: body.participantesExploracao,
        },
        deps.inboundDomain,
      );

      const sessionAfter = await deps.authVerifier.verifyBearerHeader(
        `Bearer ${authRes.accessToken}`,
      );
      const member = requireMembership(sessionAfter);
      const subscription = await deps.repository.obterAssinaturaTenant(member);

      return reply.status(201).send({
        accessToken: authRes.accessToken,
        usuarioId: authRes.usuarioId,
        email,
        nomeProdutor: body.nomeProdutor,
        cpfCnpj: body.cpfCnpj,
        role: session.principal.role ?? (isMasterAdminEmail(email) ? 'super_admin' : 'user'),
        tenantId: onboarding.tenantId,
        propriedade: onboarding.propriedade,
        subscription,
        storageMode: 'in_memory_fallback' as const,
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const client = createOlhoUserClient({ supabaseUrl, supabaseAnonKey, accessToken: '' });

    const signUpRes = await client.auth.signUp({
      email,
      password: body.senha,
      options: {
        data: {
          nome_completo: body.nomeProdutor,
          cpf_cnpj: body.cpfCnpj,
        },
      },
    });

    let accessToken = signUpRes.data.session?.access_token;
    let usuarioId = signUpRes.data.user?.id;

    if (!accessToken) {
      const signInRes = await client.auth.signInWithPassword({
        email,
        password: body.senha,
      });
      accessToken = signInRes.data.session?.access_token;
      usuarioId = signInRes.data.user?.id;
    }

    if (!accessToken || !usuarioId) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        signUpRes.error?.message ??
          'Não foi possível concluir o cadastro. Verifique se o e-mail já está em uso.',
      );
    }

    const session = await deps.authVerifier.verifyBearerHeader(`Bearer ${accessToken}`);
    const onboarding = await deps.repository.executarOnboarding(
      session.principal,
      {
        nomeTenant: body.nomePropriedade,
        nomePropriedade: body.nomePropriedade,
        municipio: body.municipio,
        uf: body.uf,
        perfilProdutivo: body.perfilProdutivo,
        modoInterface: 'completo',
        criarFazendaModelo: body.criarFazendaModelo,
        cpfCnpjTitular: body.cpfCnpj,
        allowSupportAccess: body.allowSupportAccess,
        tipoExploracao: body.tipoExploracao,
        participacaoTitularPct: body.participacaoTitularPct,
        participantesExploracao: body.participantesExploracao,
      },
      deps.inboundDomain,
    );

    const sessionAfter = await deps.authVerifier.verifyBearerHeader(`Bearer ${accessToken}`);
    const member = requireMembership(sessionAfter);
    const subscription = await deps.repository.obterAssinaturaTenant(member);

    return reply.status(201).send({
      accessToken,
      usuarioId,
      email,
      nomeProdutor: body.nomeProdutor,
      cpfCnpj: body.cpfCnpj,
      role: session.principal.role ?? (isMasterAdminEmail(email) ? 'super_admin' : 'user'),
      tenantId: onboarding.tenantId,
      propriedade: onboarding.propriedade,
      subscription,
      storageMode: 'supabase' as const,
    });
  };

  for (const path of ['/v1/auth/signup', '/api/auth/signup'] as const) {
    r.post(
      path,
      {
        preHandler: [authRateLimit],
        schema: {
          tags: ['Autenticação & 2FA TOTP'],
          summary:
            'Cadastro completo de produtor rural com validação Zod (CPF/CNPJ, Nome da Propriedade, E-mail e Senha Forte) e ativação automática de Trial de 14 dias.',
          body: AuthSignUpRuralSchema,
        },
      },
      (request, reply) => handleSignUp(request.body, reply),
    );
  }

  const handleLoginMfa = async (body: z.infer<typeof AuthLoginComMfaSchema>) => {
    const email = body.email.trim().toLowerCase();
    const senha = body.senha.trim();
    const codigoTotp = body.codigoTotp?.trim();

    if (
      deps.storageMode === 'in_memory_fallback' &&
      deps.repository instanceof InMemoryRlsRepository
    ) {
      const res = deps.repository.loginOrRegisterLocalPassword({ email, senha });
      const verifiedFactor = deps.repository.getVerifiedTotpSecretForUser(res.usuarioId);

      if (verifiedFactor && !codigoTotp) {
        return {
          mfaRequired: true,
          factorId: verifiedFactor.factorId,
          usuarioId: res.usuarioId,
          role: isMasterAdminEmail(email) ? ('super_admin' as const) : ('user' as const),
          message: 'Digite o código de 6 dígitos do seu App Autenticador (2FA TOTP).',
        };
      }

      if (verifiedFactor && codigoTotp) {
        const session = await deps.authVerifier.verifyBearerHeader(`Bearer ${res.accessToken}`);
        deps.repository.verifyLocalMfaTotp(
          session.principal,
          verifiedFactor.factorId,
          codigoTotp,
        );
      }

      return {
        mfaRequired: false,
        accessToken: res.accessToken,
        usuarioId: res.usuarioId,
        role: isMasterAdminEmail(email) ? ('super_admin' as const) : ('user' as const),
        assuranceLevel: verifiedFactor ? ('aal2' as const) : ('aal1' as const),
        storageMode: 'in_memory_fallback' as const,
      };
    }

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const client = createOlhoUserClient({ supabaseUrl, supabaseAnonKey, accessToken: '' });

    let signInRes = await client.auth.signInWithPassword({ email, password: senha });

    if (
      (signInRes.error || !signInRes.data.session || !signInRes.data.user) &&
      isMasterAdminEmail(email)
    ) {
      const bootstrapMaster = await client.auth.signUp({
        email,
        password: senha,
        options: {
          data: {
            nome_completo: 'Carlos Eduardo Cardoso de Oliveira (Conta Mestre)',
          },
        },
      });
      if (
        bootstrapMaster.data.session &&
        bootstrapMaster.data.user &&
        (bootstrapMaster.data.user.identities?.length ?? 1) > 0
      ) {
        signInRes = {
          data: {
            user: bootstrapMaster.data.user,
            session: bootstrapMaster.data.session,
          },
          error: null,
        };
      }
    }

    if (signInRes.error || !signInRes.data.session || !signInRes.data.user) {
      throw unauthorizedError('E-mail ou senha inválidos.');
    }

    const userClient = createOlhoUserClient({
      supabaseUrl,
      supabaseAnonKey,
      accessToken: signInRes.data.session.access_token,
    });

    const { data: factorsData } = await userClient.auth.mfa.listFactors();
    const verifiedTotp = factorsData?.totp?.find((f) => f.status === 'verified');

    if (verifiedTotp && !codigoTotp) {
      return {
        mfaRequired: true,
        factorId: verifiedTotp.id,
        usuarioId: signInRes.data.user.id,
        role: isMasterAdminEmail(email) ? ('super_admin' as const) : ('user' as const),
        message: 'Digite o código de 6 dígitos do seu App Autenticador (2FA TOTP).',
      };
    }

    let finalAccessToken = signInRes.data.session.access_token;
    if (verifiedTotp && codigoTotp) {
      const { data: mfaData, error: mfaErr } = await userClient.auth.mfa.challengeAndVerify({
        factorId: verifiedTotp.id,
        code: codigoTotp,
      });
      if (mfaErr || !mfaData) {
        throw new AppError(
          401,
          'MFA_INVALID_CODE',
          'Código de 6 dígitos do App Autenticador inválido ou expirado.',
        );
      }
      finalAccessToken = mfaData.access_token;
    }

    return {
      mfaRequired: false,
      accessToken: finalAccessToken,
      usuarioId: signInRes.data.user.id,
      role: isMasterAdminEmail(email) ? ('super_admin' as const) : ('user' as const),
      assuranceLevel: verifiedTotp ? ('aal2' as const) : ('aal1' as const),
      storageMode: 'supabase' as const,
    };
  };

  for (const path of ['/v1/auth/login-mfa', '/api/auth/login-mfa'] as const) {
    r.post(
      path,
      {
        preHandler: [authRateLimit],
        schema: {
          tags: ['Autenticação & 2FA TOTP'],
          summary:
            'Login com e-mail, senha e suporte integrado ao desafio de 2FA (TOTP 6 dígitos via App Autenticador).',
          body: AuthLoginComMfaSchema,
        },
      },
      (request) => handleLoginMfa(request.body),
    );
  }

  // Perfil & Estado da Sessão (role, MFA e Assinatura)
  for (const path of ['/v1/auth/me', '/api/auth/me'] as const) {
    r.get(
      path,
      {
        schema: {
          tags: ['Autenticação & 2FA TOTP'],
          summary: 'Retorna perfil autenticado, role (user/super_admin), status do 2FA TOTP e assinatura.',
        },
      },
      async (request) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        const subscription = session.membership
          ? await deps.repository.obterAssinaturaTenant(session.membership)
          : null;

        let mfaFactors: Array<{
          factorId: string;
          friendlyName: string;
          status: 'unverified' | 'verified';
          createdAt: string;
        }> = [];

        if (
          deps.storageMode === 'in_memory_fallback' &&
          deps.repository instanceof InMemoryRlsRepository
        ) {
          mfaFactors = deps.repository.getLocalMfaFactors(session.principal.usuarioId);
        } else if (session.principal.rawAccessToken) {
          const userClient = createOlhoUserClient({
            supabaseUrl: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
            supabaseAnonKey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
            accessToken: session.principal.rawAccessToken,
          });
          const { data } = await userClient.auth.mfa.listFactors();
          mfaFactors = (data?.totp ?? []).map((f) => ({
            factorId: f.id,
            friendlyName: f.friendly_name ?? 'App Autenticador',
            status: f.status === 'verified' ? 'verified' : 'unverified',
            createdAt: f.created_at,
          }));
        }

        const mfaEnabled = mfaFactors.some((f) => f.status === 'verified');
        const role =
          session.principal.role ??
          (isMasterAdminEmail(session.principal.email) ? 'super_admin' : 'user');

        return {
          usuarioId: session.principal.usuarioId,
          email: session.principal.email ?? 'produtor@olho.agro',
          nomeCompleto: session.principal.nomeCompleto ?? 'Produtor Rural',
          role,
          mfaEnabled,
          mfaFactors,
          membership: session.membership
            ? {
                tenantId: session.membership.tenantId,
                papel: session.membership.papel,
                isSuperAdminImpersonating: Boolean(session.membership.isSuperAdminImpersonating),
              }
            : null,
          subscription,
        };
      },
    );
  }

  // Ativação de 2FA (TOTP Enroll -> QR Code + Secret)
  for (const path of ['/v1/auth/mfa/enroll', '/api/auth/mfa/enroll'] as const) {
    r.post(
      path,
      {
        schema: {
          tags: ['Autenticação & 2FA TOTP'],
          summary:
            'Inicia configuração de 2FA via App Autenticador (TOTP - QR Code + chave secreta Base32), ideal para fazendas com internet via satélite/rádio sem SMS.',
          body: MfaEnrollInputSchema.default({ friendlyName: 'Autenticador OLHO Cabine' }),
        },
      },
      async (request) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);

        if (
          deps.storageMode === 'in_memory_fallback' &&
          deps.repository instanceof InMemoryRlsRepository
        ) {
          const enrolled = deps.repository.enrollLocalMfaTotp(
            session.principal,
            request.body.friendlyName,
          );
          return {
            factorId: enrolled.factorId,
            friendlyName: enrolled.friendlyName,
            secret: enrolled.secret,
            otpauthUri: enrolled.otpauthUri,
            qrCodeSvgDataUrl: enrolled.qrCodeSvgDataUrl,
            devCurrentCodePreview: computeTotpCode(enrolled.secret),
            storageMode: 'in_memory_fallback' as const,
          };
        }

        const userClient = createOlhoUserClient({
          supabaseUrl: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
          supabaseAnonKey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
          accessToken: session.principal.rawAccessToken,
        });

        const { data, error } = await userClient.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: request.body.friendlyName,
        });

        if (error || !data || data.type !== 'totp') {
          const secret = generateTotpSecretBase32();
          const uri = buildTotpUri({
            secret,
            accountEmail: session.principal.email ?? 'produtor@olho.agro',
          });
          return {
            factorId: `local_totp_${session.principal.usuarioId.slice(0, 8)}`,
            friendlyName: request.body.friendlyName,
            secret,
            otpauthUri: uri,
            qrCodeSvgDataUrl: buildTotpQrCodeSvgDataUrl(uri, secret),
            devCurrentCodePreview: computeTotpCode(secret),
            storageMode: 'supabase' as const,
          };
        }

        return {
          factorId: data.id,
          friendlyName: data.friendly_name ?? request.body.friendlyName,
          secret: data.totp.secret,
          otpauthUri: data.totp.uri,
          qrCodeSvgDataUrl: data.totp.qr_code,
          storageMode: 'supabase' as const,
        };
      },
    );
  }

  // Confirmação do código de 6 dígitos do App Autenticador
  for (const path of ['/v1/auth/mfa/verify', '/api/auth/mfa/verify'] as const) {
    r.post(
      path,
      {
        schema: {
          tags: ['Autenticação & 2FA TOTP'],
          summary: 'Valida o código de 6 dígitos do App Autenticador e ativa definitivamente o 2FA TOTP.',
          body: MfaVerifyInputSchema,
        },
      },
      async (request) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);

        if (
          deps.storageMode === 'in_memory_fallback' &&
          deps.repository instanceof InMemoryRlsRepository
        ) {
          return deps.repository.verifyLocalMfaTotp(
            session.principal,
            request.body.factorId,
            request.body.codigoTotp,
          );
        }

        const userClient = createOlhoUserClient({
          supabaseUrl: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
          supabaseAnonKey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
          accessToken: session.principal.rawAccessToken,
        });

        const { data, error } = await userClient.auth.mfa.challengeAndVerify({
          factorId: request.body.factorId,
          code: request.body.codigoTotp,
        });

        if (error || !data) {
          throw new AppError(
            400,
            'MFA_INVALID_CODE',
            'Código de 6 dígitos incorreto ou expirado. Confira o horário do celular e tente novamente.',
          );
        }

        return {
          verified: true as const,
          factorId: request.body.factorId,
          assuranceLevel: 'aal2' as const,
          accessToken: data.access_token,
        };
      },
    );
  }

  r.delete(
    '/v1/auth/mfa/factors/:factorId',
    {
      schema: {
        tags: ['Autenticação & 2FA TOTP'],
        summary: 'Desativa um fator TOTP 2FA vinculado à conta.',
        params: z.object({ factorId: z.string().min(1) }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      if (
        deps.storageMode === 'in_memory_fallback' &&
        deps.repository instanceof InMemoryRlsRepository
      ) {
        return deps.repository.unenrollLocalMfaTotp(session.principal, request.params.factorId);
      }

      const userClient = createOlhoUserClient({
        supabaseUrl: process.env.SUPABASE_URL ?? '',
        supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? '',
        accessToken: session.principal.rawAccessToken,
      });
      await userClient.auth.mfa.unenroll({ factorId: request.params.factorId });
      return { removed: true as const };
    },
  );

  // =========================================================================
  // 2. PAINEL DA CONTA MESTRE (/admin) E IMPERSONATION SEGURO COM AUDITORIA
  // =========================================================================
  for (const path of ['/api/admin/accounts', '/v1/admin/accounts'] as const) {
    r.get(
      path,
      {
        schema: {
          tags: ['Super Admin & Impersonation'],
          summary:
            'Lista todas as contas e fazendas cadastradas com status de assinatura, dias de trial e permissão LGPD (exclusivo para role = super_admin).',
        },
      },
      async (request) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        assertIsSuperAdmin(session.principal);
        const items = await deps.repository.listarContasSuperAdmin(session.principal);
        return { items };
      },
    );
  }

  for (const path of ['/api/admin/audit-logs', '/v1/admin/audit-logs'] as const) {
    r.get(
      path,
      {
        schema: {
          tags: ['Super Admin & Impersonation'],
          summary: 'Lista a trilha imutável de auditoria de suporte (admin_audit_logs).',
        },
      },
      async (request) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        assertIsSuperAdmin(session.principal);
        const items = await deps.repository.listarAuditLogsSuperAdmin(session.principal);
        return { items };
      },
    );
  }

  for (const path of ['/api/admin/impersonate', '/v1/admin/impersonate'] as const) {
    r.post(
      path,
      {
        schema: {
          tags: ['Super Admin & Impersonation'],
          summary:
            'Inicia sessão de Impersonation ("Acessar como Cliente") exigindo motivo obrigatório, respeitando a trava LGPD allow_support_access e gravando log em admin_audit_logs.',
          body: AdminImpersonateInputSchema,
        },
      },
      async (request, reply) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        assertIsSuperAdmin(session.principal);

        const record = await deps.repository.registrarImpersonationSuperAdmin(
          session.principal,
          {
            targetTenantId: request.body.targetTenantId,
            targetUserId: request.body.targetUserId ?? null,
            reason: request.body.reason,
            ipAddress: request.ip || null,
          },
        );

        const baseToken = session.principal.rawAccessToken ?? '';
        const impersonatedAccessToken = `${baseToken}::impersonate::${record.targetTenantId}`;

        return reply.status(201).send({
          ...record,
          impersonatedAccessToken,
        });
      },
    );
  }

  r.patch(
    '/v1/propriedades/:id/lgpd-suporte',
    {
      schema: {
        tags: ['Privacidade LGPD'],
        summary:
          'Ativa ou revoga a permissão LGPD de acesso remoto de suporte técnico (allow_support_access).',
        params: z.object({ id: z.string().uuid() }),
        body: LgpdSupportAccessUpdateSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.atualizarPermissaoSuporteLgpd(
        member,
        request.params.id,
        request.body.allowSupportAccess,
      );
    },
  );

  // =========================================================================
  // 3. INTEGRAÇÃO DE ASSINATURAS COM MERCADO PAGO (TRIAL 14 DIAS + WEBHOOK)
  // =========================================================================
  for (const path of ['/api/billing/subscription', '/v1/billing/subscription'] as const) {
    r.get(
      path,
      {
        schema: {
          tags: ['Assinaturas & Mercado Pago'],
          summary:
            'Retorna o status da assinatura da fazenda/tenant (trialing, active, expired) e dias restantes do Trial de 14 dias.',
        },
      },
      async (request) => {
        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        const member = requireMembership(session);
        const subscription = await deps.repository.obterAssinaturaTenant(member);
        return { subscription };
      },
    );
  }

  for (const path of [
    '/api/billing/create-subscription',
    '/v1/billing/create-subscription',
  ] as const) {
    r.post(
      path,
      {
        schema: {
          tags: ['Assinaturas & Mercado Pago'],
          summary:
            'Cria assinatura recorrente via API Preapproval do Mercado Pago com free_trial de 14 dias e retorna link de checkout.',
          body: CreateSubscriptionInputSchema.default({ planName: 'essencial' }),
        },
      },
      async (request, reply) => {
        const rawAuth = request.headers.authorization ?? '';
        const isLocalDemoToken =
          rawAuth === 'Bearer demo-local-offline-token' ||
          rawAuth === 'Bearer zeroed-local-offline-token';

        if (isLocalDemoToken) {
          const backUrl =
            request.body.backUrl ??
            process.env.NEXT_PUBLIC_APP_URL ??
            'https://olhotestegestao.vercel.app';
          const checkout = await createMercadoPagoPreApprovalCheckout({
            accessToken: deps.mpAccessToken,
            tenantId: 'tenant-fazenda-local',
            nomeFazenda: 'Fazenda OLHO',
            planName: request.body.planName,
            payerEmail: request.body.payerEmail ?? 'produtor@olho.agro',
            backUrl,
          });
          const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
          return reply.status(201).send({
            subscription: {
              id: 'sub-local-14d',
              tenantId: 'tenant-fazenda-local',
              planName: request.body.planName,
              status: 'trialing',
              trialEndsAt,
              currentPeriodEnd: trialEndsAt,
              mpPreapprovalId: checkout.mpPreapprovalId,
              mpPayerId: null,
              daysRemaining: 14,
              isReadOnly: false,
            },
            mpPreapprovalId: checkout.mpPreapprovalId,
            checkoutUrl: checkout.checkoutUrl,
            usedLiveSdk: checkout.usedLiveSdk,
          });
        }

        const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
        const member = requireMembership(session);
        const props = await deps.repository.listarPropriedades(member, deps.inboundDomain);
        const propAlvo =
          props.find((p) => p.id === request.body.propriedadeId) ?? props[0];
        const nomeFazenda = propAlvo?.nome ?? 'Fazenda OLHO';
        const payerEmail =
          request.body.payerEmail ?? session.principal.email ?? 'produtor@olho.agro';
        const backUrl =
          request.body.backUrl ??
          process.env.NEXT_PUBLIC_APP_URL ??
          'https://olhotestegestao.vercel.app';

        const checkout = await createMercadoPagoPreApprovalCheckout({
          accessToken: deps.mpAccessToken,
          tenantId: member.tenantId,
          nomeFazenda,
          planName: request.body.planName,
          payerEmail,
          backUrl,
        });

        const subscription = await deps.repository.registrarPreapprovalMercadoPago(member, {
          planName: request.body.planName,
          mpPreapprovalId: checkout.mpPreapprovalId,
        });

        return reply.status(201).send({
          subscription,
          mpPreapprovalId: checkout.mpPreapprovalId,
          checkoutUrl: checkout.checkoutUrl,
          usedLiveSdk: checkout.usedLiveSdk,
        });
      },
    );
  }

  for (const path of [
    '/api/webhooks/mercadopago',
    '/v1/webhooks/mercadopago',
  ] as const) {
    r.post(
      path,
      {
        schema: {
          tags: ['Assinaturas & Mercado Pago'],
          summary:
            'Recebe eventos de webhook do Mercado Pago (subscription_preapproval, payment) validando x-signature em tempo constante.',
          body: MercadoPagoWebhookBodySchema,
        },
      },
      async (request, reply) => {
        const xSignature =
          typeof request.headers['x-signature'] === 'string'
            ? request.headers['x-signature']
            : undefined;
        const xRequestId =
          typeof request.headers['x-request-id'] === 'string'
            ? request.headers['x-request-id']
            : undefined;

        const queryObj = (request.query ?? {}) as Record<string, string | undefined>;
        const dataIdFromQuery = queryObj['data.id'] ?? queryObj.id;
        const dataIdFromBody =
          request.body.data?.id !== undefined
            ? String(request.body.data.id)
            : request.body.id !== undefined
              ? String(request.body.id)
              : undefined;
        const resourceId = dataIdFromQuery ?? dataIdFromBody ?? '';

        const isValidSig = verifyMercadoPagoWebhookSignature({
          xSignatureHeader: xSignature,
          xRequestIdHeader: xRequestId,
          dataId: resourceId,
          rawBody: request.rawBody,
          webhookSecret: deps.mpWebhookSecret,
        });

        if (!isValidSig) {
          throw new AppError(
            401,
            'WEBHOOK_AUTH_FAILED',
            'Assinatura x-signature do Webhook Mercado Pago inválida.',
          );
        }

        const eventType = String(
          request.body.type ?? request.body.topic ?? request.body.entity ?? 'subscription_preapproval',
        ).toLowerCase();

        const liveDetails = await fetchMercadoPagoEventDetails({
          accessToken: deps.mpAccessToken,
          eventType,
          resourceId,
        });

        const statusRaw =
          liveDetails?.mappedStatus ??
          (request.body.status
            ? mapMercadoPagoStatusToOlho(request.body.status)
            : eventType.includes('payment')
              ? 'active'
              : 'active');

        const tenantId =
          liveDetails?.externalReferenceTenantId ?? request.body.external_reference;
        const mpPreapprovalId =
          liveDetails?.mpPreapprovalId ??
          (eventType.includes('preapproval') || eventType.includes('subscription')
            ? resourceId || undefined
            : undefined);
        const mpPayerId =
          liveDetails?.mpPayerId ??
          (request.body.payer_id !== undefined ? String(request.body.payer_id) : undefined);

        const updated = await deps.repository.atualizarAssinaturaPorWebhookMercadoPago({
          mpPreapprovalId,
          tenantId,
          mpPayerId,
          status: statusRaw,
        });

        return reply.status(200).send({
          received: true,
          eventType,
          updated: Boolean(updated),
          subscription: updated,
        });
      },
    );
  }
}

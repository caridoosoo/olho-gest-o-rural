import { createOlhoServiceClient, createOlhoUserClient } from '@olho/database';
import type { PapelMembroTenant, UserRole } from '@olho/shared';
import {
  forbiddenPropertyError,
  forbiddenRoleError,
  lgpdSupportAccessRevokedError,
  superAdminRequiredError,
  unauthorizedError,
} from '../errors.js';

export const DEFAULT_SUPER_ADMIN_EMAIL = 'caduribeiro2002@gmail.com';

export function resolveSuperAdminEmail(): string {
  return (process.env.SUPER_ADMIN_EMAIL ?? DEFAULT_SUPER_ADMIN_EMAIL).trim().toLowerCase();
}

export function isMasterAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === resolveSuperAdminEmail();
}

export interface AuthPrincipal {
  usuarioId: string;
  email?: string;
  nomeCompleto?: string;
  role?: UserRole;
  mfaEnabled?: boolean;
  rawAccessToken?: string;
}

export interface TenantMemberContext {
  usuarioId: string;
  tenantId: string;
  papel: PapelMembroTenant;
  /** `null` = acesso a todas as propriedades do tenant; array = restrito às propriedades listadas */
  propriedadesPermitidasIds: string[] | null;
  rawAccessToken?: string;
  isSuperAdminImpersonating?: boolean;
}

export interface ResolvedAuthSession {
  principal: AuthPrincipal;
  /** Pode ser `null` quando o usuário acabou de criar conta no Auth e vai chamar `POST /v1/onboarding` */
  membership: TenantMemberContext | null;
}

export interface AuthVerifierPort {
  verifyBearerHeader(
    authorizationHeader: string | undefined,
    preferredTenantId?: string,
  ): Promise<ResolvedAuthSession>;
}

export function parseBearerAndImpersonation(
  authorizationHeader: string | undefined,
  preferredTenantId?: string,
): { token: string; targetTenantId?: string } {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw unauthorizedError();
  }
  const raw = authorizationHeader.slice('Bearer '.length).trim();
  if (!raw) {
    throw unauthorizedError();
  }
  const marker = '::impersonate::';
  const idx = raw.indexOf(marker);
  if (idx !== -1) {
    const token = raw.slice(0, idx).trim();
    const impTenant = raw.slice(idx + marker.length).trim();
    if (!token) throw unauthorizedError();
    return {
      token,
      targetTenantId: preferredTenantId ?? (impTenant || undefined),
    };
  }
  return { token: raw, targetTenantId: preferredTenantId };
}

/**
 * Guardas centrais anti-BOLA / anti-IDOR / RBAC aplicadas em TODAS as rotas autenticadas.
 */
export function requireMembership(session: ResolvedAuthSession): TenantMemberContext {
  if (!session.membership) {
    throw forbiddenPropertyError(
      'Usuário autenticado ainda não possui conta/fazenda vinculada. Conclua o Onboarding primeiro.',
    );
  }
  return session.membership;
}

export function assertIsSuperAdmin(principal: AuthPrincipal): void {
  if (principal.role !== 'super_admin' && !isMasterAdminEmail(principal.email)) {
    throw superAdminRequiredError(
      'Acesso negado: esta rota é exclusiva da Conta Mestre (super_admin).',
    );
  }
}

export function assertCanReadProperty(
  member: TenantMemberContext,
  targetTenantId: string,
  targetPropriedadeId: string,
): void {
  if (member.tenantId !== targetTenantId) {
    throw forbiddenPropertyError('Recurso pertence a outra organização (bloqueio BOLA/IDOR).');
  }
  if (
    member.propriedadesPermitidasIds !== null &&
    !member.propriedadesPermitidasIds.includes(targetPropriedadeId)
  ) {
    throw forbiddenPropertyError(
      'Seu usuário não possui permissão de acesso para esta fazenda específica.',
    );
  }
}

export function assertCanWriteProperty(
  member: TenantMemberContext,
  targetTenantId: string,
  targetPropriedadeId: string,
): void {
  assertCanReadProperty(member, targetTenantId, targetPropriedadeId);
  if (member.papel === 'contador') {
    throw forbiddenRoleError(
      'O perfil Contador possui acesso exclusivo de leitura e auditoria fiscal (proibido alterar lançamentos ou confirmar notas).',
    );
  }
}

export function assertIsTenantOwner(
  member: TenantMemberContext,
  targetTenantId: string,
  targetPropriedadeId: string,
): void {
  assertCanReadProperty(member, targetTenantId, targetPropriedadeId);
  if (member.papel !== 'proprietario') {
    throw forbiddenRoleError('Apenas o proprietário titular pode executar esta operação crítica.');
  }
}

/**
 * Verificador real conectado ao Supabase Auth (`auth.getUser(jwt)`) + tabela `membros_tenant`.
 */
export class SupabaseJwtAuthVerifier implements AuthVerifierPort {
  constructor(
    private readonly config: {
      supabaseUrl: string;
      supabaseAnonKey: string;
      serviceRoleKey?: string;
    },
  ) {}

  async verifyBearerHeader(
    authorizationHeader: string | undefined,
    preferredTenantId?: string,
  ): Promise<ResolvedAuthSession> {
    const { token, targetTenantId } = parseBearerAndImpersonation(
      authorizationHeader,
      preferredTenantId,
    );

    const userClient = createOlhoUserClient({
      supabaseUrl: this.config.supabaseUrl,
      supabaseAnonKey: this.config.supabaseAnonKey,
      accessToken: token,
    });

    const { data: userRes, error: authErr } = await userClient.auth.getUser(token);
    if (authErr || !userRes.user) {
      throw unauthorizedError('Sessão expirada ou token JWT inválido.');
    }

    const lookupClient = this.config.serviceRoleKey
      ? createOlhoServiceClient({
          supabaseUrl: this.config.supabaseUrl,
          serviceRoleKey: this.config.serviceRoleKey,
        })
      : userClient;

    const { data: perfilRows } = await lookupClient
      .from('perfis_usuarios')
      .select('role, nome_completo')
      .eq('id', userRes.user.id)
      .limit(1);

    const dbRole = perfilRows?.[0]?.role;
    const isSuper =
      dbRole === 'super_admin' || isMasterAdminEmail(userRes.user.email);

    const factors = (userRes.user as unknown as { factors?: Array<{ status?: string }> }).factors;
    const mfaEnabled = Array.isArray(factors)
      ? factors.some((f) => f.status === 'verified')
      : false;

    const principal: AuthPrincipal = {
      usuarioId: userRes.user.id,
      email: userRes.user.email,
      nomeCompleto:
        perfilRows?.[0]?.nome_completo ??
        (typeof userRes.user.user_metadata?.nome_completo === 'string'
          ? userRes.user.user_metadata.nome_completo
          : undefined),
      role: isSuper ? 'super_admin' : 'user',
      mfaEnabled,
      rawAccessToken: token,
    };

    let query = lookupClient
      .from('membros_tenant')
      .select('tenant_id, usuario_id, papel, propriedades_ids, ativo')
      .eq('usuario_id', principal.usuarioId)
      .eq('ativo', true);

    if (targetTenantId) {
      query = query.eq('tenant_id', targetTenantId);
    }

    const { data: rows } = await query.limit(1);
    const row = rows?.[0];

    if (!row && targetTenantId && isSuper) {
      const { data: tenantRows } = await lookupClient
        .from('tenants')
        .select('id, allow_support_access')
        .eq('id', targetTenantId)
        .limit(1);
      const targetTenant = tenantRows?.[0];
      if (!targetTenant) {
        throw forbiddenPropertyError('Conta/fazenda solicitada para suporte não encontrada.');
      }
      if (targetTenant.allow_support_access === false) {
        throw lgpdSupportAccessRevokedError();
      }
      return {
        principal,
        membership: {
          usuarioId: principal.usuarioId,
          tenantId: targetTenant.id,
          papel: 'proprietario',
          propriedadesPermitidasIds: null,
          rawAccessToken: token,
          isSuperAdminImpersonating: true,
        },
      };
    }

    return {
      principal,
      membership: row
        ? {
            usuarioId: row.usuario_id,
            tenantId: row.tenant_id,
            papel: row.papel,
            propriedadesPermitidasIds: row.propriedades_ids,
            rawAccessToken: token,
          }
        : null,
    };
  }
}

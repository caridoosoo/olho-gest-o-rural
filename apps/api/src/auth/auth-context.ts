import { createOlhoServiceClient, createOlhoUserClient } from '@olho/database';
import type { PapelMembroTenant } from '@olho/shared';
import {
  forbiddenPropertyError,
  forbiddenRoleError,
  unauthorizedError,
} from '../errors.js';

export interface AuthPrincipal {
  usuarioId: string;
  email?: string;
  nomeCompleto?: string;
  rawAccessToken?: string;
}

export interface TenantMemberContext {
  usuarioId: string;
  tenantId: string;
  papel: PapelMembroTenant;
  /** `null` = acesso a todas as propriedades do tenant; array = restrito às propriedades listadas */
  propriedadesPermitidasIds: string[] | null;
  rawAccessToken?: string;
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
    if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
      throw unauthorizedError();
    }
    const token = authorizationHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw unauthorizedError();
    }

    const userClient = createOlhoUserClient({
      supabaseUrl: this.config.supabaseUrl,
      supabaseAnonKey: this.config.supabaseAnonKey,
      accessToken: token,
    });

    const { data: userRes, error: authErr } = await userClient.auth.getUser(token);
    if (authErr || !userRes.user) {
      throw unauthorizedError('Sessão expirada ou token JWT inválido.');
    }

    const principal: AuthPrincipal = {
      usuarioId: userRes.user.id,
      email: userRes.user.email,
      nomeCompleto:
        typeof userRes.user.user_metadata?.nome_completo === 'string'
          ? userRes.user.user_metadata.nome_completo
          : undefined,
      rawAccessToken: token,
    };

    const lookupClient = this.config.serviceRoleKey
      ? createOlhoServiceClient({
          supabaseUrl: this.config.supabaseUrl,
          serviceRoleKey: this.config.serviceRoleKey,
        })
      : userClient;

    let query = lookupClient
      .from('membros_tenant')
      .select('tenant_id, usuario_id, papel, propriedades_ids, ativo')
      .eq('usuario_id', principal.usuarioId)
      .eq('ativo', true);

    if (preferredTenantId) {
      query = query.eq('tenant_id', preferredTenantId);
    }

    const { data: rows } = await query.limit(1);
    const row = rows?.[0];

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

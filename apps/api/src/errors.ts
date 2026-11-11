export type AppErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN_OR_NOT_FOUND'
  | 'FORBIDDEN_ROLE'
  | 'FORBIDDEN_PROPERTY_ACCESS'
  | 'NOT_DEMO_PROPERTY'
  | 'CONFLICT_SLUG'
  | 'XML_SECURITY_VIOLATION'
  | 'INVALID_XML'
  | 'CERTIFICADO_INVALIDO'
  | 'SEFAZ_DFE_COOLDOWN_656'
  | 'WEBHOOK_AUTH_FAILED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'VALIDATION_ERROR'
  | 'CONFIGURATION_ERROR'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: AppErrorCode;

  constructor(statusCode: number, code: AppErrorCode, publicMessage: string) {
    super(publicMessage);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function unauthorizedError(msg = 'Autenticação obrigatória ou token inválido.'): AppError {
  return new AppError(401, 'UNAUTHORIZED', msg);
}

/**
 * Resposta intencionalmente uniforme (403) para evitar enumeração de UUIDs entre tenants (anti-BOLA/IDOR).
 */
export function forbiddenOrNotFoundError(
  msg = 'Recurso não encontrado ou sem permissão de acesso.',
): AppError {
  return new AppError(403, 'FORBIDDEN_OR_NOT_FOUND', msg);
}

export function forbiddenPropertyError(
  msg = 'Acesso negado para a propriedade informada.',
): AppError {
  return new AppError(403, 'FORBIDDEN_PROPERTY_ACCESS', msg);
}

export function forbiddenRoleError(
  msg = 'Seu perfil de acesso não permite executar esta alteração.',
): AppError {
  return new AppError(403, 'FORBIDDEN_ROLE', msg);
}

/**
 * Sanitiza qualquer mensagem de erro interna antes de logar ou serializar,
 * impedindo vazamento acidental de chaves, tokens Bearer, senhas .pfx ou strings de conexão.
 */
export function sanitizePublicErrorMessage(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, '[REDACTED_DB_URI]')
    .replace(/\bsbp_[A-Za-z0-9_]+\b/g, '[REDACTED_TOKEN]')
    .replace(/\bwhsec_[A-Za-z0-9_]+\b/g, '[REDACTED_SECRET]')
    .replace(/\bv1:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+\b/g, '[REDACTED_VAULT]');
}

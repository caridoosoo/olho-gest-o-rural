import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../errors.js';

declare module 'fastify' {
  interface FastifyRequest {
    rawBody?: string;
    rawBodyBuffer?: Buffer;
  }
}

export interface AuthRateLimitOptions {
  /** Máximo de requisições por janela por chave (IP + identificador). Default: 8 */
  maxAttempts?: number;
  /** Duração da janela em milissegundos. Default: 15 minutos */
  windowMs?: number;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

/**
 * Preserva o Buffer bruto (`request.rawBody` e `request.rawBodyBuffer`) de todas as
 * requisições `application/json`, permitindo verificação determinística de assinatura
 * HMAC-SHA256 sobre os bytes exatos da rede em webhooks fiscais e de WhatsApp.
 */
export function registerRawBodyParser(app: FastifyInstance): void {
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer' },
    (req: FastifyRequest, body: Buffer, done) => {
      const rawStr = body.toString('utf8');
      req.rawBody = rawStr;
      req.rawBodyBuffer = body;

      const trimmed = rawStr.trim();
      if (!trimmed) {
        done(null, {});
        return;
      }

      try {
        done(null, JSON.parse(rawStr));
      } catch (err) {
        const syntaxErr = err as Error & { statusCode?: number };
        syntaxErr.statusCode = 400;
        done(syntaxErr, undefined);
      }
    },
  );
}

/**
 * Cria um hook `preHandler` de Rate Limiting estrito por IP + Identificador
 * para proteger `/v1/auth/otp/solicitar`, `/v1/auth/otp/verificar` e `/v1/auth/login-senha`
 * contra ataques de força bruta e inundação de SMS/e-mail (Denial of Wallet).
 */
export function createAuthRateLimitPreHandler(options: AuthRateLimitOptions = {}) {
  const maxAttempts = options.maxAttempts ?? 8;
  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  const buckets = new Map<string, BucketEntry>();

  return async function authRateLimitPreHandler(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const now = Date.now();
    const ip = request.ip || '127.0.0.1';
    const bodyObj =
      request.body && typeof request.body === 'object'
        ? (request.body as Record<string, unknown>)
        : {};
    const rawId =
      typeof bodyObj.identificador === 'string'
        ? bodyObj.identificador
        : typeof bodyObj.email === 'string'
          ? bodyObj.email
          : 'anon';
    const normalizedId = rawId.trim().toLowerCase() || 'anon';
    const routeKey = request.routeOptions?.url ?? request.url;
    const key = `${routeKey}|${ip}|${normalizedId}`;

    const existing = buckets.get(key);
    if (!existing || now >= existing.resetAtMs) {
      const resetAtMs = now + windowMs;
      buckets.set(key, { count: 1, resetAtMs });
      reply.header('X-RateLimit-Limit', String(maxAttempts));
      reply.header('X-RateLimit-Remaining', String(Math.max(0, maxAttempts - 1)));
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, maxAttempts - existing.count);
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000));

    reply.header('X-RateLimit-Limit', String(maxAttempts));
    reply.header('X-RateLimit-Remaining', String(remaining));

    if (existing.count > maxAttempts) {
      reply.header('Retry-After', String(retryAfterSec));
      throw new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        `Muitas tentativas seguidas. Aguarde ${retryAfterSec} segundos antes de tentar novamente.`,
      );
    }
  };
}

/**
 * OLHO M6 — Correlation ID.
 * Um ID por requisição permite rastrear EMAIL → N8N → API → INGESTION
 * → DATABASE nos logs sem expor nada técnico ao produtor.
 */
import { randomUUID } from 'node:crypto';

export const REQUEST_ID_HEADER = 'x-request-id';

export function getRequestId(headers: Headers): string {
  const incoming = headers.get(REQUEST_ID_HEADER)?.trim();
  if (incoming && /^[A-Za-z0-9_-]{8,64}$/.test(incoming)) return incoming;
  return randomUUID();
}

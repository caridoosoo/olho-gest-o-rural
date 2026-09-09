/**
 * OLHO M6 — Log estruturado mínimo.
 * Todo evento carrega: timestamp, requestId, tenant, farm, operação,
 * status. Nunca: segredos, corpos de documento, prompts, SQL.
 */
export interface OpsEvent {
  requestId: string;
  tenantId?: string | null;
  farmId?: string | null;
  operation: string;
  status: 'ok' | 'fallback' | 'error' | 'denied';
  errorCode?: string;
  durationMs?: number;
}

export function logOps(event: OpsEvent): void {
  console.info(JSON.stringify({ ts: new Date().toISOString(), ...event }));
}

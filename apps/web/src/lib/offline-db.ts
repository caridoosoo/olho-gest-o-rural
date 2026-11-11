import Dexie, { type EntityTable } from 'dexie';
import type { OfflineMutationEnvelope } from '@olho/shared';

export const MAX_OFFLINE_MUTATION_ATTEMPTS = 3;

export interface StoredOfflineMutation extends OfflineMutationEnvelope {
  descricaoAmigavel: string;
  tentativas: number;
  ultimoErroCodigo?: string;
}

export interface FailedOfflineMutation extends StoredOfflineMutation {
  movidoParaAnaliseEm: string;
}

export interface StoredSessionRecord {
  key: 'active_session';
  accessToken: string;
  propriedadeAtivaId: string | null;
  escalaVisual: 'normal' | 'grande' | 'extra_grande';
}

export interface SyncBatchItemOutcome {
  clientMutationId: string;
  status: 'applied' | 'duplicate_ignored' | 'error';
  entidadeId?: string;
  errorCode?: string;
}

export interface ClassificacaoSyncOfflineResult {
  idsParaRemoverDaFila: string[];
  itensParaAtualizarTentativa: StoredOfflineMutation[];
  itensParaFilaAnalise: FailedOfflineMutation[];
}

/**
 * Classifica o retorno do lote de sincronização offline:
 * - Mutação aplicada ou duplicada: removida da fila ativa.
 * - Mutação com erro: incrementa `tentativas`. Ao atingir 3 falhas consecutivas,
 *   desvia para a fila de análise (`failedMutations`) evitando bloqueio contínuo ("poison pill").
 */
export function classificarResultadoSyncOffline(
  pendentes: StoredOfflineMutation[],
  resultados: SyncBatchItemOutcome[],
  agoraIso = new Date().toISOString(),
): ClassificacaoSyncOfflineResult {
  const mapaPendentes = new Map(pendentes.map((p) => [p.clientMutationId, p]));
  const idsParaRemoverDaFila: string[] = [];
  const itensParaAtualizarTentativa: StoredOfflineMutation[] = [];
  const itensParaFilaAnalise: FailedOfflineMutation[] = [];

  for (const res of resultados) {
    const original = mapaPendentes.get(res.clientMutationId);
    if (!original) continue;

    if (res.status === 'applied' || res.status === 'duplicate_ignored') {
      idsParaRemoverDaFila.push(res.clientMutationId);
      continue;
    }

    const novasTentativas = (original.tentativas ?? 0) + 1;
    const atualizado: StoredOfflineMutation = {
      ...original,
      tentativas: novasTentativas,
      ultimoErroCodigo: res.errorCode ?? 'SYNC_ERROR',
    };

    if (novasTentativas >= MAX_OFFLINE_MUTATION_ATTEMPTS) {
      idsParaRemoverDaFila.push(res.clientMutationId);
      itensParaFilaAnalise.push({
        ...atualizado,
        movidoParaAnaliseEm: agoraIso,
      });
    } else {
      itensParaAtualizarTentativa.push(atualizado);
    }
  }

  return {
    idsParaRemoverDaFila,
    itensParaAtualizarTentativa,
    itensParaFilaAnalise,
  };
}

export class OlhoOfflineDexie extends Dexie {
  pendingMutations!: EntityTable<StoredOfflineMutation, 'clientMutationId'>;
  failedMutations!: EntityTable<FailedOfflineMutation, 'clientMutationId'>;
  sessionStore!: EntityTable<StoredSessionRecord, 'key'>;

  constructor() {
    super('olho_gestao_rural_pwa_v1');
    this.version(1).stores({
      pendingMutations: 'clientMutationId, propriedadeId, operacao, criadoEmDispositivo',
      sessionStore: 'key',
    });
    this.version(2).stores({
      pendingMutations: 'clientMutationId, propriedadeId, operacao, criadoEmDispositivo',
      failedMutations: 'clientMutationId, propriedadeId, operacao, movidoParaAnaliseEm',
      sessionStore: 'key',
    });
  }
}

let singletonDb: OlhoOfflineDexie | null = null;

export function getOfflineDb(): OlhoOfflineDexie | null {
  if (typeof window === 'undefined') return null;
  if (!singletonDb) {
    singletonDb = new OlhoOfflineDexie();
  }
  return singletonDb;
}

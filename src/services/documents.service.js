/**
 * OLHO Compliance Documents Service
 * Version: 2.0.0
 * Architecture: Supabase PostgREST Gateway for Statutory Records & Expiration Tracking
 */

import { getSupabaseClient } from './supabase.service.js';
import { getState, setState } from '../core/state.js';
import { emit, EVENT_CHANNELS } from '../core/events.js';

/**
 * Calculates statutory document status badge given expiration date.
 * 
 * @param {string | null} expiresOn - ISO date 'YYYY-MM-DD'
 * @param {Date} [referenceDate=new Date()]
 * @returns {{ status: 'EM_DIA'|'VENCENDO'|'VENCIDO'|'SEM_VALIDADE', label: string, cssClass: string, daysRemaining: number | null }}
 */
export function calculateStatusBadge(expiresOn, referenceDate = new Date()) {
  if (!expiresOn) {
    return {
      status: 'SEM_VALIDADE',
      label: 'SEM VALIDADE',
      cssClass: 'badge-cinza',
      daysRemaining: null
    };
  }

  const venc = new Date(expiresOn + 'T00:00:00');
  if (isNaN(venc.getTime())) {
    return {
      status: 'SEM_VALIDADE',
      label: 'SEM VALIDADE',
      cssClass: 'badge-cinza',
      daysRemaining: null
    };
  }

  const diffMs = venc.getTime() - referenceDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: 'VENCIDO',
      label: 'VENCIDO',
      cssClass: 'badge-terra',
      daysRemaining: diffDays
    };
  }

  if (diffDays <= 30) {
    return {
      status: 'VENCENDO',
      label: `VENCE EM ${diffDays} DIA(S)`,
      cssClass: 'badge-amarelo',
      daysRemaining: diffDays
    };
  }

  return {
    status: 'EM_DIA',
    label: 'EM DIA',
    cssClass: 'badge-verde',
    daysRemaining: diffDays
  };
}

/**
 * Loads active compliance documents for a farm.
 * @param {string} farmId
 */
export async function loadDocuments(farmId) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('documents')
    .select('id, document_type, document_number, issued_on, expires_on, notes, created_at')
    .eq('farm_id', farmId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  const mapped = (data || []).map(d => ({
    id: d.id,
    tipo: d.document_type,
    numero: d.document_number || '',
    emissao: d.issued_on || '',
    vencimento: d.expires_on || '',
    obs: d.notes || ''
  }));

  if (getState().tenant?.activeFarmId === farmId) {
    setState(prev => ({
      documents: {
        ...prev.documents,
        records: mapped
      }
    }), 'LOAD_DOCUMENTS');
  }

  return mapped;
}

/**
 * Inserts or updates a statutory document record in `public.documents`.
 * 
 * @param {Object} payload
 */
export async function saveDocument(payload) {
  const { id, farmId, documentType, documentNumber, issuedOn, expiresOn, notes } = payload;
  const { auth } = getState();
  const supabase = getSupabaseClient();

  const record = {
    farm_id: farmId,
    document_type: documentType,
    document_number: documentNumber ? String(documentNumber).trim() : null,
    issued_on: issuedOn || null,
    expires_on: expiresOn || null,
    notes: notes ? String(notes).trim() : null,
    created_by: auth.user?.id || null
  };

  const query = id
    ? supabase.from('documents').update(record).eq('id', id).eq('farm_id', farmId).select().single()
    : supabase.from('documents').insert(record).select().single();

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  await loadDocuments(farmId);
  emit(EVENT_CHANNELS.DOCUMENT_MUTATED, { action: id ? 'update' : 'create', doc: data });
  return data;
}

/**
 * Soft-deletes a document record.
 * @param {string} farmId
 * @param {string} documentId
 */
export async function deleteDocument(farmId, documentId) {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('documents')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', documentId)
    .eq('farm_id', farmId);

  if (error) {
    throw error;
  }

  setState(prev => ({
    documents: {
      ...prev.documents,
      records: prev.documents.records.filter(d => d.id !== documentId)
    }
  }), 'DELETE_DOCUMENT');

  emit(EVENT_CHANNELS.DOCUMENT_MUTATED, { action: 'delete', documentId });
}

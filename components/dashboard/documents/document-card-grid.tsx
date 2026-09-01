'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatarData } from '@/lib/utils/formatters';
import { deleteDocumentAction } from '@/app/actions/documents.actions';
import type { DocumentRecord, DocumentStatus } from '@/types/documents.types';
import { DocumentDialog } from './document-dialog';
import {
  FileCheck,
  Plus,
  Search,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Edit2,
  Trash2,
} from 'lucide-react';

interface DocumentCardGridProps {
  farmId: string;
  initialDocuments: DocumentRecord[];
}

export function DocumentCardGrid({ farmId, initialDocuments }: DocumentCardGridProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredDocuments = initialDocuments.filter((doc) => {
    if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        doc.document_type.toLowerCase().includes(term) ||
        (doc.document_number && doc.document_number.toLowerCase().includes(term)) ||
        (doc.notes && doc.notes.toLowerCase().includes(term))
      );
    }
    return true;
  });

  const handleDelete = (docId: string) => {
    if (!confirm('Deseja realmente remover este documento de compliance?')) return;

    startTransition(async () => {
      await deleteDocumentAction(farmId, docId);
      router.refresh();
    });
  };

  const renderBadge = (status?: DocumentStatus, days?: number | null) => {
    switch (status) {
      case 'expired':
        return (
          <span className="flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-950/60 dark:text-red-300">
            <XCircle className="h-3 w-3" />
            <span>Vencido</span>
          </span>
        );
      case 'expiring_soon':
        return (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="h-3 w-3" />
            <span>Vence em {days}d</span>
          </span>
        );
      case 'valid':
        return (
          <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            <span>Válido ({days}d)</span>
          </span>
        );
      case 'no_expiration':
      default:
        return (
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-stone-600 dark:bg-stone-800 dark:text-stone-400">
            Sem validade
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar documento ou protocolo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-4 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | 'all')}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
          >
            <option value="all">Todos os status</option>
            <option value="valid">Válidos</option>
            <option value="expiring_soon">Vencendo em breve</option>
            <option value="expired">Vencidos</option>
            <option value="no_expiration">Sem validade</option>
          </select>
        </div>

        <button
          onClick={() => {
            setEditingDoc(null);
            setIsDialogOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>Cadastrar documento</span>
        </button>
      </div>

      {/* Cards Grid */}
      {filteredDocuments.length === 0 ? (
        <div className="rounded-2xl border border-stone-200/80 bg-white p-12 text-center text-xs text-stone-400 dark:border-stone-800 dark:bg-stone-900/50">
          Nenhum documento de compliance registrado com os filtros atuais.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-stone-800 dark:bg-stone-900/50"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <FileCheck className="h-5 w-5" />
                  </div>
                  {renderBadge(doc.status, doc.daysUntilExpiration)}
                </div>

                <h3 className="mt-3 text-sm font-bold text-stone-900 dark:text-white leading-snug">
                  {doc.document_type}
                </h3>

                {doc.document_number && (
                  <p className="mt-1 text-xs font-mono font-medium text-stone-600 dark:text-stone-300">
                    Nº {doc.document_number}
                  </p>
                )}

                <div className="mt-3 space-y-1 text-[11px] text-stone-500 dark:text-stone-400">
                  {doc.issued_on && (
                    <div>Emissão: <strong className="text-stone-700 dark:text-stone-300">{formatarData(doc.issued_on)}</strong></div>
                  )}
                  {doc.expires_on && (
                    <div>Validade: <strong className="text-stone-700 dark:text-stone-300">{formatarData(doc.expires_on)}</strong></div>
                  )}
                </div>

                {doc.notes && (
                  <p className="mt-3 text-xs text-stone-500 dark:text-stone-400 italic line-clamp-2">
                    &ldquo;{doc.notes}&rdquo;
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                <button
                  onClick={() => {
                    setEditingDoc(doc);
                    setIsDialogOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white"
                  title="Editar documento"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(doc.id)}
                  disabled={isPending}
                  className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                  title="Excluir documento"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Dialog */}
      <DocumentDialog
        farmId={farmId}
        isOpen={isDialogOpen}
        documentToEdit={editingDoc}
        onClose={() => {
          setIsDialogOpen(false);
          setEditingDoc(null);
        }}
      />
    </div>
  );
}

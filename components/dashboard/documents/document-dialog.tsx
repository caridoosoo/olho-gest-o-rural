'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveDocumentAction } from '@/app/actions/documents.actions';
import type { DocumentRecord, CreateDocumentDTO, UpdateDocumentDTO } from '@/types/documents.types';
import { FileCheck, X, AlertCircle } from 'lucide-react';

const DOCUMENT_TYPES = [
  'CCIR — Certificado de Cadastro de Imóvel Rural',
  'ITR — Imposto Territorial Rural',
  'CAR — Cadastro Ambiental Rural',
  'GTA — Guia de Trânsito Animal',
  'Licença Ambiental de Operação (LAO)',
  'Outorga de Água / Uso Hídrico',
  'ART — Anotação de Responsabilidade Técnica',
  'Contrato de Arrendamento / Parceria',
  'Matrícula do Imóvel Registrada',
  'Outro Documento de Compliance',
];

interface DocumentDialogProps {
  farmId: string;
  isOpen: boolean;
  documentToEdit?: DocumentRecord | null;
  onClose: () => void;
}

export function DocumentDialog({
  farmId,
  isOpen,
  documentToEdit,
  onClose,
}: DocumentDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [documentType, setDocumentType] = useState(
    documentToEdit?.document_type || DOCUMENT_TYPES[0]
  );
  const [documentNumber, setDocumentNumber] = useState(documentToEdit?.document_number || '');
  const [issuedOn, setIssuedOn] = useState(documentToEdit?.issued_on || '');
  const [expiresOn, setExpiresOn] = useState(documentToEdit?.expires_on || '');
  const [notes, setNotes] = useState(documentToEdit?.notes || '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!documentType.trim()) {
      setErrorMessage('Selecione o tipo do documento.');
      return;
    }

    startTransition(async () => {
      const dto: CreateDocumentDTO | UpdateDocumentDTO = {
        id: documentToEdit?.id,
        farm_id: farmId,
        document_type: documentType.trim(),
        document_number: documentNumber.trim() || undefined,
        issued_on: issuedOn || undefined,
        expires_on: expiresOn || undefined,
        notes: notes.trim() || undefined,
      };

      const res = await saveDocumentAction(dto);

      if (res.success) {
        onClose();
        router.refresh();
      } else {
        setErrorMessage(res.error || 'Falha ao salvar documento.');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <FileCheck className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-stone-900 dark:text-white">
              {documentToEdit ? 'Editar documento de compliance' : 'Cadastrar novo documento'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:text-stone-700 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Tipo do documento *
            </label>
            <select
              required
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Número / código / protocolo
            </label>
            <input
              type="text"
              placeholder="Ex: 123.456.789-0 ou Protocolo 2026/08"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Data de emissão
              </label>
              <input
                type="date"
                value={issuedOn}
                onChange={(e) => setIssuedOn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Data de vencimento / validade
              </label>
              <input
                type="date"
                value={expiresOn}
                onChange={(e) => setExpiresOn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Observações / órgão emissor
            </label>
            <textarea
              rows={3}
              placeholder="Ex: Emitido pelo INCRA / Órgão Estadual do Meio Ambiente. Renovação anual."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {isPending ? 'Salvando...' : 'Salvar documento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

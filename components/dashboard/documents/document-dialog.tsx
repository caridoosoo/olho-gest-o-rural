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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--olho-pine-950)]/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileCheck className="h-4 w-4" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              {documentToEdit ? 'Editar documento de compliance' : 'Cadastrar novo documento'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-h-9 min-w-9 rounded-lg p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-foreground">
              Tipo do documento *
            </label>
            <select
              required
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground">
              Número / código / protocolo
            </label>
            <input
              type="text"
              placeholder="Ex: 123.456.789-0 ou Protocolo 2026/08"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-foreground">
                Data de emissão
              </label>
              <input
                type="date"
                value={issuedOn}
                onChange={(e) => setIssuedOn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground">
                Data de vencimento / validade
              </label>
              <input
                type="date"
                value={expiresOn}
                onChange={(e) => setExpiresOn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground">
              Observações / órgão emissor
            </label>
            <textarea
              rows={3}
              placeholder="Ex: Emitido pelo INCRA / Órgão Estadual do Meio Ambiente. Renovação anual."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
            />
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--olho-clay-600)]" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="min-h-10 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? 'Salvando...' : 'Salvar documento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

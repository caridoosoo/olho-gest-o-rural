'use client';

import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { validateUploadFile, parseNFeXML, type ParsedNFeData } from '@/lib/utils/validators';

interface InvoiceDropzoneProps {
  onParsedData: (data: ParsedNFeData) => void;
}

export function InvoiceDropzone({ onParsedData }: InvoiceDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setError(null);
    setFileName(file.name);

    const validation = validateUploadFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Arquivo inválido.');
      return;
    }

    setIsProcessing(true);

    try {
      if (validation.ext === 'xml') {
        const text = await file.text();
        const parsed = parseNFeXML(text);
        onParsedData(parsed);
      } else if (validation.ext === 'pdf') {
        // PDF parser fallback: mock structure to prompt user to verify
        const parsed: ParsedNFeData = {
          numero: file.name.replace(/\D/g, '').slice(0, 9) || 'S/N',
          data: new Date().toISOString().substring(0, 10),
          emitente: '',
          valorTotal: 0,
          descricao: `Documento PDF importado: ${file.name}`,
        };
        onParsedData(parsed);
      }
    } catch (err) {
      setError((err as Error).message || 'Falha ao processar arquivo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
          isDragging
            ? 'border-emerald-500 bg-emerald-500/10'
            : 'border-stone-300 bg-stone-50/50 hover:border-emerald-500 hover:bg-stone-100/50 dark:border-stone-700 dark:bg-stone-900/30 dark:hover:border-emerald-500'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xml,.pdf"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload de nota fiscal"
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm dark:bg-emerald-950/60 dark:text-emerald-300">
          <Upload className="h-6 w-6" />
        </div>

        <h2 className="mt-4 text-sm font-bold text-stone-900 dark:text-white">
          Arraste o arquivo XML da NF-e ou PDF aqui
        </h2>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          Suporte a arquivos padrão SEFAZ Brasil até 10 MB. Preenchimento instantâneo.
        </p>

        {fileName && !error && !isProcessing && (
          <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="truncate max-w-xs">{fileName}</span>
          </div>
        )}

        {isProcessing && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            <FileText className="h-3.5 w-3.5 animate-pulse text-emerald-500" />
            <span>Processando dados fiscais...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

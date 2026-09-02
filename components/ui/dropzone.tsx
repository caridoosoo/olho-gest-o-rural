import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, X, Loader2, AlertCircle } from 'lucide-react';

export interface DropzoneProps {
  accept?: string;
  maxSize?: number; // In MB
  onFileAccepted: (file: File) => void;
  onFileRejected?: (errorMsg: string) => void;
  isLoading?: boolean;
  label?: string;
  hint?: string;
  className?: string;
  selectedFile?: File | null;
  onClearFile?: () => void;
}

export const Dropzone: React.FC<DropzoneProps> = ({
  accept = '.xml,.pdf',
  maxSize = 10, // 10MB default
  onFileAccepted,
  onFileRejected,
  isLoading = false,
  label = 'Arraste seu arquivo aqui ou clique para selecionar',
  hint = 'Suporta arquivos XML de NF-e e PDF (máximo 10MB)',
  className = '',
  selectedFile = null,
  onClearFile,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndProcessFile = (file: File) => {
    setLocalError(null);

    // Validate size
    if (file.size > maxSize * 1024 * 1024) {
      const err = `Arquivo muito grande (${(file.size / (1024 * 1024)).toFixed(1)}MB). O limite é ${maxSize}MB.`;
      setLocalError(err);
      onFileRejected?.(err);
      return;
    }

    // Validate extension if accept is specified
    if (accept) {
      const acceptedExts = accept
        .split(',')
        .map((ext) => ext.trim().toLowerCase());
      const fileNameLower = file.name.toLowerCase();
      const hasValidExt = acceptedExts.some((ext) =>
        ext.startsWith('.') ? fileNameLower.endsWith(ext) : file.type.includes(ext)
      );

      if (!hasValidExt) {
        const err = `Formato de arquivo não suportado. Aceito: ${accept}`;
        setLocalError(err);
        onFileRejected?.(err);
        return;
      }
    }

    onFileAccepted(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (isLoading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  return (
    <div className={`w-full space-y-2 ${className}`}>
      <div
        role="region"
        aria-label="Área de envio de arquivos"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isLoading && fileInputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer text-center ${
          isLoading
            ? 'opacity-70 pointer-events-none border-border bg-card'
            : isDragOver
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-border hover:border-primary bg-card hover:bg-muted/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          disabled={isLoading}
          onChange={handleFileInputChange}
          className="hidden"
          aria-hidden="true"
        />

        {isLoading ? (
          <div className="flex flex-col items-center space-y-3">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-sm font-semibold text-foreground">
              Processando arquivo...
            </p>
          </div>
        ) : selectedFile ? (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20 text-primary max-w-full">
            <FileText className="w-6 h-6 text-primary shrink-0" />
            <div className="min-w-0 text-left">
              <p className="text-sm font-semibold truncate">{selectedFile.name}</p>
              <p className="text-xs text-primary/80">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
            {onClearFile && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLocalError(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                  onClearFile();
                }}
                className="min-h-9 min-w-9 p-1 rounded-md hover:bg-primary/10 transition-colors ml-2"
                aria-label="Remover arquivo selecionado"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {label}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {hint}
            </p>
          </>
        )}
      </div>

      {localError && (
        <div
          role="alert"
          className="flex items-center gap-2 text-xs text-destructive font-medium mt-1.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
};

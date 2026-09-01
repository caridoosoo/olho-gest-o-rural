'use client';

import React, { useState } from 'react';
import { InvoiceDropzone } from './invoice-dropzone';
import { InvoiceForm } from './invoice-form';
import type { FinanceCategory } from '@/types/finance.types';
import type { ParsedNFeData } from '@/lib/utils/validators';

interface InvoicePageClientProps {
  farmId: string;
  categories: FinanceCategory[];
}

export function InvoicePageClient({ farmId, categories }: InvoicePageClientProps) {
  const [parsedData, setParsedData] = useState<ParsedNFeData | null>(null);

  return (
    <div className="space-y-8">
      {/* Upload Zone */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-4">
          1. Importação automática de nota fiscal
        </h2>
        <InvoiceDropzone onParsedData={(data) => setParsedData(data)} />
      </div>

      {/* Form */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-4">
          2. Detalhamento e conferência contábil
        </h2>
        <InvoiceForm
          farmId={farmId}
          categories={categories}
          initialParsedData={parsedData}
        />
      </div>
    </div>
  );
}

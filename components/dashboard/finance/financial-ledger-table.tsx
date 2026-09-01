'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import { baixarCSV } from '@/lib/utils/export';
import { deleteFinancialEntryAction } from '@/app/actions/finance.actions';
import type { FinancialEntry } from '@/types/finance.types';
import { Search, Download, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface FinancialLedgerTableProps {
  farmId: string;
  initialEntries: FinancialEntry[];
}

export function FinancialLedgerTable({ farmId, initialEntries }: FinancialLedgerTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'revenue'>('all');

  const filteredEntries = initialEntries.filter((entry) => {
    if (typeFilter !== 'all' && entry.entry_type !== typeFilter) {
      return false;
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        entry.document_number.toLowerCase().includes(term) ||
        (entry.party_name && entry.party_name.toLowerCase().includes(term)) ||
        (entry.category_name && entry.category_name.toLowerCase().includes(term)) ||
        (entry.category_item_name && entry.category_item_name.toLowerCase().includes(term)) ||
        (entry.description && entry.description.toLowerCase().includes(term))
      );
    }
    return true;
  });

  const handleDelete = (entryId: string) => {
    if (!confirm('Deseja realmente excluir este lançamento financeiro?')) return;

    startTransition(async () => {
      await deleteFinancialEntryAction(farmId, entryId);
      router.refresh();
    });
  };

  const handleExportCSV = () => {
    const headers = [
      'Data de Emissão',
      'Tipo',
      'Número do Documento',
      'Fornecedor / Cliente',
      'Categoria Contábil',
      'Subitem / Insumo',
      'Quantidade',
      'Unidade',
      'Valor Total (R$)',
      'Descrição',
      'Observações',
    ];

    const rows = filteredEntries.map((e) => [
      e.issue_date || '',
      e.entry_type === 'expense' ? 'Despesa' : 'Receita',
      e.document_number,
      e.party_name || '',
      e.category_name || '',
      e.category_item_name || '',
      e.quantity != null ? String(e.quantity) : '1',
      e.unit || 'unid',
      e.total_amount,
      e.description || '',
      e.notes || '',
    ]);

    baixarCSV(`livro-financeiro-${new Date().toISOString().substring(0, 10)}`, [headers, ...rows]);
  };

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
      {/* Controls Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
        <div className="flex flex-1 items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar por NF, fornecedor ou item..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-stone-50/50 py-2 pl-9 pr-4 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          {/* Type Filter */}
          <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
            <button
              onClick={() => setTypeFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                typeFilter === 'all'
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
                  : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setTypeFilter('expense')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                typeFilter === 'expense'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Despesas
            </button>
            <button
              onClick={() => setTypeFilter('revenue')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                typeFilter === 'revenue'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Receitas
            </button>
          </div>
        </div>

        {/* CSV Export Button */}
        <button
          onClick={handleExportCSV}
          disabled={filteredEntries.length === 0}
          className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 shadow-xs transition hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Exportar CSV</span>
        </button>
      </div>

      {/* Table */}
      {filteredEntries.length === 0 ? (
        <div className="py-12 text-center text-xs text-stone-400">
          Nenhum lançamento financeiro encontrado com os filtros selecionados.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200/80 text-stone-400 dark:border-stone-800">
                <th className="pb-3 font-semibold">Data</th>
                <th className="pb-3 font-semibold">Tipo</th>
                <th className="pb-3 font-semibold">NF / Doc</th>
                <th className="pb-3 font-semibold">Fornecedor / Cliente</th>
                <th className="pb-3 font-semibold">Categoria</th>
                <th className="pb-3 font-semibold">Subitem</th>
                <th className="pb-3 text-right font-semibold">Valor</th>
                <th className="pb-3 text-right font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {filteredEntries.map((e) => (
                <tr key={e.id} className="transition hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                  <td className="py-3 font-medium text-stone-600 dark:text-stone-300">
                    {formatarData(e.issue_date)}
                  </td>
                  <td className="py-3">
                    {e.entry_type === 'revenue' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <ArrowDownLeft className="h-3 w-3" /> Receita
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-950/50 dark:text-red-300">
                        <ArrowUpRight className="h-3 w-3" /> Despesa
                      </span>
                    )}
                  </td>
                  <td className="py-3 font-bold text-stone-900 dark:text-white">
                    {e.document_number}
                  </td>
                  <td className="py-3 text-stone-700 dark:text-stone-300">
                    {e.party_name || '-'}
                  </td>
                  <td className="py-3 text-stone-700 dark:text-stone-300">
                    {e.category_name || '-'}
                  </td>
                  <td className="py-3 text-stone-500 dark:text-stone-400">
                    {e.category_item_name || e.description || '-'}
                  </td>
                  <td className="py-3 text-right font-bold text-stone-900 dark:text-white">
                    <span className={e.entry_type === 'revenue' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      {formatarMoeda(e.total_amount)}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleDelete(e.id)}
                      disabled={isPending}
                      title="Excluir lançamento"
                      className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveCustomItemAction, deleteCustomItemAction } from '@/app/actions/finance.actions';
import type { FinanceCategory, FinanceCategoryItem } from '@/types/finance.types';
import { Plus, Trash2, Layers, Search, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface CustomItemsManagerProps {
  farmId: string;
  categories: FinanceCategory[];
}

export function CustomItemsManager({ farmId, categories }: CustomItemsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [defaultUnit, setDefaultUnit] = useState('unid');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Extract all custom items across categories
  const allCustomItems: (FinanceCategoryItem & { categoryName: string; categoryCode: string })[] = [];
  for (const cat of categories) {
    if (cat.items) {
      for (const item of cat.items) {
        if (item.is_custom) {
          allCustomItems.push({
            ...item,
            categoryName: cat.name,
            categoryCode: cat.code,
          });
        }
      }
    }
  }

  const filteredItems = allCustomItems.filter((item) => {
    if (selectedCategoryFilter !== 'all' && item.category_id !== selectedCategoryFilter) {
      return false;
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        item.name.toLowerCase().includes(term) ||
        item.categoryName.toLowerCase().includes(term) ||
        (item.notes && item.notes.toLowerCase().includes(term))
      );
    }
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!categoryId) {
      setErrorMessage('Selecione uma categoria contábil.');
      return;
    }
    if (!name.trim()) {
      setErrorMessage('Informe o nome do item/insumo.');
      return;
    }

    startTransition(async () => {
      const res = await saveCustomItemAction({
        farmId,
        categoryId,
        name: name.trim(),
        defaultUnit: defaultUnit.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        setSuccessMessage('Item personalizado cadastrado com sucesso!');
        setName('');
        setDefaultUnit('unid');
        setNotes('');
        setIsModalOpen(false);
        router.refresh();
      } else {
        setErrorMessage(res.error || 'Falha ao salvar item personalizado.');
      }
    });
  };

  const handleDelete = (itemId: string) => {
    if (!confirm('Deseja realmente excluir este item personalizado?')) return;

    startTransition(async () => {
      await deleteCustomItemAction(farmId, itemId);
      router.refresh();
    });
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
              placeholder="Buscar item personalizado..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-4 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
          >
            <option value="all">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            setErrorMessage(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>Novo item personalizado</span>
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400">
            {allCustomItems.length === 0
              ? 'Nenhum item personalizado cadastrado nesta fazenda. Crie novos insumos específicos para sua operação.'
              : 'Nenhum item encontrado com os filtros selecionados.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200/80 text-stone-400 dark:border-stone-800">
                  <th className="pb-3 font-semibold">Nome do item</th>
                  <th className="pb-3 font-semibold">Categoria vinculada</th>
                  <th className="pb-3 font-semibold">Unidade padrão</th>
                  <th className="pb-3 font-semibold">Observações</th>
                  <th className="pb-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="transition hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                    <td className="py-3 font-bold text-stone-900 dark:text-white">
                      {item.name}
                    </td>
                    <td className="py-3 text-stone-700 dark:text-stone-300">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-800 dark:bg-stone-800 dark:text-stone-200">
                        {item.categoryCode} - {item.categoryName}
                      </span>
                    </td>
                    <td className="py-3 text-stone-600 dark:text-stone-400">
                      {item.default_unit || '-'}
                    </td>
                    <td className="py-3 text-stone-500 dark:text-stone-400">
                      {item.notes || '-'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={isPending}
                        title="Excluir item personalizado"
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

      {/* Modal Creator */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Layers className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  Novo item personalizado
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:text-stone-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Categoria contábil *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                >
                  <option value="">Selecione a categoria...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Nome do item / insumo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Sal mineral específico 60kg"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Unidade de medida padrão
                </label>
                <input
                  type="text"
                  placeholder="Ex: sc, kg, L, unid, dose"
                  value={defaultUnit}
                  onChange={(e) => setDefaultUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Observações / especificação técnica
                </label>
                <textarea
                  rows={2}
                  placeholder="Especificações do produto, dosagem recomendada, etc."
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
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isPending ? 'Salvando...' : 'Cadastrar item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

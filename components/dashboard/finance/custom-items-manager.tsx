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
              className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-4 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
            />
          </div>

          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground outline-none"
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
          className="min-h-10 flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          <span>Novo item personalizado</span>
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            {allCustomItems.length === 0
              ? 'Nenhum item personalizado cadastrado nesta fazenda. Crie novos insumos específicos para sua operação.'
              : 'Nenhum item encontrado com os filtros selecionados.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-3 font-semibold">Nome do item</th>
                  <th className="pb-3 font-semibold">Categoria vinculada</th>
                  <th className="pb-3 font-semibold">Unidade padrão</th>
                  <th className="pb-3 font-semibold">Observações</th>
                  <th className="pb-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="transition hover:bg-muted/40">
                    <td className="py-3 font-semibold text-foreground">
                      {item.name}
                    </td>
                    <td className="py-3 text-muted-foreground">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                        {item.categoryCode} - {item.categoryName}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {item.default_unit || '-'}
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {item.notes || '-'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={isPending}
                        title="Excluir item personalizado"
                        className="min-h-9 min-w-9 rounded-lg p-1.5 text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--olho-pine-950)]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Layers className="h-4 w-4" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  Novo item personalizado
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="min-h-9 min-w-9 rounded-lg p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Categoria contábil *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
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
                <label className="block text-xs font-semibold text-foreground">
                  Nome do item / insumo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Sal mineral específico 60kg"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Unidade de medida padrão
                </label>
                <input
                  type="text"
                  placeholder="Ex: sc, kg, L, unid, dose"
                  value={defaultUnit}
                  onChange={(e) => setDefaultUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Observações / especificação técnica
                </label>
                <textarea
                  rows={2}
                  placeholder="Especificações do produto, dosagem recomendada, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
                />
              </div>

              {errorMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-10 rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="min-h-10 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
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

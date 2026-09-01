'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatarKg, formatarData } from '@/lib/utils/formatters';
import { baixarCSV } from '@/lib/utils/export';
import { deleteAnimalAction } from '@/app/actions/herd.actions';
import type { Animal, AnimalCategory, AnimalStatus } from '@/types/herd.types';
import { AnimalDialog } from './animal-dialog';
import { Plus, Search, Download, Edit2, Trash2, Beef } from 'lucide-react';

interface AnimalTableProps {
  farmId: string;
  initialAnimals: Animal[];
}

export function AnimalTable({ farmId, initialAnimals }: AnimalTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<AnimalCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AnimalStatus | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAnimals = initialAnimals.filter((a) => {
    if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        a.tag_number.toLowerCase().includes(term) ||
        (a.breed && a.breed.toLowerCase().includes(term)) ||
        (a.notes && a.notes.toLowerCase().includes(term))
      );
    }
    return true;
  });

  const handleDelete = (animalId: string) => {
    if (!confirm('Deseja realmente remover este registro bovino?')) return;

    startTransition(async () => {
      await deleteAnimalAction(farmId, animalId);
      router.refresh();
    });
  };

  const handleExportCSV = () => {
    const headers = [
      'Brinco / Identificação',
      'Categoria',
      'Raça',
      'Peso (kg)',
      'Data de Nascimento',
      'Status',
      'Observações',
    ];

    const rows = filteredAnimals.map((a) => [
      a.tag_number,
      a.category,
      a.breed || '',
      a.weight_kg != null ? String(a.weight_kg) : '',
      a.birth_date || '',
      a.status,
      a.notes || '',
    ]);

    baixarCSV(`rebanho-${new Date().toISOString().substring(0, 10)}`, [headers, ...rows]);
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar por brinco, raça..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-4 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as AnimalCategory | 'all')}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
          >
            <option value="all">Todas as categorias</option>
            <option value="Vaca">Vacas</option>
            <option value="Touro">Touros</option>
            <option value="Bezerra">Bezerras</option>
            <option value="Bezerro">Bezerros</option>
            <option value="Novilha">Novilhas</option>
            <option value="Garrote">Garrotes</option>
            <option value="Boi">Bois</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AnimalStatus | 'all')}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
          >
            <option value="all">Todos os status</option>
            <option value="Ativo">Ativos</option>
            <option value="Vendido">Vendidos</option>
            <option value="Morto">Mortos</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            disabled={filteredAnimals.length === 0}
            className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-700 shadow-xs transition hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={() => {
              setEditingAnimal(null);
              setIsDialogOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Novo animal</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        {filteredAnimals.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400">
            Nenhum animal registrado no rebanho com os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200/80 text-stone-400 dark:border-stone-800">
                  <th className="pb-3 font-semibold">Brinco / Tag</th>
                  <th className="pb-3 font-semibold">Categoria</th>
                  <th className="pb-3 font-semibold">Raça</th>
                  <th className="pb-3 font-semibold">Peso (kg)</th>
                  <th className="pb-3 font-semibold">Nascimento</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Observações</th>
                  <th className="pb-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredAnimals.map((a) => (
                  <tr key={a.id} className="transition hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                    <td className="py-3 font-bold text-stone-900 dark:text-white">
                      {a.tag_number}
                    </td>
                    <td className="py-3 text-stone-700 dark:text-stone-300">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-800 dark:bg-stone-800 dark:text-stone-200">
                        {a.category}
                      </span>
                    </td>
                    <td className="py-3 text-stone-600 dark:text-stone-400">
                      {a.breed || '-'}
                    </td>
                    <td className="py-3 font-semibold text-stone-900 dark:text-white">
                      {a.weight_kg != null ? formatarKg(a.weight_kg) : '-'}
                    </td>
                    <td className="py-3 text-stone-600 dark:text-stone-400">
                      {formatarData(a.birth_date)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          a.status === 'Ativo'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : a.status === 'Vendido'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 text-stone-500 dark:text-stone-400 max-w-xs truncate">
                      {a.notes || '-'}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditingAnimal(a);
                            setIsDialogOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white"
                          title="Editar animal"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(a.id)}
                          disabled={isPending}
                          className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                          title="Excluir animal"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      <AnimalDialog
        farmId={farmId}
        isOpen={isDialogOpen}
        animalToEdit={editingAnimal}
        onClose={() => {
          setIsDialogOpen(false);
          setEditingAnimal(null);
        }}
      />
    </div>
  );
}

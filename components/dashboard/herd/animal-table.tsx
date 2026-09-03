'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatarKg, formatarData } from '@/lib/utils/formatters';
import { baixarCSV } from '@/lib/utils/export';
import { deleteAnimalAction } from '@/app/actions/herd.actions';
import type { Animal, AnimalCategory, AnimalStatus } from '@/types/herd.types';
import { AnimalDialog } from './animal-dialog';
import { Plus, Search, Download, Edit2, Trash2, Beef } from 'lucide-react';
import { QuietEmptyState } from '@/components/dashboard/olho';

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
        (a.breed && a.breed.toLowerCase().includes(term))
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
    ];

    const rows = filteredAnimals.map((a) => [
      a.tag_number,
      a.category,
      a.breed || '',
      a.weight_kg != null ? String(a.weight_kg) : '',
      a.birth_date || '',
      a.status,
    ]);

    baixarCSV(`rebanho-${new Date().toISOString().substring(0, 10)}`, [headers, ...rows]);
  };

  if (initialAnimals.length === 0) {
    return (
      <div className="space-y-6">
        <QuietEmptyState
          title="Nenhum animal cadastrado"
          description="Registre o primeiro animal para acompanhar lote, categoria, peso e taxa de lotação."
          action={{
            label: 'Adicionar animal',
            onClick: () => {
              setEditingAnimal(null);
              setIsDialogOpen(true);
            },
          }}
        />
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

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por brinco, raça..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-4 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as AnimalCategory | 'all')}
            className="rounded-xl border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground outline-none"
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
            className="rounded-xl border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground outline-none"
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
            className="min-h-10 flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-muted-foreground shadow-sm transition hover:bg-muted disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={() => {
              setEditingAnimal(null);
              setIsDialogOpen(true);
            }}
            className="min-h-10 flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            <span>Novo animal</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        {filteredAnimals.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Nenhum animal registrado no rebanho com os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-3 font-semibold">Brinco / Tag</th>
                  <th className="pb-3 font-semibold">Categoria</th>
                  <th className="pb-3 font-semibold">Raça</th>
                  <th className="pb-3 font-semibold">Peso (kg)</th>
                  <th className="pb-3 font-semibold">Nascimento</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAnimals.map((a) => (
                  <tr key={a.id} className="transition hover:bg-muted/40">
                    <td className="py-3 font-semibold text-foreground">
                      {a.tag_number}
                    </td>
                    <td className="py-3 text-muted-foreground">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                        {a.category}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {a.breed || '-'}
                    </td>
                    <td className="py-3 font-semibold text-foreground">
                      {a.weight_kg != null ? formatarKg(a.weight_kg) : '-'}
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {formatarData(a.birth_date)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          a.status === 'Ativo'
                            ? 'bg-primary/10 text-primary'
                            : a.status === 'Vendido'
                              ? 'bg-[var(--olho-sky-600)]/15 text-[var(--olho-sky-600)]'
                              : 'bg-clay-100 border border-[var(--olho-clay-600)]/20 text-clay-900'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditingAnimal(a);
                            setIsDialogOpen(true);
                          }}
                          className="min-h-9 min-w-9 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          title="Editar animal"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(a.id)}
                          disabled={isPending}
                          className="min-h-9 min-w-9 rounded-lg p-1.5 text-muted-foreground transition hover:bg-[var(--olho-clay-600)]/10 hover:text-[var(--olho-clay-600)]"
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

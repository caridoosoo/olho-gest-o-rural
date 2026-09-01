'use client';

import React, { useState } from 'react';
import { formatarMoeda } from '@/lib/utils/formatters';
import type { FinanceCategory, FinancialEntry } from '@/types/finance.types';
import { ChevronDown, ChevronRight, FolderTree, Search, Layers, Plus } from 'lucide-react';
import Link from 'next/link';

interface CategoryAccordionProps {
  categories: FinanceCategory[];
  entries: FinancialEntry[];
}

export function CategoryAccordion({ categories, entries }: CategoryAccordionProps) {
  const [openCategoryIds, setOpenCategoryIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');

  // Precompute spending totals per category and subitem
  const categoryTotals = new Map<string, { total: number; count: number }>();
  const subitemTotals = new Map<string, { total: number; count: number }>();

  for (const e of entries) {
    if (e.entry_type === 'expense' && e.category_id) {
      const current = categoryTotals.get(e.category_id) || { total: 0, count: 0 };
      current.total += e.total_amount;
      current.count += 1;
      categoryTotals.set(e.category_id, current);

      if (e.category_item_name) {
        const subKey = `${e.category_id}:${e.category_item_name.toLowerCase()}`;
        const subCurr = subitemTotals.get(subKey) || { total: 0, count: 0 };
        subCurr.total += e.total_amount;
        subCurr.count += 1;
        subitemTotals.set(subKey, subCurr);
      }
    }
  }

  const toggleCategory = (id: string) => {
    setOpenCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAll = () => {
    setOpenCategoryIds(new Set(categories.map((c) => c.id)));
  };

  const collapseAll = () => {
    setOpenCategoryIds(new Set());
  };

  const filteredCategories = categories.filter((cat) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const matchesName = cat.name.toLowerCase().includes(term) || cat.code.includes(term);
    const matchesItems = cat.items?.some((i) => i.name.toLowerCase().includes(term));
    return matchesName || matchesItems;
  });

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            placeholder="Filtrar entre as 27 categorias rurais..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-4 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={expandAll}
            className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
          >
            Expandir todas
          </button>
          <button
            onClick={collapseAll}
            className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
          >
            Recolher todas
          </button>
          <Link
            href="/dashboard/itens-manuais"
            className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Gerenciar itens personalizados</span>
          </Link>
        </div>
      </div>

      {/* Accordion Tree */}
      <div className="space-y-2.5">
        {filteredCategories.map((cat) => {
          const isOpen = openCategoryIds.has(cat.id);
          const catStat = categoryTotals.get(cat.id) || { total: 0, count: 0 };
          const items = cat.items || [];

          return (
            <div
              key={cat.id}
              className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-xs dark:border-stone-800 dark:bg-stone-900/50"
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => toggleCategory(cat.id)}
                className="flex w-full items-center justify-between p-4 text-left transition hover:bg-stone-50/70 dark:hover:bg-stone-800/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold dark:bg-emerald-950/60 dark:text-emerald-300">
                    {cat.code}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-stone-900 dark:text-white sm:text-sm">
                      {cat.name}
                    </h3>
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">
                      {items.length} {items.length === 1 ? 'item cadastrado' : 'itens cadastrados'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs font-bold text-stone-900 dark:text-white sm:text-sm">
                      {formatarMoeda(catStat.total)}
                    </div>
                    <span className="text-[10px] text-stone-500">
                      {catStat.count} {catStat.count === 1 ? 'lançamento' : 'lançamentos'}
                    </span>
                  </div>

                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-stone-400" />
                  )}
                </div>
              </button>

              {/* Accordion Subitems Content */}
              {isOpen && (
                <div className="border-t border-stone-100 bg-stone-50/50 p-4 dark:border-stone-800/60 dark:bg-stone-900/20">
                  {items.length === 0 ? (
                    <div className="py-2 text-xs text-stone-400">
                      Nenhum subitem específico vinculado a esta categoria.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((item) => {
                        const subKey = `${cat.id}:${item.name.toLowerCase()}`;
                        const subStat = subitemTotals.get(subKey) || { total: 0, count: 0 };

                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between rounded-xl border border-stone-200/60 bg-white p-3 shadow-xs dark:border-stone-800 dark:bg-stone-800/40"
                          >
                            <div className="min-w-0 flex-1 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-stone-900 dark:text-white truncate">
                                  {item.name}
                                </span>
                                {item.is_custom && (
                                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.2 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    Custom
                                  </span>
                                )}
                              </div>
                              {item.default_unit && (
                                <span className="text-[10px] text-stone-400">
                                  Unidade: {item.default_unit}
                                </span>
                              )}
                            </div>

                            <div className="text-right whitespace-nowrap">
                              <div className="text-xs font-bold text-stone-700 dark:text-stone-300">
                                {formatarMoeda(subStat.total)}
                              </div>
                              <span className="text-[10px] text-stone-400">
                                {subStat.count} {subStat.count === 1 ? 'doc' : 'docs'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

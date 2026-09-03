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
  const customItemsCount = categories.reduce((total, category) => total + (category.items?.filter((item) => item.is_custom).length ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Plano ativo</span><p className="mt-1 text-xl font-semibold text-foreground">{categories.length}</p><span className="text-[10px] text-muted-foreground">categorias disponíveis</span></div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Vocabulário da fazenda</span><p className="mt-1 text-xl font-semibold text-primary">{customItemsCount}</p><span className="text-[10px] text-muted-foreground">itens personalizados</span></div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Visualização</span><p className="mt-1 text-xl font-semibold text-foreground">{filteredCategories.length}</p><span className="text-[10px] text-muted-foreground">categorias após o filtro</span></div>
      </div>
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Filtrar entre as 27 categorias rurais..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-4 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={expandAll}
            className="min-h-9 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted"
          >
            Expandir todas
          </button>
          <button
            onClick={collapseAll}
            className="min-h-9 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted"
          >
            Recolher todas
          </button>
          <Link
            href="/dashboard/itens-manuais"
            className="min-h-9 flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Itens personalizados</span>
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
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => toggleCategory(cat.id)}
                className="flex w-full items-center justify-between p-4 text-left transition hover:bg-muted/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold">
                    {cat.code}
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-foreground sm:text-sm">
                      {cat.name}
                    </h3>
                    <span className="text-[11px] text-muted-foreground">
                      {items.length} {items.length === 1 ? 'item cadastrado' : 'itens cadastrados'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-foreground sm:text-sm">
                      {formatarMoeda(catStat.total)}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {catStat.count} {catStat.count === 1 ? 'lançamento' : 'lançamentos'}
                    </span>
                  </div>

                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </button>

              {/* Accordion Subitems Content */}
              {isOpen && (
                <div className="border-t border-border bg-muted/30 p-4">
                  {items.length === 0 ? (
                    <div className="py-2 text-xs text-muted-foreground">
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
                            className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-sm"
                          >
                            <div className="min-w-0 flex-1 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-foreground truncate">
                                  {item.name}
                                </span>
                                {item.is_custom && (
                                  <span className="rounded-md bg-primary/10 px-1.5 py-0.2 text-[9px] font-bold text-primary">
                                    Custom
                                  </span>
                                )}
                              </div>
                              {item.default_unit && (
                                <span className="text-[10px] text-muted-foreground">
                                  Unidade: {item.default_unit}
                                </span>
                              )}
                            </div>

                            <div className="text-right whitespace-nowrap">
                              <div className="text-xs font-semibold text-foreground">
                                {formatarMoeda(subStat.total)}
                              </div>
                              <span className="text-[10px] text-muted-foreground">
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

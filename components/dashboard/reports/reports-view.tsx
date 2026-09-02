'use client';

import React, { useState } from 'react';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import { baixarCSV } from '@/lib/utils/export';
import type { FinancialEntry, FinanceCategory } from '@/types/finance.types';
import { FileSpreadsheet, Download, Filter, Search, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

interface ReportsViewProps {
  initialEntries: FinancialEntry[];
  categories: FinanceCategory[];
  farmName: string;
}

export function ReportsView({ initialEntries, categories, farmName }: ReportsViewProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'revenue'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Filter entries
  const filtered = initialEntries.filter((entry) => {
    if (startDate && entry.issue_date && entry.issue_date < startDate) return false;
    if (endDate && entry.issue_date && entry.issue_date > endDate) return false;
    if (typeFilter !== 'all' && entry.entry_type !== typeFilter) return false;
    if (categoryFilter !== 'all' && entry.category_id !== categoryFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        entry.document_number.toLowerCase().includes(term) ||
        (entry.party_name && entry.party_name.toLowerCase().includes(term)) ||
        (entry.category_name && entry.category_name.toLowerCase().includes(term)) ||
        (entry.category_item_name && entry.category_item_name.toLowerCase().includes(term))
      );
    }
    return true;
  });

  // Calculate totals
  let totalRevenue = 0;
  let totalExpense = 0;
  const categoryMap = new Map<string, { name: string; code: string; total: number; count: number }>();

  for (const e of filtered) {
    if (e.entry_type === 'revenue') {
      totalRevenue += e.total_amount;
    } else {
      totalExpense += e.total_amount;
      const catId = e.category_id || 'outros';
      const catName = e.category_name || 'Despesas Gerais';
      const catObj = categories.find((c) => c.id === catId);
      const curr = categoryMap.get(catId) || {
        name: catName,
        code: catObj?.code || '-',
        total: 0,
        count: 0,
      };
      curr.total += e.total_amount;
      curr.count += 1;
      categoryMap.set(catId, curr);
    }
  }

  const netResult = totalRevenue - totalExpense;
  const categoryBreakdown = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);

  const handleExportCSV = () => {
    const headers = [
      'Data de Emissão',
      'Tipo de Lançamento',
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

    const rows = filtered.map((e) => [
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

    baixarCSV(`relatorio-fiscal-${farmName.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().substring(0, 10)}`, [
      headers,
      ...rows,
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-center gap-2 border-b border-border pb-3 text-xs font-bold text-foreground">
          <Filter className="h-4 w-4 text-primary" />
          <span>Filtros do relatório</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground">Data inicial</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:bg-card"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground">Data final</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:bg-card"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground">Tipo</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'expense' | 'revenue')}
              className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:bg-card"
            >
              <option value="all">Todos os tipos</option>
              <option value="expense">Apenas despesas</option>
              <option value="revenue">Apenas receitas</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground">Categoria contábil</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:bg-card"
            >
              <option value="all">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search Term */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground">Busca textual</label>
            <div className="relative mt-1">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="NF, fornecedor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-border bg-muted/40 py-1.5 pl-8 pr-3 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:bg-card"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Total receitas no período
          </span>
          <div className="mt-1 text-xl font-extrabold text-primary">
            {formatarMoeda(totalRevenue)}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Total despesas no período
          </span>
          <div className="mt-1 text-xl font-extrabold text-destructive">
            {formatarMoeda(totalExpense)}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Resultado operacional líquido
          </span>
          <div
            className={`mt-1 text-xl font-extrabold ${
              netResult >= 0 ? 'text-foreground' : 'text-destructive'
            }`}
          >
            {formatarMoeda(netResult)}
          </div>
        </div>
      </div>

      {/* Category Breakdown Table */}
      {categoryBreakdown.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-bold text-foreground">
            Consolidado por centro de custo (Despesas)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-2.5 font-semibold">Conta rural</th>
                  <th className="pb-2.5 font-semibold">Lançamentos</th>
                  <th className="pb-2.5 text-right font-semibold">Total (R$)</th>
                  <th className="pb-2.5 text-right font-semibold">% despesas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {categoryBreakdown.map((c) => {
                  const perc = totalExpense > 0 ? (c.total / totalExpense) * 100 : 0;
                  return (
                    <tr key={c.name} className="hover:bg-muted/50">
                      <td className="py-2.5 font-bold text-foreground">
                        {c.code} - {c.name}
                      </td>
                      <td className="py-2.5 text-muted-foreground">
                        {c.count} {c.count === 1 ? 'lançamento' : 'lançamentos'}
                      </td>
                      <td className="py-2.5 text-right font-bold text-foreground">
                        {formatarMoeda(c.total)}
                      </td>
                      <td className="py-2.5 text-right text-muted-foreground">
                        {perc.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed Ledger & CSV Export */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Extrato detalhado de lançamentos
            </h3>
            <span className="text-xs text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? 'registro encontrado' : 'registros encontrados'}
            </span>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={filtered.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV fiscal</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Nenhum lançamento corresponde aos filtros selecionados.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-3 font-semibold">Data</th>
                  <th className="pb-3 font-semibold">Tipo</th>
                  <th className="pb-3 font-semibold">Documento</th>
                  <th className="pb-3 font-semibold">Fornecedor/cliente</th>
                  <th className="pb-3 font-semibold">Categoria</th>
                  <th className="pb-3 font-semibold">Subitem</th>
                  <th className="pb-3 text-right font-semibold">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((e) => (
                  <tr key={e.id} className="hover:bg-muted/50">
                    <td className="py-2.5 font-medium text-muted-foreground">
                      {formatarData(e.issue_date)}
                    </td>
                    <td className="py-2.5">
                      {e.entry_type === 'revenue' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                          <ArrowDownLeft className="h-3 w-3" /> Receita
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">
                          <ArrowUpRight className="h-3 w-3" /> Despesa
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 font-bold text-foreground">
                      {e.document_number}
                    </td>
                    <td className="py-2.5 text-foreground">
                      {e.party_name || '-'}
                    </td>
                    <td className="py-2.5 text-foreground">
                      {e.category_name || '-'}
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {e.category_item_name || e.description || '-'}
                    </td>
                    <td className="py-2.5 text-right font-bold text-foreground">
                      <span className={e.entry_type === 'revenue' ? 'text-primary' : 'text-destructive'}>
                        {formatarMoeda(e.total_amount)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

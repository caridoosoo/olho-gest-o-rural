'use client';

import React, { useState } from 'react';
import type { FinancialEntry } from '@/types/finance.types';
import type { Animal } from '@/types/herd.types';
import type { DocumentRecord } from '@/types/documents.types';
import type { TimelineEvent, TimelineEventType } from '@/types/timeline.types';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import {
  History,
  Receipt,
  Beef,
  FileCheck,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';

interface TimelineFeedProps {
  financialEntries: FinancialEntry[];
  animals: Animal[];
  documents: DocumentRecord[];
}

export function TimelineFeed({
  financialEntries,
  animals,
  documents,
}: TimelineFeedProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'finance' | 'herd' | 'documents'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // 1. Synthesize timeline events from real data
  const events: TimelineEvent[] = [];

  // Financial Entries
  for (const f of financialEntries) {
    const isRevenue = f.entry_type === 'revenue';
    events.push({
      id: `fin-${f.id}`,
      farm_id: f.farm_id,
      event_type: 'financial_entry',
      title: isRevenue
        ? `Receita: ${f.party_name || f.document_number}`
        : `Despesa: ${f.party_name || f.document_number}`,
      description: `${f.category_name || 'Geral'} • ${f.category_item_name || f.description || 'Lançamento fiscal'} • ${formatarMoeda(f.total_amount)}`,
      timestamp: f.issue_date || f.created_at,
      entity_type: 'financial_entry',
      entity_id: f.id,
      amount: f.total_amount,
      badge_color: isRevenue ? 'emerald' : 'red',
      icon_name: 'Receipt',
    });
  }

  // Animal Records
  for (const a of animals) {
    events.push({
      id: `herd-${a.id}`,
      farm_id: a.farm_id,
      event_type: 'animal_registered',
      title: `Animal Registrado: Brinco ${a.tag_number}`,
      description: `Categoria ${a.category} • Raça ${a.breed || 'Nelore'} • Status: ${a.status}${a.weight_kg ? ` • ${a.weight_kg}kg` : ''}`,
      timestamp: a.birth_date || a.created_at,
      entity_type: 'animal',
      entity_id: a.id,
      badge_color: 'blue',
      icon_name: 'Beef',
    });
  }

  // Compliance Documents
  for (const d of documents) {
    events.push({
      id: `doc-${d.id}`,
      farm_id: d.farm_id,
      event_type: 'document_created',
      title: `Documento de Compliance: ${d.document_type}`,
      description: `${d.document_number ? `Nº ${d.document_number} • ` : ''}${d.expires_on ? `Vencimento em ${formatarData(d.expires_on)}` : 'Sem data de expiração'}${d.notes ? ` • ${d.notes}` : ''}`,
      timestamp: d.issued_on || d.created_at,
      entity_type: 'document',
      entity_id: d.id,
      badge_color: 'amber',
      icon_name: 'FileCheck',
    });
  }

  // Sort descending by timestamp
  events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Filter events
  const filteredEvents = events.filter((ev) => {
    if (activeFilter === 'finance' && ev.entity_type !== 'financial_entry') return false;
    if (activeFilter === 'herd' && ev.entity_type !== 'animal') return false;
    if (activeFilter === 'documents' && ev.entity_type !== 'document') return false;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        ev.title.toLowerCase().includes(term) ||
        ev.description.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const renderIcon = (entityType?: string, amount?: number) => {
    switch (entityType) {
      case 'financial_entry':
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Receipt className="h-4 w-4" />
          </div>
        );
      case 'animal':
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            <Beef className="h-4 w-4" />
          </div>
        );
      case 'document':
      default:
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <FileCheck className="h-4 w-4" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            placeholder="Buscar eventos na linha do tempo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-4 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
          <button
            onClick={() => setActiveFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'all'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            Todos ({events.length})
          </button>
          <button
            onClick={() => setActiveFilter('finance')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'finance'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            Financeiro ({financialEntries.length})
          </button>
          <button
            onClick={() => setActiveFilter('herd')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'herd'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            Rebanho ({animals.length})
          </button>
          <button
            onClick={() => setActiveFilter('documents')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'documents'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
                : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            Documentos ({documents.length})
          </button>
        </div>
      </div>

      {/* Feed List */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400">
            Nenhum evento registrado nesta linha do tempo com os filtros atuais.
          </div>
        ) : (
          <div className="relative border-l-2 border-stone-100 ml-4 space-y-6 dark:border-stone-800">
            {filteredEvents.map((ev) => (
              <div key={ev.id} className="relative pl-6">
                {/* Dot */}
                <div className="absolute -left-[17px] top-1.5 flex h-8 w-8 items-center justify-center rounded-full border-4 border-white bg-stone-100 dark:border-stone-900 dark:bg-stone-800">
                  {renderIcon(ev.entity_type, ev.amount)}
                </div>

                <div className="rounded-xl border border-stone-100 bg-stone-50/50 p-4 shadow-xs transition hover:border-emerald-500/40 hover:bg-white dark:border-stone-800 dark:bg-stone-800/30 dark:hover:border-emerald-500/40">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                    <h4 className="text-xs font-bold text-stone-900 dark:text-white sm:text-sm">
                      {ev.title}
                    </h4>
                    <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                      {formatarData(ev.timestamp)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
                    {ev.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

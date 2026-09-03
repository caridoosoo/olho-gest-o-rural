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
      badge_color: isRevenue ? 'pine' : 'clay',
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
      badge_color: 'sky',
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
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Receipt className="h-4 w-4" />
          </div>
        );
      case 'animal':
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Beef className="h-4 w-4" />
          </div>
        );
      case 'document':
      default:
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]">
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
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar eventos na linha do tempo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-4 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex rounded-xl bg-muted p-1">
          <button
            onClick={() => setActiveFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'all'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Todos ({events.length})
          </button>
          <button
            onClick={() => setActiveFilter('finance')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'finance'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Financeiro ({financialEntries.length})
          </button>
          <button
            onClick={() => setActiveFilter('herd')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'herd'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Rebanho ({animals.length})
          </button>
          <button
            onClick={() => setActiveFilter('documents')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeFilter === 'documents'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Documentos ({documents.length})
          </button>
        </div>
      </div>

      {/* Feed List */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Nenhum evento registrado nesta linha do tempo com os filtros atuais.
          </div>
        ) : (
          <div className="relative border-l-2 border-border ml-4 space-y-6">
            {filteredEvents.map((ev) => (
              <div key={ev.id} className="relative pl-6">
                {/* Dot */}
                <div className="absolute -left-[17px] top-1.5 flex h-8 w-8 items-center justify-center rounded-full border-4 border-background bg-muted">
                  {renderIcon(ev.entity_type, ev.amount)}
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 shadow-sm transition hover:border-primary/40 hover:bg-card">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                    <h4 className="text-xs font-semibold text-foreground sm:text-sm">
                      {ev.title}
                    </h4>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {formatarData(ev.timestamp)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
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

'use client';

import React, { useMemo, useState } from 'react';
import type { FinanceCategory } from '@/types/finance.types';
import { Check, ChevronDown, Search } from 'lucide-react';

interface CategoryPickerProps {
  categories: FinanceCategory[];
  value: string;
  onChange: (categoryId: string) => void;
  label?: string;
  required?: boolean;
}

export function CategoryPicker({ categories, value, onChange, label = 'Categoria contábil', required = false }: CategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const selected = categories.find((category) => category.id === value);
  const filtered = useMemo(() => {
    const query = term.trim().toLowerCase();
    return categories.filter((category) => !query || category.code.toLowerCase().includes(query) || category.name.toLowerCase().includes(query) || category.items?.some((item) => item.name.toLowerCase().includes(query)));
  }, [categories, term]);

  return <div className="relative"><label className="block text-xs font-semibold text-foreground">{label}{required && ' *'}</label><button type="button" onClick={() => setOpen((current) => !current)} className="mt-1 flex h-10 w-full items-center justify-between rounded-xl border border-input bg-background px-3 text-left text-xs font-medium text-foreground outline-none transition hover:border-primary focus:border-primary focus:ring-1 focus:ring-ring"><span className={selected ? 'truncate' : 'text-muted-foreground'}>{selected ? `${selected.code} — ${selected.name}` : 'Buscar e selecionar categoria...'}</span><ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition ${open ? 'rotate-180' : ''}`} /></button>{required && <input tabIndex={-1} required value={value} onChange={() => undefined} className="pointer-events-none absolute h-px w-px opacity-0" aria-label={label} />}{open && <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-card shadow-xl"><div className="border-b border-border p-2"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" /><input autoFocus value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Digite código, categoria ou item..." className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs outline-none focus:border-primary" /></div></div><div className="max-h-64 overflow-y-auto p-1.5">{filtered.length === 0 ? <p className="p-3 text-xs text-muted-foreground">Nenhuma categoria encontrada.</p> : filtered.map((category) => <button key={category.id} type="button" onClick={() => { onChange(category.id); setOpen(false); setTerm(''); }} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-muted"><span className="min-w-0"><span className="mr-2 inline-flex rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{category.code}</span><span className="text-xs font-medium text-foreground">{category.name}</span><span className="ml-2 text-[10px] text-muted-foreground">{category.items?.length ?? 0} itens</span></span>{selected?.id === category.id && <Check className="h-4 w-4 shrink-0 text-primary" />}</button>)}</div></div>}</div>;
}

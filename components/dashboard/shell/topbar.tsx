'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, Sun, Wifi, WifiOff, X, MapPin, Receipt, ChevronRight, Loader2 } from 'lucide-react';
import type { Farm, UserRole } from '@/types/tenant.types';

interface TopbarProps { currentFarm: Farm | null; currentRole: UserRole | null; onOpenMobileMenu?: () => void; }

const destinations = [
  { label: 'Visão geral', href: '/dashboard', terms: 'painel dashboard cockpit' },
  { label: 'Financeiro', href: '/dashboard/financeiro', terms: 'caixa receita despesa balanço' },
  { label: 'Lançar NF', href: '/dashboard/lancar-nf', terms: 'nota fiscal documento lançar' },
  { label: 'Documentos', href: '/dashboard/documentos', terms: 'arquivo vencimento' },
  { label: 'Clima', href: '/dashboard/clima', terms: 'tempo pulverização previsão' },
  { label: 'Rebanho', href: '/dashboard/rebanho', terms: 'lote animal peso' },
  { label: 'Copilot', href: '/dashboard/copilot', terms: 'decisão pergunta fontes' },
];

function roleLabel(role: UserRole | null) { return role === 'owner' ? 'Proprietário' : role === 'manager' ? 'Gerente' : role === 'viewer' ? 'Consultor' : 'Membro'; }

export function Topbar({ currentFarm, currentRole, onOpenMobileMenu }: TopbarProps) {
  const pathname = usePathname();
  const [fieldMode, setFieldMode] = useState(false);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const page = useMemo(() => destinations.find((item) => item.href === pathname)?.label ?? 'Gestão rural', [pathname]);
  const matches = destinations.filter((item) => `${item.label} ${item.terms}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); } };
    window.addEventListener('keydown', onKey);
    try { const stored = localStorage.getItem('olho_field_mode') === 'true'; setFieldMode(stored); document.documentElement.toggleAttribute('data-field-mode', stored); } catch { /* storage is optional */ }
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); window.removeEventListener('keydown', onKey); };
  }, []);

  const toggleFieldMode = () => {
    const next = !fieldMode; setFieldMode(next);
    document.documentElement.toggleAttribute('data-field-mode', next);
    try { localStorage.setItem('olho_field_mode', String(next)); } catch { /* storage is optional */ }
  };

  const connectionStatus = online ? (syncing ? 'Sincronizando' : 'Online') : 'Offline';
  const connectionColor = online ? (syncing ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-pine-700)]') : 'text-[var(--olho-clay-600)]';
  const connectionIcon = online ? (syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />) : <WifiOff className="h-3.5 w-3.5" />;
  const connectionTitle = online ? (syncing ? 'Sincronizando dados...' : 'Conexão disponível') : 'Sem conexão';

  return <>
    <header className="sticky top-0 z-30 flex min-h-[68px] w-full items-center justify-between gap-3 border-b border-[var(--olho-line)] bg-[var(--surface-topbar)] px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onOpenMobileMenu} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--olho-ink-600)] hover:bg-[var(--olho-mist)] lg:hidden" aria-label="Abrir navegação"><Menu className="h-5 w-5" /></button>
        <div className="min-w-0"><p className="olho-kicker hidden sm:block">{currentFarm?.name ?? 'Sem fazenda selecionada'}</p><h1 className="truncate text-base font-semibold text-[var(--olho-ink-900)]">{page}</h1></div>
        {currentFarm?.municipality && <span className="hidden items-center gap-1 border-l border-[var(--olho-line)] pl-3 text-xs text-[var(--olho-ink-600)] md:inline-flex"><MapPin className="h-3.5 w-3.5 text-[var(--olho-sky-600)]" />{currentFarm.municipality}/{currentFarm.state_code}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <span className={`hidden items-center gap-1.5 text-xs font-medium sm:inline-flex ${connectionColor}`} title={connectionTitle}>{connectionIcon}{connectionStatus}</span>
        <button type="button" onClick={() => setSearchOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-2.5 text-xs font-medium text-[var(--olho-ink-600)] hover:border-[var(--olho-sage-500)]" aria-label="Buscar em OLHO"><Search className="h-4 w-4" /><span className="hidden md:inline">Buscar</span><kbd className="hidden rounded border border-[var(--olho-line)] px-1 font-mono text-[10px] lg:inline">⌘K</kbd></button>
        <Link href="/dashboard/lancar-nf" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--olho-pine-700)] px-3 text-xs font-semibold text-white hover:bg-[var(--olho-pine-600)]"><Receipt className="h-3.5 w-3.5" /><span className="hidden sm:inline">Lançar NF</span></Link>
        <button type="button" onClick={toggleFieldMode} aria-pressed={fieldMode} className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold ${fieldMode ? 'border-[var(--olho-pine-700)] bg-[var(--olho-sage-200)] text-[var(--olho-pine-900)]' : 'border-[var(--olho-line)] bg-[var(--olho-paper-50)] text-[var(--olho-ink-600)]'}`}><Sun className="h-3.5 w-3.5" /><span className="hidden lg:inline">Campo</span></button>
      </div>
    </header>
    {searchOpen && <div className="fixed inset-0 z-[70] flex items-start justify-center bg-[rgb(12_28_20_/_0.45)] p-4 pt-[12vh]" role="presentation" onMouseDown={() => setSearchOpen(false)}><section className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] shadow-[var(--shadow-lg)]" role="dialog" aria-modal="true" aria-label="Busca global" onMouseDown={(event) => event.stopPropagation()}><div className="flex items-center gap-3 border-b border-[var(--olho-line)] px-4"><Search className="h-5 w-5 text-[var(--olho-ink-600)]" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busque uma área da operação" className="h-14 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--olho-ink-600)]" /><button type="button" className="rounded-md p-2 text-[var(--olho-ink-600)] hover:bg-[var(--olho-mist)]" onClick={() => setSearchOpen(false)} aria-label="Fechar busca"><X className="h-4 w-4" /></button></div><div className="p-2">{matches.length ? matches.map((item) => <Link onClick={() => setSearchOpen(false)} href={item.href} key={item.href} className="flex min-h-12 items-center justify-between rounded-lg px-3 text-sm text-[var(--olho-ink-900)] hover:bg-[var(--olho-mist)]">{item.label}<ChevronRight className="h-4 w-4 text-[var(--olho-ink-600)]" /></Link>) : <p className="px-3 py-6 text-center text-sm text-[var(--olho-ink-600)]">Nenhuma área encontrada. Tente “financeiro”, “clima” ou “documentos”.</p>}</div><p className="border-t border-[var(--olho-line)] px-4 py-3 text-[11px] text-[var(--olho-ink-600)]">Acesso atual: {roleLabel(currentRole)}</p></section></div>}
  </>;
}

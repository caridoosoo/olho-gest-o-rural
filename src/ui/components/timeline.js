/**
 * OLHO Operational Timeline Engine
 * Version: 2.0.0
 * Architecture: Unified Cross-Domain Event Aggregator & Activity Feed
 */

import { getState } from '../../core/state.js';
import { formatarMoeda, formatarData } from '../../utils/formatters.js';
import { normalizarTexto } from '../../utils/parsers.js';

/**
 * Aggregates all operational events across finance, herd, and compliance into a chronological stream.
 * @param {Object} [providedState=null]
 * @returns {Array<Object>}
 */
export function generateTimelineEvents(providedState = null) {
  const state = providedState || getState();
  const events = [];

  // 1. Finance Invoices & Entries
  const entries = state.finance?.entries || [];
  entries.forEach(e => {
    events.push({
      id: `fin-${e.id || e.numero}`,
      type: 'financeiro',
      domain: 'Financeiro',
      icon: e.tipo === 'receita' ? '💰' : '🧾',
      title: `${e.tipo === 'receita' ? 'Receita' : 'Despesa'}: NF ${e.numero || 'S/N'}`,
      description: `${e.fornecedor || 'Fornecedor/Cliente'} · Categoria: ${e.categoriaNome || 'Geral'}`,
      date: e.data || new Date().toISOString().split('T')[0],
      badge: formatarMoeda(e.valor || 0),
      badgeClass: e.tipo === 'receita' ? 'badge-azul' : 'badge-verde',
      rawDate: new Date(e.data || Date.now())
    });
  });

  // 2. Herd Livestock Events
  const herd = state.herd?.animals || [];
  herd.forEach(a => {
    events.push({
      id: `herd-${a.id || a.brinco}`,
      type: 'rebanho',
      domain: 'Rebanho',
      icon: '🐄',
      title: `Registro de Animal: Brinco ${a.brinco}`,
      description: `Categoria: ${a.categoria || 'Bovino'} · Raça: ${a.raca || 'Nelore'} · Peso: ${a.peso || '--'} kg`,
      date: a.dataNascimento || a.created_at || new Date().toISOString().split('T')[0],
      badge: a.status || 'Ativo',
      badgeClass: a.status === 'Ativo' ? 'badge-verde' : 'badge-cinza',
      rawDate: new Date(a.dataNascimento || a.created_at || Date.now())
    });
  });

  // 3. Document Compliance Events
  const docs = state.documents?.records || [];
  docs.forEach(d => {
    events.push({
      id: `doc-${d.id || d.type}`,
      type: 'documentos',
      domain: 'Documentos',
      icon: '📄',
      title: `Documento: ${d.type || 'Licença Rural'}`,
      description: `Nº ${d.number || 'S/N'} · Validade: ${d.expirationDate || 'Indeterminada'}`,
      date: d.issueDate || d.created_at || new Date().toISOString().split('T')[0],
      badge: d.expirationDate ? `Vence: ${d.expirationDate}` : 'Vigente',
      badgeClass: 'badge-amarelo',
      rawDate: new Date(d.issueDate || d.created_at || Date.now())
    });
  });

  // Sort descending by date (newest first)
  return events.sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime());
}

/**
 * Filters timeline events by domain type and search term.
 * @param {Array<Object>} events
 * @param {string} filterType - 'todos' | 'financeiro' | 'rebanho' | 'documentos'
 * @param {string} searchKeyword
 * @returns {Array<Object>}
 */
export function filterTimelineEvents(events, filterType = 'todos', searchKeyword = '') {
  const normSearch = normalizarTexto(searchKeyword || '').trim();

  return events.filter(ev => {
    if (filterType !== 'todos' && ev.type !== filterType) {
      return false;
    }

    if (normSearch) {
      const matchTitle = normalizarTexto(ev.title).includes(normSearch);
      const matchDesc = normalizarTexto(ev.description).includes(normSearch);
      const matchDomain = normalizarTexto(ev.domain).includes(normSearch);
      if (!matchTitle && !matchDesc && !matchDomain) return false;
    }

    return true;
  });
}

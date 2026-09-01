/**
 * OLHO Global Search & Keyboard Navigation Component
 * Version: 2.0.0
 * Architecture: Cross-Entity Fast Index Search (Ctrl+K)
 */

import { getState } from '../../core/state.js';
import { navigate } from '../../core/router.js';
import { formatarMoeda } from '../../utils/formatters.js';
import { normalizarTexto } from '../../utils/parsers.js';
import { registerInput } from '../../core/events.js';

/**
 * Handles navigation when user selects a search result item.
 * @param {'nota'|'doc'|'animal'} tipo
 * @param {string|number} id
 */
export function abrirResultadoBusca(tipo, id) {
  if (typeof document === 'undefined') return;
  const input = document.getElementById('global-search');
  const results = document.getElementById('search-results');
  if (input) input.value = '';
  if (results) results.classList.remove('visivel');

  const { finance, documents, herd } = getState();

  if (tipo === 'nota') {
    const nota = finance.entries.find(n => n.id === id);
    navigate('relatorios');
    if (nota) {
      const relInput = document.getElementById('rel-busca');
      if (relInput) {
        relInput.value = nota.numero;
        relInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  } else if (tipo === 'doc') {
    const doc = documents.records[id];
    navigate('documentos');
    if (doc) {
      const docInput = document.getElementById('doc-busca');
      if (docInput) {
        docInput.value = doc.tipo.split('—')[0].trim();
        docInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  } else if (tipo === 'animal') {
    const animal = herd.animals[id];
    navigate('rebanho');
    if (animal) {
      const rebInput = document.getElementById('reb-busca');
      if (rebInput) {
        rebInput.value = animal.brinco;
        rebInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }
}

/**
 * Renders matching search results in the dropdown.
 */
export function renderSearchResults() {
  if (typeof document === 'undefined') return;
  const input = document.getElementById('global-search');
  const results = document.getElementById('search-results');
  if (!input || !results) return;

  const rawTerm = input.value.trim();
  const termo = normalizarTexto(rawTerm);

  if (termo.length < 2) {
    results.classList.remove('visivel');
    results.textContent = '';
    return;
  }

  const { finance, documents, herd } = getState();
  const itens = [];

  // Search Notes
  finance.entries
    .filter(n => {
      const texto = normalizarTexto(`${n.numero} ${n.fornecedor || ''} ${n.categoriaNome} ${n.descricao || ''}`);
      return texto.includes(termo);
    })
    .slice(0, 3)
    .forEach(n => {
      itens.push({
        tipo: 'nota',
        id: n.id,
        titulo: `NF ${n.numero}`,
        meta: `${n.categoriaNome} • ${formatarMoeda(n.valor)}`
      });
    });

  // Search Documents
  documents.records
    .filter(d => {
      const texto = normalizarTexto(`${d.tipo} ${d.numero || ''} ${d.obs || ''}`);
      return texto.includes(termo);
    })
    .slice(0, 3)
    .forEach(d => {
      itens.push({
        tipo: 'doc',
        id: documents.records.indexOf(d),
        titulo: d.tipo.split('—')[0].trim(),
        meta: d.vencimento ? `Vence ${new Date(d.vencimento + 'T00:00:00').toLocaleDateString('pt-BR')}` : 'Sem validade'
      });
    });

  // Search Cattle
  herd.animals
    .filter(a => {
      const texto = normalizarTexto(`${a.brinco} ${a.categoria} ${a.raca || ''}`);
      return texto.includes(termo);
    })
    .slice(0, 3)
    .forEach(a => {
      itens.push({
        tipo: 'animal',
        id: herd.animals.indexOf(a),
        titulo: `Brinco ${a.brinco}`,
        meta: `${a.categoria} • ${a.status}`
      });
    });

  results.textContent = '';

  if (!itens.length) {
    const emptyItem = document.createElement('div');
    emptyItem.className = 'search-item';
    const emptyTitle = document.createElement('div');
    emptyTitle.className = 'search-item-title';
    emptyTitle.textContent = 'Nenhum resultado';
    emptyItem.appendChild(emptyTitle);
    results.appendChild(emptyItem);
    results.classList.add('visivel');
    return;
  }

  itens.forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = 'search-item';
    itemEl.addEventListener('click', () => abrirResultadoBusca(item.tipo, item.id));

    const contentDiv = document.createElement('div');
    const titleDiv = document.createElement('div');
    titleDiv.className = 'search-item-title';
    titleDiv.textContent = item.titulo;
    const metaDiv = document.createElement('div');
    metaDiv.className = 'search-item-meta';
    metaDiv.textContent = item.meta;
    contentDiv.appendChild(titleDiv);
    contentDiv.appendChild(metaDiv);

    const enterDiv = document.createElement('div');
    enterDiv.className = 'search-item-meta';
    enterDiv.textContent = '↵';

    itemEl.appendChild(contentDiv);
    itemEl.appendChild(enterDiv);
    results.appendChild(itemEl);
  });

  results.classList.add('visivel');
}

/**
 * Creates a debounced function that delays invoking fn until after delayMs have elapsed.
 * @param {Function} fn
 * @param {number} [delayMs=200]
 * @returns {Function}
 */
export function debounce(fn, delayMs = 200) {
  let timer = null;
  return function(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, delayMs);
  };
}

/**
 * Initializes global search component and keyboard shortcuts (Ctrl+K, Ctrl+N).
 */
export function initGlobalSearch() {
  if (typeof document === 'undefined') return;

  const debouncedRender = debounce(() => renderSearchResults(), 200);
  registerInput('global-search', () => debouncedRender());

  // Dismiss on outside click
  document.addEventListener('click', (e) => {
    const input = document.getElementById('global-search');
    const results = document.getElementById('search-results');
    if (input && results && e.target !== input && !results.contains(e.target)) {
      results.classList.remove('visivel');
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const input = document.getElementById('global-search');
      if (input) {
        input.focus();
        input.select();
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      const app = document.getElementById('app');
      if (app && app.style.display !== 'none') {
        navigate('lancar-nf');
      }
    }
  });
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.abrirResultadoBusca = abrirResultadoBusca;
}

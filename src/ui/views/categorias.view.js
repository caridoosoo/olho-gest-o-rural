/**
 * OLHO Categorias View Controller
 * Version: 2.0.0
 * Architecture: 27 Rural Accounts Accordion Tree with Subitem Ledger Totals
 */

import { CATEGORIAS } from '../../core/constants.js';
import { getState } from '../../core/state.js';
import { formatarMoeda } from '../../utils/formatters.js';

export function renderCategorias() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('lista-categorias');
  if (!el) return;

  const { finance } = getState();
  el.textContent = '';

  CATEGORIAS.forEach(cat => {
    const nfsCat = finance.entries.filter(n => n.categoriaId === cat.id);
    const totalCat = nfsCat.reduce((s, n) => s + n.valor, 0);

    const itemDiv = document.createElement('div');
    itemDiv.className = 'categ-item';

    // Header
    const headerDiv = document.createElement('div');
    headerDiv.className = 'categ-header';
    headerDiv.setAttribute('data-accordion', `cat-${cat.id}`);

    const left = document.createElement('div');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '.75rem';

    const spanCod = document.createElement('span');
    spanCod.className = 'categ-codigo';
    spanCod.textContent = cat.codigo;

    const spanNome = document.createElement('span');
    spanNome.className = 'categ-nome';
    spanNome.textContent = cat.nome;

    left.appendChild(spanCod);
    left.appendChild(spanNome);

    const right = document.createElement('div');
    right.style.display = 'flex';
    right.style.alignItems = 'center';
    right.style.gap = '1rem';

    const spanTotal = document.createElement('span');
    spanTotal.className = 'categ-total';
    spanTotal.textContent = formatarMoeda(totalCat);

    const spanCount = document.createElement('span');
    spanCount.style.color = 'var(--cinza-light)';
    spanCount.style.fontSize = '.8rem';
    spanCount.textContent = `${nfsCat.length} NF(s) ▾`;

    right.appendChild(spanTotal);
    right.appendChild(spanCount);

    headerDiv.appendChild(left);
    headerDiv.appendChild(right);

    // Body
    const bodyDiv = document.createElement('div');
    bodyDiv.className = 'categ-corpo';
    bodyDiv.id = `cat-${cat.id}`;

    const customList = (finance.customItems[cat.id] || []).map(i => i.nome);
    const allItens = [...(cat.itens || []), ...customList];

    allItens.forEach(item => {
      const nfsItem = finance.entries.filter(n => n.categoriaId === cat.id && n.subitem === item);
      const tot = nfsItem.reduce((s, n) => s + n.valor, 0);

      const subRow = document.createElement('div');
      subRow.className = 'categ-subitem';

      const sItem = document.createElement('span');
      sItem.textContent = item;

      const sTot = document.createElement('span');
      sTot.style.color = tot > 0 ? 'var(--verde)' : 'var(--cinza-light)';
      sTot.style.fontWeight = tot > 0 ? '600' : '400';
      sTot.textContent = tot > 0 ? formatarMoeda(tot) : '—';

      subRow.appendChild(sItem);
      subRow.appendChild(sTot);
      bodyDiv.appendChild(subRow);
    });

    itemDiv.appendChild(headerDiv);
    itemDiv.appendChild(bodyDiv);
    el.appendChild(itemDiv);
  });
}

export function initCategoriasView() {
  // Ready
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.renderizarCategorias = renderCategorias;
  window.toggleCategoria = (id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('aberta');
  };
}

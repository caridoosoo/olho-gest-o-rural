/**
 * OLHO Itens Manuais / Custom Category Items View Controller
 * Version: 2.0.0
 * Architecture: Custom Category Items Manager with Remote Supabase Sync
 */

import { CATEGORIAS } from '../../core/constants.js';
import { getState } from '../../core/state.js';
import { saveCustomItem, deleteCustomItem } from '../../services/finance.service.js';
import { registerAction, registerChange } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

export function preencherSelectCategoriasItemManual() {
  if (typeof document === 'undefined') return;
  const sel = document.getElementById('item-categoria-sel');
  if (!sel) return;

  sel.replaceChildren(
    (() => {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '— Selecione —';
      return opt;
    })(),
    ...CATEGORIAS.map(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.codigo} ${c.nome}`;
      return opt;
    })
  );
}

export function atualizarItensExistentes() {
  if (typeof document === 'undefined') return;
  const catId = document.getElementById('item-categoria-sel')?.value;
  const listaEl = document.getElementById('lista-itens-categoria');
  const tituloEl = document.getElementById('itens-cat-titulo');
  const badgeEl = document.getElementById('badge-itens-custom');

  if (!listaEl || !tituloEl || !badgeEl) return;
  listaEl.textContent = '';

  if (!catId) {
    const emptyP = document.createElement('p');
    emptyP.style.padding = '1.5rem';
    emptyP.style.textAlign = 'center';
    emptyP.style.color = 'var(--cinza-light)';
    emptyP.style.fontSize = '.88rem';
    emptyP.textContent = 'Selecione uma categoria para ver seus itens';
    listaEl.appendChild(emptyP);

    tituloEl.textContent = 'Selecione uma categoria';
    badgeEl.style.display = 'none';
    return;
  }

  const cat = CATEGORIAS.find(c => c.id === catId);
  if (!cat) return;

  tituloEl.textContent = cat.nome;
  const { finance } = getState();
  const customItens = finance.customItems[catId] || [];

  badgeEl.textContent = `${customItens.length} custom`;
  badgeEl.style.display = customItens.length ? 'inline-block' : 'none';

  const base = (cat.itens || []).map(n => ({ nome: n, custom: false }));
  const custom = customItens.map(i => ({ ...i, custom: true }));
  const combined = [...base, ...custom];

  if (!combined.length) {
    const emptyP = document.createElement('p');
    emptyP.style.padding = '1.25rem';
    emptyP.style.textAlign = 'center';
    emptyP.style.color = 'var(--cinza-light)';
    emptyP.style.fontSize = '.85rem';
    emptyP.textContent = 'Sem itens';
    listaEl.appendChild(emptyP);
    return;
  }

  combined.forEach(item => {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.justifyContent = 'space-between';
    row.style.padding = '.6rem 1.25rem';
    row.style.borderBottom = '1px solid var(--creme-dark)';

    const left = document.createElement('div');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '.5rem';

    const spanNome = document.createElement('span');
    spanNome.style.fontSize = '.88rem';
    spanNome.style.color = 'var(--cinza)';
    spanNome.textContent = item.nome;
    left.appendChild(spanNome);

    if (item.custom) {
      const spanBadge = document.createElement('span');
      spanBadge.className = 'badge badge-verde';
      spanBadge.style.fontSize = '.68rem';
      spanBadge.textContent = 'custom';
      left.appendChild(spanBadge);
    }
    row.appendChild(left);

    if (item.custom) {
      const btnDel = document.createElement('button');
      btnDel.className = 'btn btn-perigo btn-sm';
      btnDel.textContent = 'Remover';
      btnDel.onclick = () => excluirItemManual(catId, item.id);
      row.appendChild(btnDel);
    }

    listaEl.appendChild(row);
  });
}

export function renderizarTodosItensCustom() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('todos-itens-custom');
  if (!el) return;

  el.textContent = '';
  const { finance } = getState();
  const todos = [];

  Object.entries(finance.customItems || {}).forEach(([catId, itens]) => {
    const cat = CATEGORIAS.find(c => c.id === catId);
    itens.forEach(item => {
      todos.push({ ...item, catNome: cat?.nome || catId, catId });
    });
  });

  if (!todos.length) {
    const p = document.createElement('p');
    p.style.padding = '1.5rem';
    p.style.textAlign = 'center';
    p.style.color = 'var(--cinza-light)';
    p.style.fontSize = '.88rem';
    p.textContent = 'Nenhum item personalizado cadastrado ainda';
    el.appendChild(p);
    return;
  }

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = '<tr><th>Categoria</th><th>Item</th><th>Unidade</th><th>Observação</th><th>Ação</th></tr>';
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  todos.forEach(i => {
    const tr = document.createElement('tr');

    const tdCat = document.createElement('td');
    const spanBadge = document.createElement('span');
    spanBadge.className = 'badge badge-verde';
    spanBadge.textContent = i.catNome;
    tdCat.appendChild(spanBadge);

    const tdNome = document.createElement('td');
    tdNome.textContent = i.nome;

    const tdUnidade = document.createElement('td');
    tdUnidade.textContent = i.unidade || '-';

    const tdObs = document.createElement('td');
    tdObs.textContent = i.obs || '-';

    const tdAcao = document.createElement('td');
    const btnDel = document.createElement('button');
    btnDel.className = 'btn btn-perigo btn-sm';
    btnDel.textContent = 'Remover';
    btnDel.onclick = () => excluirItemManual(i.catId, i.id);
    tdAcao.appendChild(btnDel);

    tr.appendChild(tdCat);
    tr.appendChild(tdNome);
    tr.appendChild(tdUnidade);
    tr.appendChild(tdObs);
    tr.appendChild(tdAcao);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  el.appendChild(table);
}

export async function salvarItemManual() {
  const { tenant, finance } = getState();
  if (!tenant.activeFarmId) {
    mostrarToast('Selecione uma fazenda autorizada.');
    return;
  }

  const catId = document.getElementById('item-categoria-sel')?.value;
  const nome = document.getElementById('item-novo-nome')?.value?.trim();
  const unidade = document.getElementById('item-novo-unidade')?.value || 'unid';
  const obs = document.getElementById('item-novo-obs')?.value?.trim() || '';

  if (!catId || !nome) {
    mostrarToast('Selecione a categoria e informe o nome do item.');
    return;
  }

  const existentes = finance.customItems[catId] || [];
  const jaExiste = existentes.find(i => i.nome.toLowerCase() === nome.toLowerCase());
  if (jaExiste) {
    mostrarToast('Esse item já existe nessa categoria.');
    return;
  }

  try {
    await saveCustomItem({
      farmId: tenant.activeFarmId,
      categoryUiId: catId,
      name: nome,
      defaultUnit: unidade,
      notes: obs
    });

    const nomeInput = document.getElementById('item-novo-nome');
    const obsInput = document.getElementById('item-novo-obs');
    if (nomeInput) nomeInput.value = '';
    if (obsInput) obsInput.value = '';

    atualizarItensExistentes();
    renderizarTodosItensCustom();
    mostrarToast('Item adicionado com sucesso e persistido no Supabase!');
  } catch (err) {
    console.error('[Itens Manuais] Save failed:', err);
    mostrarToast(`Não foi possível salvar: ${err.message || 'Erro no banco'}`);
  }
}

export async function excluirItemManual(catId, itemId) {
  const { tenant } = getState();
  if (!tenant.activeFarmId) return;

  if (typeof confirm === 'function' && !confirm('Excluir este item personalizado?')) {
    return;
  }

  try {
    await deleteCustomItem(tenant.activeFarmId, catId, itemId);
    atualizarItensExistentes();
    renderizarTodosItensCustom();
    mostrarToast('Item removido com sucesso!');
  } catch (err) {
    console.error('[Itens Manuais] Delete failed:', err);
    mostrarToast(`Erro ao remover item: ${err.message}`);
  }
}

export function initItensManuaisView() {
  preencherSelectCategoriasItemManual();

  registerAction('salvar-item-manual', () => salvarItemManual());
  registerAction('abrir-modal-item-manual', () => {
    const el = document.getElementById('item-novo-nome');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  });

  registerChange('item-categoria-sel', () => atualizarItensExistentes());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.salvarItemManual = salvarItemManual;
  window.excluirItemCustom = (catId, idx) => {
    const { finance } = getState();
    const item = (finance.customItems[catId] || [])[idx];
    if (item?.id) excluirItemManual(catId, item.id);
  };
  window.atualizarItensExistentes = atualizarItensExistentes;
  window.renderizarTodosItensCustom = renderizarTodosItensCustom;
  window.preencherSelectCategoriasItemManual = preencherSelectCategoriasItemManual;
}

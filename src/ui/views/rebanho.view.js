/**
 * OLHO Rebanho View Controller
 * Version: 2.0.0
 * Architecture: Livestock Herd Telemetry, Animal Registry & Tag Records
 */

import { getState } from '../../core/state.js';
import { saveAnimal, deleteAnimal, calculateHerdMetrics } from '../../services/herd.service.js';
import { baixarCSV } from '../../utils/export.js';
import { formatarData } from '../../utils/formatters.js';
import { abrirModal, fecharModal } from '../components/modal.js';
import { registerAction, registerChange, registerInput } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

let activeRebanhoTab = 'lista';

export function getRebanhoFiltrado() {
  const { herd } = getState();
  const termo = (document.getElementById('reb-busca')?.value || '').toLowerCase().trim();
  const status = document.getElementById('reb-status')?.value || 'todos';

  return (herd.animals || []).filter(a => {
    const texto = `${a.brinco} ${a.categoria} ${a.raca || ''}`.toLowerCase();
    const okStatus = status === 'todos' || a.status === status;
    return (!termo || texto.includes(termo)) && okStatus;
  });
}

export function renderizarRebanho() {
  if (typeof document === 'undefined') return;
  const { herd } = getState();

  const metrics = calculateHerdMetrics(herd.animals || []);
  const bovinosEl = document.getElementById('reb-bovinos');
  const matrizesEl = document.getElementById('reb-matrizes');
  const tourosEl = document.getElementById('reb-touros');
  const bezerrosEl = document.getElementById('reb-bezerros');

  if (bovinosEl) bovinosEl.textContent = String(metrics.totalActive);
  if (matrizesEl) matrizesEl.textContent = String(metrics.matrizes);
  if (tourosEl) tourosEl.textContent = String(metrics.bulls);
  if (bezerrosEl) bezerrosEl.textContent = String(metrics.calves);

  const animais = getRebanhoFiltrado();
  const contador = document.getElementById('reb-contador');
  if (contador) contador.textContent = `${animais.length} animal(is)`;

  const tbody = document.getElementById('tabela-rebanho');
  if (!tbody) return;
  tbody.textContent = '';

  if (!animais.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.style.textAlign = 'center';
    td.style.color = 'var(--cinza-light)';
    td.style.padding = '2rem';
    td.textContent = 'Nenhum animal encontrado.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  animais.forEach(a => {
    const tr = document.createElement('tr');

    const tdBrinco = document.createElement('td');
    const strongBrinco = document.createElement('strong');
    strongBrinco.textContent = a.brinco;
    tdBrinco.appendChild(strongBrinco);

    const tdCat = document.createElement('td');
    tdCat.textContent = a.categoria;

    const tdRaca = document.createElement('td');
    tdRaca.textContent = a.raca || '-';

    const tdPeso = document.createElement('td');
    tdPeso.textContent = a.peso ? `${a.peso} kg` : '-';

    const tdNasc = document.createElement('td');
    tdNasc.textContent = formatarData(a.nascimento);

    const tdStatus = document.createElement('td');
    const spanStatus = document.createElement('span');
    spanStatus.className = `badge ${a.status === 'Ativo' ? 'badge-verde' : a.status === 'Vendido' ? 'badge-azul' : 'badge-terra'}`;
    spanStatus.textContent = a.status;
    tdStatus.appendChild(spanStatus);

    const tdAcao = document.createElement('td');
    const btnDel = document.createElement('button');
    btnDel.className = 'btn btn-perigo btn-sm';
    btnDel.textContent = 'Remover';
    btnDel.onclick = () => excluirAnimal(a.id);
    tdAcao.appendChild(btnDel);

    tr.appendChild(tdBrinco);
    tr.appendChild(tdCat);
    tr.appendChild(tdRaca);
    tr.appendChild(tdPeso);
    tr.appendChild(tdNasc);
    tr.appendChild(tdStatus);
    tr.appendChild(tdAcao);
    tbody.appendChild(tr);
  });
}

export function abrirModalAnimal() {
  ['ani-brinco', 'ani-raca', 'ani-peso', 'ani-nasc'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  abrirModal('modal-animal');
}

export async function salvarAnimal() {
  const { tenant } = getState();
  if (!tenant.activeFarmId) {
    mostrarToast('Selecione uma fazenda autorizada.');
    return;
  }

  const brinco = document.getElementById('ani-brinco')?.value?.trim();
  if (!brinco) {
    mostrarToast('Informe o número do brinco.');
    return;
  }

  const payload = {
    farmId: tenant.activeFarmId,
    tagNumber: brinco,
    category: document.getElementById('ani-cat')?.value || 'Vaca',
    breed: document.getElementById('ani-raca')?.value?.trim() || null,
    weightKg: document.getElementById('ani-peso')?.value ? Number(document.getElementById('ani-peso').value) : null,
    birthDate: document.getElementById('ani-nasc')?.value || null,
    status: document.getElementById('ani-status')?.value || 'Ativo'
  };

  try {
    await saveAnimal(payload);
    fecharModal('modal-animal');
    renderizarRebanho();
    mostrarToast('Animal cadastrado no Supabase!');
  } catch (err) {
    console.error('[Rebanho View] Save failed:', err);
    mostrarToast(`Não foi possível cadastrar: ${err.message}`);
  }
}

export async function excluirAnimal(id) {
  const { tenant } = getState();
  if (!tenant.activeFarmId || !id) return;

  if (typeof confirm === 'function' && !confirm('Excluir este animal?')) {
    return;
  }

  try {
    await deleteAnimal(tenant.activeFarmId, id);
    renderizarRebanho();
    mostrarToast('Animal excluído com sucesso!');
  } catch (err) {
    console.error('[Rebanho View] Delete failed:', err);
    mostrarToast(`Exclusão não permitida: ${err.message}`);
  }
}

export function exportarRebanhoCSV() {
  const animais = getRebanhoFiltrado();
  if (!animais.length) {
    mostrarToast('Nenhum animal para exportar.');
    return;
  }

  const linhas = [
    ['Brinco', 'Categoria', 'Raça', 'Peso (kg)', 'Nascimento', 'Status'],
    ...animais.map(a => [a.brinco, a.categoria, a.raca || '', a.peso || '', a.nascimento || '', a.status])
  ];

  baixarCSV('rebanho-olho.csv', linhas);
  mostrarToast('CSV do rebanho exportado!');
}

export function tabRebanho(tabName) {
  activeRebanhoTab = tabName;
  if (typeof document === 'undefined') return;

  document.querySelectorAll('#tela-rebanho .tab').forEach(e => {
    e.classList.toggle('ativo', e.dataset.tabRebanho === tabName || e.textContent.toLowerCase().includes(tabName.substring(0, 4)));
  });

  renderizarRebanho();
}

export function initRebanhoView() {
  registerAction('abrir-modal-animal', () => abrirModalAnimal());
  registerAction('salvar-animal', () => salvarAnimal());
  registerAction('fechar-modal-animal', () => fecharModal('modal-animal'));
  registerAction('exportar-rebanho-csv', () => exportarRebanhoCSV());
  registerAction('tab-rebanho', (e, target) => {
    tabRebanho(target.dataset.tabRebanho || 'lista');
  });

  registerChange('reb-status', () => renderizarRebanho());
  registerInput('reb-busca', () => renderizarRebanho());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.renderizarRebanho = renderizarRebanho;
  window.abrirModalAnimal = abrirModalAnimal;
  window.salvarAnimal = salvarAnimal;
  window.excluirAnimal = (i) => {
    const { herd } = getState();
    const animal = herd.animals[i];
    if (animal) excluirAnimal(animal.id);
  };
  window.exportarRebanhoCSV = exportarRebanhoCSV;
  window.tabRebanho = tabRebanho;
}

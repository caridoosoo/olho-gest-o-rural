/**
 * OLHO Dashboard View Controller
 * Version: 2.1.0
 * Architecture: Executive Control Center with Morning Brief, Attention Center & Next Best Action
 */

import { getState } from '../../core/state.js';
import { formatarMoeda, formatarData, formatarDataExtenso } from '../../utils/formatters.js';
import { renderMorningBrief } from '../components/morning-brief.js';
import { renderAttentionCenter } from '../components/attention-center.js';
import { renderNextBestAction } from '../components/next-best-action.js';

export function renderDashboard() {
  if (typeof document === 'undefined') return;
  const { finance, herd, documents, tenant } = getState();

  const entries = finance.entries || [];
  const despesas = entries.filter(n => n.tipo !== 'receita');
  const receitas = entries.filter(n => n.tipo === 'receita');
  const totalDesp = despesas.reduce((s, n) => s + (n.valor || 0), 0);
  const totalRec = receitas.reduce((s, n) => s + (n.valor || 0), 0);
  const saldoLiquido = totalRec - totalDesp;

  // 1. Render Morning Brief Executive Summary
  renderMorningBrief('dashboard-morning-brief');

  // 2. Render Attention Center Operational Risk Alerts
  renderAttentionCenter('dashboard-attention-center');

  // 3. Render Next Best Action Recommendation
  renderNextBestAction('dashboard-next-best-action');

  // 4. Update Date Header
  const dateEl = document.getElementById('dash-data');
  if (dateEl) {
    dateEl.textContent = formatarDataExtenso(new Date());
  }

  // 5. Update Executive KPI Stat Cards (5 metrics)
  const totalDespesasEl = document.getElementById('total-despesas');
  const totalReceitasEl = document.getElementById('total-receitas');
  const saldoLiquidoEl = document.getElementById('saldo-liquido');
  const totalNfsEl = document.getElementById('total-nfs');
  const totalRebanhoEl = document.getElementById('total-rebanho');
  const totalDocsEl = document.getElementById('total-docs');

  if (totalDespesasEl) totalDespesasEl.textContent = formatarMoeda(totalDesp);
  if (totalReceitasEl) totalReceitasEl.textContent = formatarMoeda(totalRec);
  if (saldoLiquidoEl) {
    saldoLiquidoEl.textContent = formatarMoeda(saldoLiquido);
    saldoLiquidoEl.className = `card-valor ${saldoLiquido >= 0 ? 'val-sucesso' : 'val-perigo'}`;
  }
  if (totalNfsEl) totalNfsEl.textContent = String(entries.length);
  if (totalRebanhoEl) totalRebanhoEl.textContent = String(herd.metrics?.totalActive || herd.animals?.length || 0);
  if (totalDocsEl) totalDocsEl.textContent = String(documents.records?.length || 0);

  // 6. Empty State Check
  const isEmpty = !entries.length && !herd.animals?.length && !documents.records?.length;
  const emptyEl = document.getElementById('dashboard-empty');
  if (emptyEl) {
    emptyEl.style.display = isEmpty ? 'block' : 'none';
  }

  // 7. Render Recent Invoices Table
  const tbody = document.getElementById('tabela-ultimos');
  if (tbody) {
    tbody.textContent = '';
    if (!entries.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.style.textAlign = 'center';
      td.style.color = 'var(--cinza-light)';
      td.style.padding = '1.5rem';
      td.textContent = 'Nenhum lançamento ainda';
      tr.appendChild(td);
      tbody.appendChild(tr);
    } else {
      entries.slice(0, 6).forEach(n => {
        const tr = document.createElement('tr');

        const tdData = document.createElement('td');
        tdData.textContent = formatarData(n.data);

        const tdNum = document.createElement('td');
        const strongNum = document.createElement('strong');
        strongNum.textContent = `NF ${n.numero || 'S/N'}`;
        tdNum.appendChild(strongNum);

        const tdBadge = document.createElement('td');
        const spanBadge = document.createElement('span');
        spanBadge.className = `badge ${n.tipo === 'receita' ? 'badge-azul' : 'badge-verde'}`;
        spanBadge.textContent = n.categoriaNome || 'Geral';
        tdBadge.appendChild(spanBadge);

        const tdVal = document.createElement('td');
        tdVal.style.fontWeight = '600';
        tdVal.style.color = n.tipo === 'receita' ? 'var(--info)' : 'var(--verde)';
        tdVal.textContent = (n.tipo === 'receita' ? '+' : '') + formatarMoeda(n.valor || 0);

        tr.appendChild(tdData);
        tr.appendChild(tdNum);
        tr.appendChild(tdBadge);
        tr.appendChild(tdVal);
        tbody.appendChild(tr);
      });
    }
  }

  // 8. Render Category Distribution Progress Bars
  const gcEl = document.getElementById('grafico-categorias');
  if (gcEl) {
    gcEl.textContent = '';
    const porCat = {};
    despesas.forEach(n => {
      const cat = n.categoriaNome || 'Outras';
      porCat[cat] = (porCat[cat] || 0) + (n.valor || 0);
    });

    const catEntries = Object.entries(porCat);
    if (!catEntries.length) {
      const p = document.createElement('p');
      p.style.textAlign = 'center';
      p.style.color = 'var(--cinza-light)';
      p.style.padding = '1rem';
      p.style.fontSize = '.85rem';
      p.textContent = 'Nenhum dado ainda';
      gcEl.appendChild(p);
    } else {
      const maximo = Math.max(...Object.values(porCat)) || 1;
      const cores = ['#1a4731', '#40916c', '#2d6a4f', '#6b4226', '#d4a017', '#c8935a'];

      catEntries.slice(0, 8).forEach(([nome, val], i) => {
        const wrap = document.createElement('div');
        wrap.style.marginBottom = '.75rem';

        const header = document.createElement('div');
        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.fontSize = '.8rem';
        header.style.marginBottom = '.25rem';

        const spanNome = document.createElement('span');
        spanNome.style.color = 'var(--cinza)';
        spanNome.textContent = nome;

        const spanVal = document.createElement('span');
        spanVal.style.fontWeight = '600';
        spanVal.style.color = 'var(--verde)';
        spanVal.textContent = formatarMoeda(val);

        header.appendChild(spanNome);
        header.appendChild(spanVal);

        const barContainer = document.createElement('div');
        barContainer.style.background = 'var(--creme-dark)';
        barContainer.style.borderRadius = '4px';
        barContainer.style.height = '8px';
        barContainer.style.overflow = 'hidden';

        const bar = document.createElement('div');
        bar.style.background = cores[i % cores.length];
        bar.style.width = `${((val / maximo) * 100).toFixed(1)}%`;
        bar.style.height = '100%';
        bar.style.borderRadius = '4px';
        bar.style.transition = 'width .6s ease';

        barContainer.appendChild(bar);
        wrap.appendChild(header);
        wrap.appendChild(barContainer);
        gcEl.appendChild(wrap);
      });
    }
  }
}

export function initDashboardView() {
  // Any initial setup for dashboard
}

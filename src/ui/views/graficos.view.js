/**
 * OLHO Gráficos View Controller
 * Version: 2.0.0
 * Architecture: Chart.js Visualizations (Bar, Donut, Line) & Top Category Rankings
 */

import { getState } from '../../core/state.js';
import { formatarMoeda } from '../../utils/formatters.js';
import { registerChange } from '../../core/events.js';

let chartMensal = null;
let chartDonut = null;
let chartAcumulado = null;

export function destroyCharts() {
  if (chartMensal) {
    chartMensal.destroy();
    chartMensal = null;
  }
  if (chartDonut) {
    chartDonut.destroy();
    chartDonut = null;
  }
  if (chartAcumulado) {
    chartAcumulado.destroy();
    chartAcumulado = null;
  }
}

export function renderizarGraficos() {
  if (typeof document === 'undefined' || typeof Chart === 'undefined') return;

  const { finance, system } = getState();
  const isDark = system.theme === 'dark' || document.body.dataset.theme === 'dark';

  Chart.defaults.font.family = "'DM Sans', sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = isDark ? '#9aa49b' : '#4a4a45';

  const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const mesMap = {
    'Janeiro': 0, 'Fevereiro': 1, 'Março': 2, 'Abril': 3, 'Maio': 4, 'Junho': 5,
    'Julho': 6, 'Agosto': 7, 'Setembro': 8, 'Outubro': 9, 'Novembro': 10, 'Dezembro': 11
  };

  const despesasMes = new Array(12).fill(0);
  const receitasMes = new Array(12).fill(0);

  finance.entries.forEach(n => {
    const idx = mesMap[n.mes] ?? -1;
    if (idx < 0) return;
    if (n.tipo === 'receita') {
      receitasMes[idx] += n.valor;
    } else {
      despesasMes[idx] += n.valor;
    }
  });

  const totalDesp = despesasMes.reduce((a, b) => a + b, 0);
  const totalRec = receitasMes.reduce((a, b) => a + b, 0);
  const resultado = totalRec - totalDesp;
  const margem = totalRec > 0 ? ((resultado / totalRec) * 100).toFixed(1) : '0';

  // 1. KPI Cards
  const gcDesp = document.getElementById('gc-despesas');
  const gcRec = document.getElementById('gc-receitas');
  const gcRes = document.getElementById('gc-resultado');
  const gcMarg = document.getElementById('gc-margem');

  if (gcDesp) gcDesp.textContent = formatarMoeda(totalDesp);
  if (gcRec) gcRec.textContent = formatarMoeda(totalRec);
  if (gcRes) {
    gcRes.textContent = formatarMoeda(resultado);
    gcRes.style.color = resultado >= 0 ? 'var(--verde)' : 'var(--perigo)';
  }
  if (gcMarg) {
    gcMarg.textContent = `${margem}%`;
    gcMarg.style.color = Number(margem) >= 0 ? 'var(--verde)' : 'var(--perigo)';
  }

  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const ticks = {
    callback: v => (v === 0 ? 'R$0' : `R$${(v / 1000).toFixed(0)}k`),
    color: isDark ? '#9aa49b' : '#4a4a45'
  };
  const commonScale = { grid: { color: gridColor }, ticks };

  // 2. Bar Chart: Monthly Expenses vs Revenues
  const ctxM = document.getElementById('chart-mensal')?.getContext('2d');
  if (ctxM) {
    if (chartMensal) chartMensal.destroy();
    chartMensal = new Chart(ctxM, {
      type: 'bar',
      data: {
        labels: meses,
        datasets: [
          { label: 'Despesas', data: despesasMes, backgroundColor: 'rgba(26,71,49,0.75)', borderRadius: 5, borderSkipped: false },
          { label: 'Receitas', data: receitasMes, backgroundColor: 'rgba(212,160,23,0.75)', borderRadius: 5, borderSkipped: false }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { boxWidth: 12, padding: 16 } } },
        scales: { x: commonScale, y: commonScale }
      }
    });
  }

  // 3. Donut Chart: Category Breakdown
  const porCat = {};
  finance.entries.filter(n => n.tipo !== 'receita').forEach(n => {
    porCat[n.categoriaNome] = (porCat[n.categoriaNome] || 0) + n.valor;
  });

  const catLabels = Object.keys(porCat).slice(0, 8);
  const catValues = catLabels.map(k => porCat[k]);
  const ctxD = document.getElementById('chart-donut')?.getContext('2d');
  if (ctxD) {
    if (chartDonut) chartDonut.destroy();
    chartDonut = new Chart(ctxD, {
      type: 'doughnut',
      data: {
        labels: catLabels.length ? catLabels : ['Sem dados'],
        datasets: [{
          data: catValues.length ? catValues : [1],
          backgroundColor: ['#1a4731', '#40916c', '#2d6a4f', '#6b4226', '#d4a017', '#c8935a', '#4a4a45', '#8a8a82'],
          borderWidth: 2,
          borderColor: isDark ? '#0f1411' : '#fafaf7'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: { legend: { position: 'right', labels: { boxWidth: 12, padding: 12, font: { size: 11 } } } }
      }
    });
  }

  // 4. Line Chart: Accumulated Result
  const acumulado = [];
  let acc = 0;
  meses.forEach((_, i) => {
    acc += receitasMes[i] - despesasMes[i];
    acumulado.push(acc);
  });

  const ctxA = document.getElementById('chart-acumulado')?.getContext('2d');
  if (ctxA) {
    if (chartAcumulado) chartAcumulado.destroy();
    const posColor = 'rgba(26,71,49,0.15)';
    const negColor = 'rgba(192,57,43,0.15)';
    chartAcumulado = new Chart(ctxA, {
      type: 'line',
      data: {
        labels: meses,
        datasets: [{
          label: 'Resultado Acumulado',
          data: acumulado,
          borderColor: acc >= 0 ? '#1a4731' : '#c0392b',
          backgroundColor: acc >= 0 ? posColor : negColor,
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 3,
          pointBackgroundColor: acc >= 0 ? '#1a4731' : '#c0392b'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: commonScale, y: commonScale }
      }
    });
  }

  // 5. Top Categories Ranking
  const topEl = document.getElementById('top-categorias-lista');
  if (topEl) {
    topEl.textContent = '';
    const sorted = Object.entries(porCat).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (!sorted.length) {
      const p = document.createElement('p');
      p.style.padding = '1.5rem';
      p.style.textAlign = 'center';
      p.style.color = 'var(--cinza-light)';
      p.style.fontSize = '.85rem';
      p.textContent = 'Nenhum lançamento de despesa ainda';
      topEl.appendChild(p);
    } else {
      const maximo = sorted[0]?.[1] || 1;
      const cores = ['#1a4731', '#40916c', '#2d6a4f', '#6b4226', '#d4a017', '#8a8a82'];
      sorted.forEach(([nome, val], i) => {
        const itemWrap = document.createElement('div');
        itemWrap.style.padding = '.65rem 1.25rem';
        itemWrap.style.borderBottom = '1px solid var(--creme-dark)';

        const headDiv = document.createElement('div');
        headDiv.style.display = 'flex';
        headDiv.style.justifyContent = 'space-between';
        headDiv.style.alignItems = 'center';
        headDiv.style.marginBottom = '.35rem';

        const spanNome = document.createElement('span');
        spanNome.style.fontSize = '.85rem';
        spanNome.style.color = 'var(--cinza)';
        spanNome.textContent = nome;

        const spanVal = document.createElement('span');
        spanVal.style.fontWeight = '600';
        spanVal.style.fontSize = '.85rem';
        spanVal.style.color = 'var(--verde)';
        spanVal.textContent = formatarMoeda(val);

        headDiv.appendChild(spanNome);
        headDiv.appendChild(spanVal);

        const barWrap = document.createElement('div');
        barWrap.style.background = 'var(--creme-dark)';
        barWrap.style.borderRadius = '4px';
        barWrap.style.height = '6px';
        barWrap.style.overflow = 'hidden';

        const bar = document.createElement('div');
        bar.style.background = cores[i % cores.length];
        bar.style.width = `${((val / maximo) * 100).toFixed(1)}%`;
        bar.style.height = '100%';
        bar.style.borderRadius = '4px';
        bar.style.transition = 'width .6s ease';

        barWrap.appendChild(bar);
        itemWrap.appendChild(headDiv);
        itemWrap.appendChild(barWrap);
        topEl.appendChild(itemWrap);
      });
    }
  }
}

export function initGraficosView() {
  registerChange('graf-ano', () => renderizarGraficos());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.renderizarGraficos = renderizarGraficos;
}

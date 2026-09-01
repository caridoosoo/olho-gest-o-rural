/**
 * OLHO Relatórios View Controller
 * Version: 2.0.0
 * Architecture: Tabular Accounting Reports & Formula-Safe CSV Export
 */

import { getState, setState } from '../../core/state.js';
import { formatarMoeda, formatarData } from '../../utils/formatters.js';
import { baixarCSV } from '../../utils/export.js';
import { registerAction, registerChange, registerInput } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

export function gerarRelatorio() {
  if (typeof document === 'undefined') return;
  const mes = document.getElementById('rel-mes')?.value || 'Todos';
  const termo = (document.getElementById('rel-busca')?.value || '').toLowerCase().trim();

  const { finance } = getState();
  const notas = mes === 'Todos' ? finance.entries : finance.entries.filter(n => n.mes === mes);

  const notasFiltradas = notas.filter(n => {
    const texto = `${n.numero} ${n.fornecedor || ''} ${n.categoriaNome} ${n.subitem || ''} ${n.descricao || ''}`.toLowerCase();
    return !termo || texto.includes(termo);
  });

  setState(prev => ({
    finance: {
      ...prev.finance,
      relatorioAtual: notasFiltradas
    }
  }), 'SET_RELATORIO_ATUAL');

  const el = document.getElementById('rel-resultado');
  if (!el) return;
  el.textContent = '';

  if (!notasFiltradas.length) {
    const aviso = document.createElement('div');
    aviso.className = 'alerta alerta-aviso';
    aviso.textContent = 'Nenhum lançamento para o período selecionado.';
    el.appendChild(aviso);
    return;
  }

  const total = notasFiltradas.reduce((s, n) => s + n.valor, 0);
  const porCat = {};
  notasFiltradas.forEach(n => {
    porCat[n.categoriaNome] = (porCat[n.categoriaNome] || 0) + n.valor;
  });

  // 1. Success alert header
  const alerta = document.createElement('div');
  alerta.className = 'alerta alerta-sucesso';
  alerta.appendChild(document.createTextNode(`Relatório gerado — ${notasFiltradas.length} nota(s) | Total: `));
  const strongTot = document.createElement('strong');
  strongTot.textContent = formatarMoeda(total);
  alerta.appendChild(strongTot);
  el.appendChild(alerta);

  // 2. Category Summary Table
  const wrap1 = document.createElement('div');
  wrap1.className = 'tabela-wrap';

  const head1 = document.createElement('div');
  head1.className = 'tabela-header';
  const spanTit1 = document.createElement('span');
  spanTit1.className = 'tabela-titulo-h';
  spanTit1.textContent = `Despesas por Categoria — ${mes}`;
  head1.appendChild(spanTit1);
  wrap1.appendChild(head1);

  const table1 = document.createElement('table');
  const thead1 = document.createElement('thead');
  thead1.innerHTML = '<tr><th>Categoria</th><th>Qtd NFs</th><th>Total</th><th>%</th></tr>';
  table1.appendChild(thead1);

  const tbody1 = document.createElement('tbody');
  Object.entries(porCat).sort((a, b) => b[1] - a[1]).forEach(([nome, val]) => {
    const tr = document.createElement('tr');

    const tdCat = document.createElement('td');
    tdCat.textContent = nome;

    const tdQtd = document.createElement('td');
    tdQtd.textContent = String(notasFiltradas.filter(n => n.categoriaNome === nome).length);

    const tdVal = document.createElement('td');
    tdVal.style.fontWeight = '600';
    tdVal.style.color = 'var(--verde)';
    tdVal.textContent = formatarMoeda(val);

    const tdPct = document.createElement('td');
    tdPct.textContent = total > 0 ? `${((val / total) * 100).toFixed(1)}%` : '0.0%';

    tr.appendChild(tdCat);
    tr.appendChild(tdQtd);
    tr.appendChild(tdVal);
    tr.appendChild(tdPct);
    tbody1.appendChild(tr);
  });
  table1.appendChild(tbody1);
  wrap1.appendChild(table1);
  el.appendChild(wrap1);

  // 3. Full Invoices Table
  const wrap2 = document.createElement('div');
  wrap2.className = 'tabela-wrap';
  wrap2.style.marginTop = '1.25rem';

  const head2 = document.createElement('div');
  head2.className = 'tabela-header';
  const spanTit2 = document.createElement('span');
  spanTit2.className = 'tabela-titulo-h';
  spanTit2.textContent = `Todas as Notas — ${mes}`;
  head2.appendChild(spanTit2);
  wrap2.appendChild(head2);

  const table2 = document.createElement('table');
  const thead2 = document.createElement('thead');
  thead2.innerHTML = '<tr><th>Data</th><th>NF</th><th>Fornecedor</th><th>Categoria</th><th>Item</th><th>Valor</th></tr>';
  table2.appendChild(thead2);

  const tbody2 = document.createElement('tbody');
  notasFiltradas.forEach(n => {
    const tr = document.createElement('tr');

    const tdData = document.createElement('td');
    tdData.textContent = formatarData(n.data);

    const tdNum = document.createElement('td');
    tdNum.textContent = `NF ${n.numero}`;

    const tdForn = document.createElement('td');
    tdForn.textContent = n.fornecedor || '-';

    const tdBadge = document.createElement('td');
    const spanB = document.createElement('span');
    spanB.className = 'badge badge-verde';
    spanB.textContent = n.categoriaNome;
    tdBadge.appendChild(spanB);

    const tdSub = document.createElement('td');
    tdSub.textContent = n.subitem || '-';

    const tdVal = document.createElement('td');
    tdVal.style.fontWeight = '600';
    tdVal.style.color = 'var(--verde)';
    tdVal.textContent = formatarMoeda(n.valor);

    tr.appendChild(tdData);
    tr.appendChild(tdNum);
    tr.appendChild(tdForn);
    tr.appendChild(tdBadge);
    tr.appendChild(tdSub);
    tr.appendChild(tdVal);
    tbody2.appendChild(tr);
  });
  table2.appendChild(tbody2);
  wrap2.appendChild(table2);
  el.appendChild(wrap2);
}

export function exportarNotasCSV() {
  const { finance } = getState();
  const relatorio = finance.relatorioAtual?.length ? finance.relatorioAtual : finance.entries;

  if (!relatorio.length) {
    mostrarToast('Nenhum lançamento para exportar.');
    return;
  }

  const linhas = [
    ['Data', 'NF', 'Fornecedor', 'Categoria', 'Item', 'Valor', 'Mês', 'Observações'],
    ...relatorio.map(n => [
      n.data || '',
      n.numero,
      n.fornecedor || '',
      n.categoriaNome,
      n.subitem || '',
      n.valor,
      n.mes || '',
      n.obs || ''
    ])
  ];

  baixarCSV('notas-fiscais-olho.csv', linhas);
  mostrarToast('CSV de notas exportado com sucesso!');
}

export function initRelatoriosView() {
  registerAction('gerar-relatorio', () => gerarRelatorio());
  registerAction('exportar-notas-csv', () => exportarNotasCSV());

  registerChange('rel-periodo', () => gerarRelatorio());
  registerChange('rel-mes', () => gerarRelatorio());
  registerInput('rel-busca', () => gerarRelatorio());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.gerarRelatorio = gerarRelatorio;
  window.exportarNotasCSV = exportarNotasCSV;
}

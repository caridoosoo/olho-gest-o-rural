/**
 * OLHO Lançar NF View Controller
 * Version: 2.0.0
 * Architecture: Automated XML/PDF Ingestion, Auto-Classification & Financial Recording
 */

import { CATEGORIAS } from '../../core/constants.js';
import { getState } from '../../core/state.js';
import { createFinancialEntry, suggestCategory } from '../../services/finance.service.js';
import { validateUploadFile, parseNFeXML } from '../../utils/validators.js';
import { parseNumeroBR } from '../../utils/parsers.js';
import { registerAction, registerChange, registerInput } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

export function preencherSelectCategorias() {
  if (typeof document === 'undefined') return;
  const sel = document.getElementById('nf-categoria');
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

export function atualizarSubitens() {
  if (typeof document === 'undefined') return;
  const catId = document.getElementById('nf-categoria')?.value;
  const sel = document.getElementById('nf-subitem');
  if (!sel) return;

  sel.replaceChildren(
    (() => {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = catId ? '— Selecione o item —' : '— Selecione a categoria —';
      return opt;
    })()
  );

  if (!catId) return;

  const cat = CATEGORIAS.find(c => c.id === catId);
  if (!cat) return;

  const { finance } = getState();
  const itensBase = cat.itens || [];
  const customList = (finance.customItems[catId] || []).map(i => i.nome);

  [...itensBase, ...customList].forEach(itemName => {
    const opt = document.createElement('option');
    opt.value = itemName;
    opt.textContent = itemName;
    sel.appendChild(opt);
  });
}

export function atualizarTipoLancamento() {
  if (typeof document === 'undefined') return;
  const tipo = document.getElementById('nf-tipo')?.value || 'despesa';
  const sectionCatTitulo = document.querySelector('#tela-lancar-nf .form-section:nth-child(4) .form-section-titulo');
  if (sectionCatTitulo) {
    sectionCatTitulo.textContent = tipo === 'receita' ? '📂 Classificação da Receita' : '📂 Classificação Manual';
  }

  const catSel = document.getElementById('nf-categoria');
  const subSel = document.getElementById('nf-subitem');

  if (tipo === 'receita') {
    if (catSel) catSel.value = '27';
    atualizarSubitens();
    if (subSel) subSel.value = 'Lucro bruto';
  } else {
    if (catSel) catSel.value = '';
    atualizarSubitens();
  }

  const sugEl = document.getElementById('nf-sugestao');
  if (sugEl) sugEl.classList.remove('visivel');
}

export function executarSugestaoCategoria() {
  if (typeof document === 'undefined') return;
  const desc = (document.getElementById('nf-descricao')?.value || '') + ' ' + (document.getElementById('nf-numero')?.value || '');
  const sugEl = document.getElementById('nf-sugestao');
  if (!desc.trim()) {
    if (sugEl) sugEl.classList.remove('visivel');
    return;
  }

  const result = suggestCategory(desc);
  if (result && result.categoryId) {
    const catNomeEl = document.getElementById('nf-cat-nome');
    const itemNomeEl = document.getElementById('nf-item-nome');
    const catSel = document.getElementById('nf-categoria');
    const subSel = document.getElementById('nf-subitem');

    if (catNomeEl) catNomeEl.textContent = `Categoria sugerida: ${result.categoryCode} — ${result.categoryName}`;
    if (itemNomeEl) itemNomeEl.textContent = result.itemSug ? `Item: ${result.itemSug}` : 'Selecione o item abaixo';
    if (sugEl) sugEl.classList.add('visivel');

    if (catSel) catSel.value = result.categoryId;
    atualizarSubitens();
    if (result.itemSug && subSel) {
      subSel.value = result.itemSug;
    }
  } else {
    if (sugEl) sugEl.classList.remove('visivel');
  }
}

export function limparNF() {
  if (typeof document === 'undefined') return;
  ['nf-numero', 'nf-fornecedor', 'nf-descricao', 'nf-qtd', 'nf-valor', 'nf-obs'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const catSel = document.getElementById('nf-categoria');
  if (catSel) catSel.value = '';
  atualizarSubitens();

  const sugEl = document.getElementById('nf-sugestao');
  if (sugEl) sugEl.classList.remove('visivel');
  limparArquivoNF();
}

export function limparArquivoNF() {
  if (typeof document === 'undefined') return;
  const inp = document.getElementById('nf-file-input');
  if (inp) inp.value = '';
  const tagEl = document.getElementById('nf-arquivo-tag');
  if (tagEl) tagEl.style.display = 'none';
  const statusEl = document.getElementById('nf-xml-status');
  if (statusEl) {
    statusEl.className = 'nf-resultado';
    statusEl.textContent = '';
  }
}

export async function salvarNF() {
  const { tenant } = getState();
  if (!tenant.activeFarmId) {
    mostrarToast('Selecione uma fazenda autorizada.');
    return;
  }

  const num = document.getElementById('nf-numero')?.value?.trim() || '';
  const val = parseNumeroBR(document.getElementById('nf-valor')?.value || '0');
  const cat = document.getElementById('nf-categoria')?.value || '';

  if (!num || !val || isNaN(val) || val <= 0 || !cat) {
    mostrarToast('Preencha número, valor válido e categoria!');
    return;
  }

  const payload = {
    farmId: tenant.activeFarmId,
    entryType: document.getElementById('nf-tipo')?.value || 'despesa',
    documentNumber: num,
    issueDate: document.getElementById('nf-data')?.value || '',
    partyName: document.getElementById('nf-fornecedor')?.value?.trim() || '',
    description: document.getElementById('nf-descricao')?.value?.trim() || '',
    totalAmount: val,
    quantity: parseNumeroBR(document.getElementById('nf-qtd')?.value || '1') || 1,
    unit: document.getElementById('nf-unidade')?.value || '',
    categoryUiId: cat,
    subitemName: document.getElementById('nf-subitem')?.value || '',
    notes: document.getElementById('nf-obs')?.value?.trim() || ''
  };

  try {
    await createFinancialEntry(payload);
    limparNF();
    mostrarToast('Lançamento salvo com sucesso no Supabase!');
  } catch (err) {
    console.error('[Lancar-NF View] Save failed:', err);
    mostrarToast(`Não foi possível salvar: ${err.message || 'Erro no banco de dados'}`);
  }
}

export function processarArquivoNF(file) {
  if (!file) return;

  const validacao = validateUploadFile(file);
  if (!validacao.valid) {
    mostrarToast(`${validacao.error || 'Arquivo inválido'}`);
    return;
  }

  const ext = validacao.ext || file.name.split('.').pop().toLowerCase();
  const nomeEl = document.getElementById('nf-arquivo-nome');
  const tagEl = document.getElementById('nf-arquivo-tag');
  const statusEl = document.getElementById('nf-xml-status');

  if (nomeEl) nomeEl.textContent = file.name;
  if (tagEl) tagEl.style.display = 'flex';
  if (statusEl) {
    statusEl.className = 'nf-resultado';
    statusEl.textContent = '';
  }

  if (ext === 'xml') {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const dados = parseNFeXML(e.target.result);
        if (dados.numero) document.getElementById('nf-numero').value = dados.numero;
        if (dados.emitente) document.getElementById('nf-fornecedor').value = dados.emitente;
        if (dados.valorTotal) document.getElementById('nf-valor').value = dados.valorTotal.toFixed(2);
        if (dados.descricao) document.getElementById('nf-descricao').value = dados.descricao;
        if (dados.data) document.getElementById('nf-data').value = dados.data;

        executarSugestaoCategoria();

        if (statusEl) {
          statusEl.className = 'nf-resultado visivel';
          statusEl.textContent = '';

          const divCat = document.createElement('div');
          divCat.className = 'nf-cat';
          divCat.appendChild(document.createTextNode('NF-e processada: NF '));
          const strongNum = document.createElement('strong');
          strongNum.textContent = dados.numero;
          divCat.appendChild(strongNum);
          divCat.appendChild(document.createTextNode(` — ${dados.emitente}`));

          const divItem = document.createElement('div');
          divItem.className = 'nf-item';
          if (dados.descricao) {
            divItem.appendChild(document.createTextNode(`Produtos: ${dados.descricao} · `));
          }
          divItem.appendChild(document.createTextNode('Valor: '));
          const strongVal = document.createElement('strong');
          strongVal.textContent = dados.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
          divItem.appendChild(strongVal);

          const actionsDiv = document.createElement('div');
          actionsDiv.style.display = 'flex';
          actionsDiv.style.gap = '.5rem';
          actionsDiv.style.marginTop = '.75rem';

          const btnSalvar = document.createElement('button');
          btnSalvar.className = 'btn btn-primario btn-sm';
          btnSalvar.textContent = 'Confirmar e salvar';
          btnSalvar.onclick = () => salvarNF();

          const btnRevisar = document.createElement('button');
          btnRevisar.className = 'btn btn-secundario btn-sm';
          btnRevisar.textContent = 'Revisar antes';
          btnRevisar.onclick = () => { statusEl.className = 'nf-resultado'; };

          actionsDiv.appendChild(btnSalvar);
          actionsDiv.appendChild(btnRevisar);

          statusEl.appendChild(divCat);
          statusEl.appendChild(divItem);
          statusEl.appendChild(actionsDiv);
        }

        mostrarToast('NF-e XML lida com sucesso!');
      } catch (err) {
        if (statusEl) {
          statusEl.className = 'nf-resultado visivel';
          statusEl.textContent = '';

          const divCat = document.createElement('div');
          divCat.className = 'nf-cat';
          divCat.style.color = 'var(--perigo)';
          divCat.textContent = 'Arquivo XML inválido ou não reconhecido como NF-e';

          const divItem = document.createElement('div');
          divItem.className = 'nf-item';
          divItem.textContent = 'Preencha o formulário manualmente abaixo';

          statusEl.appendChild(divCat);
          statusEl.appendChild(divItem);
        }
        mostrarToast('Erro ao processar XML — verifique se é uma NF-e válida');
      }
    };
    reader.readAsText(file, 'UTF-8');
  } else {
    if (statusEl) {
      statusEl.className = 'nf-resultado visivel';
      statusEl.textContent = '';

      const divCat = document.createElement('div');
      divCat.className = 'nf-cat';
      divCat.appendChild(document.createTextNode('PDF carregado: '));
      const strongName = document.createElement('strong');
      strongName.textContent = file.name;
      divCat.appendChild(strongName);

      const divItem = document.createElement('div');
      divItem.className = 'nf-item';
      divItem.textContent = 'Preencha os dados do formulário abaixo e clique em "Salvar Nota Fiscal"';

      statusEl.appendChild(divCat);
      statusEl.appendChild(divItem);
    }
    mostrarToast('PDF carregado — complete o formulário abaixo');
  }
}

export function initLancarNfView() {
  preencherSelectCategorias();

  registerAction('salvar-nf', () => salvarNF());
  registerAction('limpar-nf', () => limparNF());
  registerAction('limpar-arquivo-nf', () => limparArquivoNF());
  registerAction('trigger-file-select', () => {
    document.getElementById('nf-file-input')?.click();
  });

  registerChange('nf-tipo', () => atualizarTipoLancamento());
  registerChange('nf-categoria', () => atualizarSubitens());
  registerChange('nf-file-input', (e, input) => {
    const file = input.files?.[0];
    if (file) processarArquivoNF(file);
  });

  registerInput('nf-descricao', () => executarSugestaoCategoria());
  registerInput('nf-numero', () => executarSugestaoCategoria());

  // Setup Dropzone Drag & Drop
  const dropArea = document.getElementById('nf-drop-area');
  if (dropArea) {
    dropArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropArea.classList.add('dragover');
    });
    dropArea.addEventListener('dragleave', () => dropArea.classList.remove('dragover'));
    dropArea.addEventListener('drop', (e) => {
      e.preventDefault();
      dropArea.classList.remove('dragover');
      const files = e.dataTransfer.files;
      if (files?.length) processarArquivoNF(files[0]);
    });
  }
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.salvarNF = salvarNF;
  window.limparNF = limparNF;
  window.limparArquivoNF = limparArquivoNF;
  window.sugerirCategoria = executarSugestaoCategoria;
  window.atualizarSubitens = atualizarSubitens;
  window.atualizarTipoLancamento = atualizarTipoLancamento;
}

/**
 * OLHO Documentos View Controller
 * Version: 2.0.0
 * Architecture: Compliance Document Cards, Expiration Badges & Modal Ingestion
 */

import { getState } from '../../core/state.js';
import { saveDocument, deleteDocument, calculateStatusBadge } from '../../services/documents.service.js';
import { baixarCSV } from '../../utils/export.js';
import { formatarData } from '../../utils/formatters.js';
import { abrirModal, fecharModal } from '../components/modal.js';
import { registerAction, registerChange, registerInput } from '../../core/events.js';
import { mostrarToast } from '../components/toast.js';

let editingDocumentId = null;

const DOC_ICONS = {
  'CCIR': '',
  'ITR': '',
  'SNCR': '',
  'GTA': '',
  'CAR': '',
  'ART': '',
  'Licença': '',
  'Contrato': '',
  'Matrícula': '',
  'Outro': ''
};

export function getDocumentosFiltrados() {
  const { documents } = getState();
  const termo = (document.getElementById('doc-busca')?.value || '').toLowerCase().trim();
  const filtro = document.getElementById('doc-filtro')?.value || 'todos';
  const hoje = new Date();

  return (documents.records || []).filter(doc => {
    const texto = `${doc.tipo} ${doc.numero || ''} ${doc.obs || ''}`.toLowerCase();
    const badge = calculateStatusBadge(doc.vencimento, hoje);
    const key = badge.status === 'VENCIDO'
      ? 'vencidos'
      : badge.status === 'VENCENDO'
        ? 'vencendo'
        : badge.status === 'SEM_VALIDADE'
          ? 'sem-validade'
          : 'em-dia';

    const okFiltro = filtro === 'todos' || filtro === key;
    return (!termo || texto.includes(termo)) && okFiltro;
  });
}

export function renderizarDocumentos() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('lista-documentos');
  if (!el) return;

  const docs = getDocumentosFiltrados();
  const contador = document.getElementById('doc-contador');
  if (contador) contador.textContent = `${docs.length} documento(s)`;

  el.textContent = '';

  if (!docs.length) {
    const emptyP = document.createElement('p');
    emptyP.style.padding = '1.5rem';
    emptyP.style.textAlign = 'center';
    emptyP.style.color = 'var(--cinza-light)';
    emptyP.style.fontSize = '.88rem';
    emptyP.textContent = 'Nenhum documento encontrado.';
    el.appendChild(emptyP);
    return;
  }

  const hoje = new Date();

  docs.forEach(doc => {
    const badge = calculateStatusBadge(doc.vencimento, hoje);
    const icone = Object.entries(DOC_ICONS).find(([k]) => doc.tipo.includes(k))?.[1] || '';

    const card = document.createElement('div');
    card.className = 'doc-card';

    const iconDiv = document.createElement('div');
    iconDiv.className = 'doc-icon';
    iconDiv.textContent = icone;

    const nomeDiv = document.createElement('div');
    nomeDiv.className = 'doc-nome';
    nomeDiv.textContent = doc.tipo.split('—')[0].trim();

    const statusDiv = document.createElement('div');
    statusDiv.className = 'doc-status';
    const badgeSpan = document.createElement('span');
    badgeSpan.className = `badge ${badge.cssClass}`;
    if (!badge.cssClass) {
      badgeSpan.style.background = '#fef3c7';
      badgeSpan.style.color = '#92400e';
    }
    badgeSpan.textContent = badge.label;
    statusDiv.appendChild(badgeSpan);

    card.appendChild(iconDiv);
    card.appendChild(nomeDiv);
    card.appendChild(statusDiv);

    if (doc.numero && doc.numero !== '--') {
      const numDiv = document.createElement('div');
      numDiv.className = 'doc-data';
      numDiv.textContent = `Nº ${doc.numero}`;
      card.appendChild(numDiv);
    }

    if (doc.vencimento) {
      const vencDiv = document.createElement('div');
      vencDiv.className = 'doc-data';
      vencDiv.textContent = `Vence: ${formatarData(doc.vencimento)}`;
      card.appendChild(vencDiv);
    }

    if (doc.obs) {
      const obsDiv = document.createElement('div');
      obsDiv.className = 'doc-data';
      obsDiv.style.fontStyle = 'italic';
      obsDiv.textContent = doc.obs;
      card.appendChild(obsDiv);
    }

    const acoesDiv = document.createElement('div');
    acoesDiv.className = 'doc-acoes';

    const btnEdit = document.createElement('button');
    btnEdit.className = 'btn btn-secundario btn-sm';
    btnEdit.textContent = 'Editar';
    btnEdit.onclick = () => editarDocumento(doc.id);

    const btnDel = document.createElement('button');
    btnDel.className = 'btn btn-perigo btn-sm';
    btnDel.textContent = 'Remover';
    btnDel.onclick = () => excluirDocumento(doc.id);

    acoesDiv.appendChild(btnEdit);
    acoesDiv.appendChild(btnDel);
    card.appendChild(acoesDiv);

    el.appendChild(card);
  });
}

export function abrirModalDoc(id = null) {
  editingDocumentId = id;
  const { documents } = getState();

  if (id) {
    const doc = documents.records.find(d => d.id === id);
    if (doc) {
      const tipoEl = document.getElementById('doc-tipo');
      const numEl = document.getElementById('doc-numero');
      const emiEl = document.getElementById('doc-emissao');
      const vencEl = document.getElementById('doc-vencimento');
      const obsEl = document.getElementById('doc-obs');

      if (tipoEl) tipoEl.value = doc.tipo;
      if (numEl) numEl.value = doc.numero || '';
      if (emiEl) emiEl.value = doc.emissao || '';
      if (vencEl) vencEl.value = doc.vencimento || '';
      if (obsEl) obsEl.value = doc.obs || '';
    }
  } else {
    ['doc-numero', 'doc-emissao', 'doc-vencimento', 'doc-obs'].forEach(fieldId => {
      const el = document.getElementById(fieldId);
      if (el) el.value = '';
    });
  }

  abrirModal('modal-doc');
}

export function editarDocumento(id) {
  abrirModalDoc(id);
}

export async function salvarDocumento() {
  const { tenant } = getState();
  if (!tenant.activeFarmId) {
    mostrarToast('Selecione uma fazenda autorizada.');
    return;
  }

  const payload = {
    id: editingDocumentId || undefined,
    farmId: tenant.activeFarmId,
    documentType: document.getElementById('doc-tipo')?.value || 'Outro',
    documentNumber: document.getElementById('doc-numero')?.value?.trim() || '',
    issuedOn: document.getElementById('doc-emissao')?.value || null,
    expiresOn: document.getElementById('doc-vencimento')?.value || null,
    notes: document.getElementById('doc-obs')?.value?.trim() || null
  };

  try {
    await saveDocument(payload);
    editingDocumentId = null;
    fecharModal('modal-doc');
    renderizarDocumentos();
    mostrarToast('Documento salvo no Supabase com sucesso!');
  } catch (err) {
    console.error('[Documentos View] Save failed:', err);
    mostrarToast(`Não foi possível salvar: ${err.message}`);
  }
}

export async function excluirDocumento(id) {
  const { tenant } = getState();
  if (!tenant.activeFarmId || !id) return;

  if (typeof confirm === 'function' && !confirm('Excluir este documento?')) {
    return;
  }

  try {
    await deleteDocument(tenant.activeFarmId, id);
    renderizarDocumentos();
    mostrarToast('Documento excluído com sucesso!');
  } catch (err) {
    console.error('[Documentos View] Delete failed:', err);
    mostrarToast(`Exclusão não permitida: ${err.message}`);
  }
}

export function exportarDocumentosCSV() {
  const docs = getDocumentosFiltrados();
  if (!docs.length) {
    mostrarToast('Nenhum documento para exportar.');
    return;
  }

  const linhas = [
    ['Tipo', 'Número', 'Emissão', 'Vencimento', 'Observações'],
    ...docs.map(d => [d.tipo, d.numero || '', d.emissao || '', d.vencimento || '', d.obs || ''])
  ];

  baixarCSV('documentos-olho.csv', linhas);
  mostrarToast('CSV de documentos exportado!');
}

export function initDocumentosView() {
  registerAction('abrir-modal-doc', () => abrirModalDoc());
  registerAction('salvar-doc', () => salvarDocumento());
  registerAction('fechar-modal-doc', () => fecharModal('modal-doc'));
  registerAction('exportar-docs-csv', () => exportarDocumentosCSV());

  registerChange('doc-filtro', () => renderizarDocumentos());
  registerInput('doc-busca', () => renderizarDocumentos());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.renderizarDocumentos = renderizarDocumentos;
  window.abrirModalDoc = abrirModalDoc;
  window.salvarDocumento = salvarDocumento;
  window.editarDoc = (i) => {
    const { documents } = getState();
    const doc = documents.records[i];
    if (doc) editarDocumento(doc.id);
  };
  window.excluirDoc = (i) => {
    const { documents } = getState();
    const doc = documents.records[i];
    if (doc) excluirDocumento(doc.id);
  };
  window.exportarDocumentosCSV = exportarDocumentosCSV;
}

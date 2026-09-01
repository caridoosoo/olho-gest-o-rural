/**
 * OLHO Perfil View Controller
 * Version: 2.0.0
 * Architecture: User Identity, Profile Data & Password Updates
 */

import { getState } from '../../core/state.js';
import { updateProfileMetadata, updateProfilePassword } from '../../services/auth.service.js';
import { registerAction } from '../../core/events.js';
import { formatarDocumento, formatarTelefone } from '../../utils/formatters.js';
import { setButtonLoading } from './auth.view.js';
import { mostrarToast } from '../components/toast.js';

export function preencherPerfil() {
  if (typeof document === 'undefined') return;
  const { auth, tenant } = getState();
  const profile = auth.profile;
  const farm = tenant.currentFarm;

  const nome = profile?.full_name || 'Produtor Rural';
  const doc = formatarDocumento(profile?.cpf_cnpj || '');
  const tel = formatarTelefone(profile?.phone || '');
  const fazenda = farm?.name || profile?.farmName || '';
  const ini = (nome.charAt(0) || '?').toUpperCase();

  const inicialEl = document.getElementById('perfil-inicial');
  const nomeEl = document.getElementById('perfil-nome');
  const docEl = document.getElementById('perfil-doc');
  const fazendaEl = document.getElementById('perfil-fazenda');

  if (inicialEl) inicialEl.textContent = ini;
  if (nomeEl) nomeEl.textContent = nome;
  if (docEl) docEl.textContent = doc;
  if (fazendaEl) fazendaEl.textContent = fazenda;

  const editNome = document.getElementById('edit-nome');
  const editDoc = document.getElementById('edit-doc');
  const editFazenda = document.getElementById('edit-fazenda');
  const editTel = document.getElementById('edit-tel');

  if (editNome) editNome.value = profile?.full_name || '';
  if (editDoc) editDoc.value = doc;
  if (editFazenda) editFazenda.value = fazenda;
  if (editTel) editTel.value = tel;
}

export async function salvarPerfil() {
  const nome = document.getElementById('edit-nome')?.value?.trim();
  const fazenda = document.getElementById('edit-fazenda')?.value?.trim();
  const telefone = document.getElementById('edit-tel')?.value?.trim();

  if (!nome) {
    mostrarToast('⚠️ Informe seu nome completo.');
    return;
  }

  setButtonLoading('btn-salvar-perfil', true, 'Salvando...');

  try {
    await updateProfileMetadata({
      fullName: nome,
      phone: telefone,
      farmName: fazenda
    });

    preencherPerfil();
    mostrarToast('✅ Perfil atualizado com sucesso!');
  } catch (err) {
    console.error('[Perfil View] Save profile failed:', err);
    mostrarToast(`⚠️ Erro ao atualizar perfil: ${err.message}`);
  } finally {
    setButtonLoading('btn-salvar-perfil', false);
  }
}

export async function alterarSenhaPerfil() {
  const senha = document.getElementById('perfil-nova-senha')?.value;
  const confirma = document.getElementById('perfil-confirma-senha')?.value;

  if (!senha || senha !== confirma) {
    mostrarToast('⚠️ As senhas digitadas não coincidem.');
    return;
  }

  setButtonLoading('btn-alterar-senha', true, 'Atualizando...');

  try {
    await updateProfilePassword(senha);
    const inA = document.getElementById('perfil-nova-senha');
    const inB = document.getElementById('perfil-confirma-senha');
    if (inA) inA.value = '';
    if (inB) inB.value = '';
    mostrarToast('✅ Senha atualizada com sucesso!');
  } catch (err) {
    console.error('[Perfil View] Update password failed:', err);
    mostrarToast(`⚠️ Não foi possível alterar a senha: ${err.message}`);
  } finally {
    setButtonLoading('btn-alterar-senha', false);
  }
}

export function initPerfilView() {
  registerAction('salvar-perfil', () => salvarPerfil());
  registerAction('alterar-senha-perfil', () => alterarSenhaPerfil());
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.salvarPerfil = salvarPerfil;
  window.alterarSenhaPerfil = alterarSenhaPerfil;
}

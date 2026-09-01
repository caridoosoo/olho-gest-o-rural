/**
 * OLHO Authentication View Controller
 * Version: 2.0.0
 * Architecture: Safe Auth Screen Controller with Tab State Machine & Password Strength Feedback
 */

import { signIn, signUp, requestPasswordReset, updateRecoveryPassword } from '../../services/auth.service.js';
import { registerAction, registerSubmit, registerInput } from '../../core/events.js';
import { mascararDoc, senhaForte } from '../../utils/parsers.js';
import { mostrarToast } from '../components/toast.js';

let activeAuthTab = 'login';

/**
 * Evaluates password strength against the enterprise security requirements.
 * @param {string} senha
 * @returns {{ score: number, status: 'none'|'weak'|'medium'|'strong', label: string, isValid: boolean }}
 */
export function evalPasswordStrength(senha) {
  if (!senha) return { score: 0, status: 'none', label: '', isValid: false };
  let score = 0;
  if (senha.length >= 8) score++;
  if (senha.length >= 12) score++;
  if (/[A-Z]/.test(senha)) score++;
  if (/[a-z]/.test(senha)) score++;
  if (/[0-9]/.test(senha)) score++;
  if (/[^A-Za-z0-9]/.test(senha)) score++;

  const isFullyValid = senhaForte(senha);

  if (isFullyValid) {
    return { score, status: 'strong', label: 'Senha forte e protegida', isValid: true };
  } else if (score >= 3) {
    return { score, status: 'medium', label: 'Senha média (mínimo 12 caracteres, maiúscula, minúscula, número e símbolo)', isValid: false };
  } else {
    return { score, status: 'weak', label: 'Senha fraca (mínimo 12 caracteres)', isValid: false };
  }
}

/**
 * Updates visual password strength meter in DOM.
 * @param {string} inputId
 * @param {string} meterContainerId
 */
export function updatePasswordMeter(inputId, meterContainerId = 'cad-password-meter') {
  if (typeof document === 'undefined') return;
  const input = document.getElementById(inputId);
  const container = document.getElementById(meterContainerId);
  if (!input || !container) return;

  const result = evalPasswordStrength(input.value);
  if (result.status === 'none') {
    container.textContent = '';
    return;
  }

  container.innerHTML = `
    <div class="strength-bar-track">
      <div class="strength-bar-fill ${result.status}"></div>
    </div>
    <div class="strength-text">${result.label}</div>
  `;
}

export function alternarTab(tabName) {
  activeAuthTab = tabName;
  if (typeof document === 'undefined') return;

  // Toggle tab buttons
  document.querySelectorAll('.tab-auth').forEach(e => {
    e.classList.toggle('ativo', e.dataset.authTab === tabName);
  });

  // Toggle form displays
  ['login', 'cadastro', 'recuperar', 'nova-senha'].forEach(nome => {
    const form = document.getElementById(`form-${nome}`);
    if (form) {
      form.style.display = nome === tabName ? 'block' : 'none';
    }
  });

  limparMensagensAuth();
}

export function mensagemAuth(id, texto) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (el) {
    el.textContent = texto;
    el.style.display = texto ? 'block' : 'none';
  }
}

export function limparMensagensAuth() {
  ['erro-login', 'erro-cad', 'erro-rec', 'erro-nova-senha'].forEach(id => mensagemAuth(id, ''));
  const status = document.getElementById('auth-status');
  if (status) status.textContent = '';
}

export function setButtonLoading(id, isLoading, loadingText) {
  if (typeof document === 'undefined') return;
  const btn = document.getElementById(id);
  if (!btn) return;
  if (!btn.dataset.rotulo) btn.dataset.rotulo = btn.textContent;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? loadingText : btn.dataset.rotulo;
}

export function initAuthView() {
  // Action handlers
  registerAction('switch-auth-tab', (e, target, tabName) => {
    alternarTab(tabName || target.dataset.authTab || 'login');
  });

  registerAction('nav-auth-tab', (e, target) => {
    const tabName = target.dataset.targetTab || 'login';
    alternarTab(tabName);
  });

  registerAction('toggle-password', (e, target) => {
    const targetInputId = target.dataset.togglePassword;
    if (!targetInputId) return;
    const input = document.getElementById(targetInputId);
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  // Input listener for CPF/CNPJ mask
  registerInput('cad-doc', (e, input) => {
    mascararDoc(input);
  });

  // Input listeners for password strength meter
  registerInput('cad-senha', () => {
    updatePasswordMeter('cad-senha', 'cad-password-meter');
  });

  registerInput('rec-nova-senha', () => {
    updatePasswordMeter('rec-nova-senha', 'rec-password-meter');
  });

  // 1. Login Form Submit
  registerSubmit('form-login', async (event, form) => {
    limparMensagensAuth();
    setButtonLoading('btn-login', true, 'Entrando...');

    const email = document.getElementById('login-email')?.value?.trim() || '';
    const password = document.getElementById('login-senha')?.value || '';

    try {
      await signIn(email, password);
    } catch (err) {
      console.error('[Auth View] Login failed:', err);
      mensagemAuth('erro-login', 'Não foi possível entrar. Verifique e-mail e senha e tente novamente.');
    } finally {
      const passInput = document.getElementById('login-senha');
      if (passInput) passInput.value = '';
      setButtonLoading('btn-login', false);
    }
  });

  // 2. Registration Form Submit
  registerSubmit('form-cadastro', async (event, form) => {
    limparMensagensAuth();

    const email = document.getElementById('cad-email')?.value?.trim() || '';
    const fullName = document.getElementById('cad-nome')?.value?.trim() || '';
    const cpfCnpj = document.getElementById('cad-doc')?.value?.trim() || '';
    const farmName = document.getElementById('cad-fazenda')?.value?.trim() || '';
    const password = document.getElementById('cad-senha')?.value || '';

    if (!email || !fullName || !cpfCnpj || !farmName || !password) {
      mensagemAuth('erro-cad', 'Preencha todos os campos e use uma senha forte.');
      return;
    }

    if (!senhaForte(password)) {
      mensagemAuth('erro-cad', 'A senha deve conter no mínimo 12 caracteres, com letras maiúsculas, minúsculas, números e símbolos especiais.');
      return;
    }

    setButtonLoading('btn-cadastro', true, 'Criando conta...');

    try {
      const data = await signUp({ email, password, fullName, cpfCnpj, farmName });
      const passInput = document.getElementById('cad-senha');
      if (passInput) passInput.value = '';

      if (!data.session) {
        alternarTab('login');
        const status = document.getElementById('auth-status');
        if (status) status.textContent = 'Cadastro recebido. Verifique seu e-mail para confirmar a conta.';
      }
    } catch (err) {
      console.error('[Auth View] Sign-up failed:', err);
      mensagemAuth('erro-cad', err.message || 'Não foi possível criar a conta. Revise os dados ou tente novamente.');
    } finally {
      setButtonLoading('btn-cadastro', false);
    }
  });

  // 3. Password Recovery Request Submit
  registerSubmit('form-recuperar', async (event, form) => {
    limparMensagensAuth();
    setButtonLoading('btn-recuperar', true, 'Enviando...');

    const email = document.getElementById('rec-email')?.value?.trim() || '';

    try {
      await requestPasswordReset(email);
      const status = document.getElementById('auth-status');
      if (status) status.textContent = 'Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.';
    } catch (err) {
      console.error('[Auth View] Reset password failed:', err);
      mensagemAuth('erro-rec', 'Não foi possível solicitar a recuperação agora. Tente novamente mais tarde.');
    } finally {
      setButtonLoading('btn-recuperar', false);
    }
  });

  // 4. Update Password (Recovery Mode) Submit
  registerSubmit('form-nova-senha', async (event, form) => {
    limparMensagensAuth();

    const senha = document.getElementById('rec-nova-senha')?.value || '';
    const confirma = document.getElementById('rec-confirma-senha')?.value || '';

    if (senha !== confirma) {
      mensagemAuth('erro-nova-senha', 'As senhas informadas não coincidem.');
      return;
    }

    if (!senhaForte(senha)) {
      mensagemAuth('erro-nova-senha', 'A nova senha deve ter no mínimo 12 caracteres, com maiúscula, minúscula, número e símbolo.');
      return;
    }

    setButtonLoading('btn-nova-senha', true, 'Salvando...');

    try {
      await updateRecoveryPassword(senha);
      const inputA = document.getElementById('rec-nova-senha');
      const inputB = document.getElementById('rec-confirma-senha');
      if (inputA) inputA.value = '';
      if (inputB) inputB.value = '';
      mostrarToast('Senha atualizada com sucesso!');
      alternarTab('login');
    } catch (err) {
      console.error('[Auth View] Update recovery password failed:', err);
      mensagemAuth('erro-nova-senha', err.message || 'Não foi possível alterar a senha.');
    } finally {
      setButtonLoading('btn-nova-senha', false);
    }
  });
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.alternarTab = alternarTab;
}

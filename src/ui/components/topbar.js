/**
 * OLHO Contextual Topbar Component
 * Version: 2.0.0
 * Architecture: Topbar Controls, Theme Toggle, Field Mode & Connectivity Indicator
 */

import { registerAction } from '../../core/events.js';
import { mostrarToast } from './toast.js';

/**
 * Applies visual theme ('light' or 'dark') to document body.
 * @param {'light'|'dark'} theme
 */
export function aplicarTema(theme) {
  if (typeof document === 'undefined') return;
  document.body.dataset.theme = theme;
}

/**
 * Applies or removes Field Mode high-contrast sunlight theme.
 * @param {boolean} active
 */
export function aplicarModoCampo(active) {
  if (typeof document === 'undefined') return;
  document.body.dataset.fieldMode = active ? 'true' : 'false';
  document.body.classList.toggle('field-mode', active);

  const btn = document.getElementById('btn-field-mode');
  if (btn) {
    btn.classList.toggle('ativo', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

/**
 * Toggles Field Mode state.
 */
export function toggleModoCampo() {
  if (typeof document === 'undefined') return;
  const isCurrentlyField = document.body.dataset.fieldMode === 'true' || document.body.classList.contains('field-mode');
  const next = !isCurrentlyField;
  aplicarModoCampo(next);

  try {
    localStorage.setItem('olho_field_mode', next ? 'true' : 'false');
  } catch (_) {}

  mostrarToast(next ? '🌾 Modo Campo Ativado (Alto Contraste)' : '☀️ Modo Padrão Restaurado');
}

/**
 * Initializes theme and field mode from localStorage.
 */
export function initTheme() {
  if (typeof window === 'undefined') return;
  try {
    const savedTheme = localStorage.getItem('olho_theme');
    if (savedTheme) {
      aplicarTema(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      aplicarTema('dark');
    }

    const savedFieldMode = localStorage.getItem('olho_field_mode') === 'true';
    if (savedFieldMode) {
      aplicarModoCampo(true);
    }
  } catch (_) {}
}

/**
 * Toggles between dark and light themes.
 */
export function toggleTheme() {
  if (typeof document === 'undefined') return;
  const current = document.body.dataset.theme === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  aplicarTema(next);
  try {
    localStorage.setItem('olho_theme', next);
  } catch (_) {}
  mostrarToast(next === 'dark' ? '🌙 Tema escuro ativado' : '☀️ Tema claro ativado');
}

/**
 * Updates connectivity pill indicator.
 * @param {boolean} isOnline
 */
export function updateConnectivity(isOnline) {
  if (typeof document === 'undefined') return;
  const pill = document.getElementById('status-conexao');
  if (!pill) return;
  pill.textContent = isOnline ? '● Online' : '● Offline';
  pill.classList.toggle('online', isOnline);
  pill.classList.toggle('offline', !isOnline);
}

/**
 * Initializes topbar events, shortcuts (Ctrl+K), and browser online/offline listeners.
 */
export function initTopbar() {
  initTheme();

  registerAction('toggle-theme', () => toggleTheme());
  registerAction('toggle-field-mode', () => toggleModoCampo());

  if (typeof window !== 'undefined') {
    updateConnectivity(navigator.onLine);
    window.addEventListener('online', () => updateConnectivity(true));
    window.addEventListener('offline', () => updateConnectivity(false));

    // Global keyboard shortcut Ctrl + K / Cmd + K for instant global search focus
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  }
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.toggleTheme = toggleTheme;
  window.toggleModoCampo = toggleModoCampo;
}

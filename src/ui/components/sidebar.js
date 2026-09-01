/**
 * OLHO Navigation Sidebar Component
 * Version: 2.0.0
 * Architecture: Responsive Collapsible Sidebar with Farm Switcher & User Monogram
 */

import { getState } from '../../core/state.js';
import { switchActiveFarm } from '../../services/tenant.service.js';
import { registerAction, registerChange } from '../../core/events.js';
import { mostrarToast } from './toast.js';

/**
 * Toggles the sidebar visibility state on mobile viewports.
 * @param {boolean} [force]
 */
export function toggleSidebar(force) {
  if (typeof document === 'undefined') return;
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (!sidebar || !overlay) return;

  const abrir = typeof force === 'boolean' ? force : !sidebar.classList.contains('aberta');
  sidebar.classList.toggle('aberta', abrir);
  overlay.classList.toggle('aberta', abrir);
}

/**
 * Updates the user avatar monogram and name in sidebar footer.
 * @param {Object} profile
 */
export function updateSidebarUserInfo(profile) {
  if (typeof document === 'undefined' || !profile) return;
  const nome = profile.full_name || 'Produtor';
  const ini = (nome.charAt(0) || '?').toUpperCase();

  const avatarEl = document.getElementById('user-avatar-sidebar');
  const nomeEl = document.getElementById('user-nome-sidebar');
  if (avatarEl) avatarEl.textContent = ini;
  if (nomeEl) nomeEl.textContent = nome.split(' ')[0];
}

/**
 * Updates the farm name and populates farm-selector dropdown in sidebar.
 * @param {Object} currentFarm
 * @param {Array<Object>} farmsList
 */
export function updateSidebarFarmInfo(currentFarm, farmsList = []) {
  if (typeof document === 'undefined') return;
  const farmNomeEl = document.getElementById('sidebar-fazenda-nome');
  const selectorWrap = document.getElementById('farm-selector-wrap');
  const selector = document.getElementById('farm-selector');
  const blockedEl = document.getElementById('farm-blocked');

  if (farmNomeEl && currentFarm) {
    farmNomeEl.textContent = currentFarm.name;
  }

  if (selector) {
    selector.replaceChildren(
      ...farmsList.map(f => {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        if (currentFarm && f.id === currentFarm.id) {
          opt.selected = true;
        }
        return opt;
      })
    );
  }

  if (selectorWrap) selectorWrap.hidden = farmsList.length < 2;
  if (blockedEl) blockedEl.hidden = farmsList.length > 0;
}

/**
 * Initializes sidebar action and change listeners.
 */
export function initSidebar() {
  registerAction('toggle-sidebar', () => toggleSidebar());
  registerAction('close-sidebar', () => toggleSidebar(false));

  registerChange('farm-selector', async (event, selectEl) => {
    const farmId = selectEl.value;
    if (!farmId) return;
    try {
      await switchActiveFarm(farmId, true);
    } catch (err) {
      console.error('[Sidebar Error] Failed to switch farm:', err);
      mostrarToast(`⚠️ ${err.message || 'Erro ao trocar de fazenda.'}`);
    }
  });
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.toggleSidebar = toggleSidebar;
}

/**
 * OLHO SPA Client Router
 * Version: 2.1.0
 * Architecture: Hash / View-State Router with Accessible Focus Management & View Error Boundary
 */

import { TELA_META, EVENT_CHANNELS } from './constants.js';
import { getState, setState } from './state.js';
import { emit, on, registerAction } from './events.js';
import { logError, measureRender } from './telemetry.js';

let routeRegistry = new Map();
let currentViewId = 'dashboard';
let routerInitialized = false;

/**
 * Registers route view handler.
 * @param {string} viewId
 * @param {(params?: Record<string, any>) => void} handler
 */
export function registerRoute(viewId, handler) {
  routeRegistry.set(viewId, handler);
}

/**
 * Renders an Error Boundary fallback card into the target view container.
 * @param {string} viewId
 * @param {any} error
 * @param {Record<string, any>} [params={}]
 */
export function renderViewErrorBoundary(viewId, error, params = {}) {
  if (typeof document === 'undefined') return;
  const targetTela = document.getElementById(`tela-${viewId}`);
  if (!targetTela) return;

  // Clear view container
  targetTela.textContent = '';

  const card = document.createElement('div');
  card.className = 'card view-error-boundary';
  card.setAttribute('role', 'alert');
  card.style.maxWidth = '600px';
  card.style.margin = '2rem auto';
  card.style.padding = '2rem';
  card.style.textAlign = 'center';
  card.style.border = '1px solid var(--perigo, #c0392b)';
  card.style.borderRadius = '8px';
  card.style.background = 'var(--creme, #fafaf7)';

  const icon = document.createElement('div');
  icon.style.fontSize = '2.5rem';
  icon.style.marginBottom = '1rem';
  icon.textContent = '⚠️';

  const title = document.createElement('h3');
  title.style.color = 'var(--perigo, #c0392b)';
  title.style.marginBottom = '0.5rem';
  title.textContent = 'Falha no Carregamento da Tela';

  const desc = document.createElement('p');
  desc.style.color = 'var(--cinza, #4a4a45)';
  desc.style.fontSize = '0.9rem';
  desc.style.marginBottom = '1.5rem';
  desc.textContent = error?.message || 'Ocorreu um erro inesperado ao renderizar esta tela.';

  const retryBtn = document.createElement('button');
  retryBtn.className = 'btn btn-primario';
  retryBtn.setAttribute('data-action', 'retry-view');
  retryBtn.setAttribute('data-view', viewId);
  retryBtn.textContent = 'Tentar Novamente';
  retryBtn.addEventListener('click', () => {
    navigate(viewId, params, true);
  });

  card.appendChild(icon);
  card.appendChild(title);
  card.appendChild(desc);
  card.appendChild(retryBtn);

  targetTela.appendChild(card);
}

/**
 * Initializes the client router with registered routes and default screen.
 * @param {Record<string, (params?: Record<string, any>) => void>} [initialRoutes={}]
 * @param {string} [defaultRoute='dashboard']
 */
export function initRouter(initialRoutes = {}, defaultRoute = 'dashboard') {
  if (routerInitialized) return;
  routerInitialized = true;

  Object.entries(initialRoutes).forEach(([id, fn]) => registerRoute(id, fn));

  // Register retry-view action for error boundary
  registerAction('retry-view', (e, btn) => {
    const targetView = btn?.dataset?.view || currentViewId;
    navigate(targetView, {}, true);
  });

  // Listen to navigation events from EventBus
  on(EVENT_CHANNELS.NAVIGATE_VIEW, ({ viewId, params }) => {
    navigate(viewId, params);
  });

  // Handle browser back/forward buttons
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      const targetView = hash && (routeRegistry.has(hash) || document.getElementById(`tela-${hash}`))
        ? hash
        : defaultRoute;
      navigate(targetView, {}, true);
    });
  }
}

/**
 * Navigates to target screen, updating active DOM views, navigation items, and topbar.
 * 
 * @param {string} viewId - ID of view (e.g. 'dashboard', 'lancar-nf', 'rebanho')
 * @param {Record<string, any>} [params={}] - Route parameters
 * @param {boolean} [silentHistory=false] - Whether to suppress pushState
 */
export function navigate(viewId, params = {}, silentHistory = false) {
  if (!viewId) return;

  const validViewId = routeRegistry.has(viewId) || (typeof document !== 'undefined' && document.getElementById(`tela-${viewId}`))
    ? viewId
    : 'dashboard';

  currentViewId = validViewId;

  // Update State Store
  setState(prev => ({
    system: {
      ...prev.system,
      activeView: validViewId
    }
  }), 'NAVIGATE');

  if (typeof document !== 'undefined') {
    // 1. Toggle screen visibility
    document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
    const targetTela = document.getElementById(`tela-${validViewId}`);
    if (targetTela) {
      targetTela.classList.add('ativa');
    }

    // 2. Toggle active nav sidebar item
    document.querySelectorAll('.nav-item').forEach(n => {
      const isMatch = n.dataset.tela === validViewId || n.dataset.nav === validViewId;
      n.classList.toggle('ativo', isMatch);
    });

    // 3. Update topbar titles
    const meta = TELA_META[validViewId] || { titulo: 'OLHO', sub: 'Gestão Rural' };
    const tituloEl = document.getElementById('topbar-titulo');
    const subEl = document.getElementById('topbar-sub');
    if (tituloEl) tituloEl.textContent = meta.titulo;
    if (subEl) subEl.textContent = meta.sub;

    // 4. Close mobile sidebar if open
    if (typeof window !== 'undefined' && window.innerWidth <= 900) {
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      if (sidebar) sidebar.classList.remove('aberta');
      if (overlay) overlay.classList.remove('aberta');
    }

    // 5. Update localStorage preference
    try {
      localStorage.setItem('olho_ultima_tela', validViewId);
    } catch (_) {}

    // 6. Update URL hash
    if (!silentHistory && typeof window !== 'undefined' && window.history?.pushState) {
      const currentHash = window.location.hash.replace(/^#\/?/, '');
      if (currentHash !== validViewId) {
        window.history.pushState({ viewId: validViewId }, '', `#${validViewId}`);
      }
    }
  }

  // 7. Invoke view mount handler with Error Boundary & Performance Telemetry
  const handler = routeRegistry.get(validViewId);
  if (typeof handler === 'function') {
    try {
      measureRender(`view:${validViewId}`, () => handler(params));
    } catch (err) {
      logError('VIEW_ERROR_BOUNDARY', `Falha ao executar renderizador da tela '${validViewId}': ${err.message}`, err, {
        viewId: validViewId,
        params
      });
      renderViewErrorBoundary(validViewId, err, params);
    }
  }
}

/**
 * Returns the currently active screen ID.
 * @returns {string}
 */
export function getCurrentView() {
  return currentViewId;
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.navegarPara = (tela) => navigate(tela);
}

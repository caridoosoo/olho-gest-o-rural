/**
 * OLHO SPA Main Application Bootstrap Entry Point
 * Version: 2.0.0
 * Architecture: ES Module Bootstrap, Dependency Composition & Reactive Lifecycle Engine
 */

// Core Modules
import { getState, setState, resetState } from './core/state.js';
import { on, initEventDelegation, registerAction, EVENT_CHANNELS } from './core/events.js';
import { initRouter, navigate, getCurrentView } from './core/router.js';
import { initTelemetry } from './core/telemetry.js';

// Domain Services
import { getSupabaseClient, validateRuntimeConfig } from './services/supabase.service.js';
import {
  getCurrentSession,
  getUserProfile,
  setupAuthStateListener,
  setupVisibilityListener,
  signOut
} from './services/auth.service.js';
import {
  ensureMyTenant,
  listUserFarms,
  switchActiveFarm
} from './services/tenant.service.js';
import {
  loadCategoriesAndCustomItems,
  loadFinancialLedger
} from './services/finance.service.js';
import { loadDocuments } from './services/documents.service.js';
import { loadHerd } from './services/herd.service.js';
import { carregarClima } from './ui/views/clima.view.js';

// UI Components
import { initToast, mostrarToast } from './ui/components/toast.js';
import { initModalManager, abrirModal, fecharModal } from './ui/components/modal.js';
import { initSidebar, updateSidebarUserInfo, updateSidebarFarmInfo } from './ui/components/sidebar.js';
import { initTopbar } from './ui/components/topbar.js';
import { initGlobalSearch } from './ui/components/search.js';

// UI Views
import { initAuthView, alternarTab, mensagemAuth } from './ui/views/auth.view.js';
import { initDashboardView, renderDashboard } from './ui/views/dashboard.view.js';
import { initLancarNfView, preencherSelectCategorias } from './ui/views/lancar-nf.view.js';
import { initCategoriasView, renderCategorias } from './ui/views/categorias.view.js';
import {
  initItensManuaisView,
  preencherSelectCategoriasItemManual,
  atualizarItensExistentes,
  renderizarTodosItensCustom
} from './ui/views/itens-manuais.view.js';
import { initRelatoriosView, gerarRelatorio } from './ui/views/relatorios.view.js';
import { initGraficosView, renderizarGraficos, destroyCharts } from './ui/views/graficos.view.js';
import { initClimaView } from './ui/views/clima.view.js';
import { initLocalizacaoView, preencherDadosFazenda } from './ui/views/localizacao.view.js';
import { initDocumentosView, renderizarDocumentos, abrirModalDoc } from './ui/views/documentos.view.js';
import { initRebanhoView, renderizarRebanho, abrirModalAnimal } from './ui/views/rebanho.view.js';
import { initPerfilView, preencherPerfil } from './ui/views/perfil.view.js';
import { initSmartMapView, renderSmartMapView } from './ui/views/smart-map.view.js';
import { initTimelineView, renderTimelineView } from './ui/views/timeline.view.js';
import { initIntelligenceView, renderIntelligenceView } from './ui/views/intelligence.view.js';
import { initAttentionCenter } from './ui/components/attention-center.js';

let isRecoveryMode = false;
let farmLoadToken = 0;

/**
 * Hydrates all domain data for the active farm.
 * @param {string} farmId
 */
export async function carregarDadosFazenda(farmId) {
  if (!farmId) return;
  const currentToken = ++farmLoadToken;

  try {
    // Parallel data hydration across financial, custom items, herd, and documents
    await Promise.all([
      loadCategoriesAndCustomItems(farmId),
      loadFinancialLedger(farmId),
      loadHerd(farmId),
      loadDocuments(farmId)
    ]);

    if (currentToken !== farmLoadToken) return;

    preencherDadosFazenda();
    preencherSelectCategorias();
    preencherSelectCategoriasItemManual();
    preencherPerfil();

    // Re-render active view
    const current = getCurrentView();
    if (current === 'dashboard') renderDashboard();
    else if (current === 'categorias') renderCategorias();
    else if (current === 'itens-manuais') {
      atualizarItensExistentes();
      renderizarTodosItensCustom();
    } else if (current === 'relatorios') gerarRelatorio();
    else if (current === 'graficos') renderizarGraficos();
    else if (current === 'clima') carregarClima();
    else if (current === 'localizacao') preencherDadosFazenda();
    else if (current === 'smart-map') renderSmartMapView();
    else if (current === 'timeline') renderTimelineView();
    else if (current === 'copilot') renderIntelligenceView();
    else if (current === 'documentos') renderizarDocumentos();
    else if (current === 'rebanho') renderizarRebanho();
  } catch (err) {
    console.error('[App] Failed to load farm data:', err);
    mostrarToast('⚠️ Erro ao sincronizar dados da fazenda.');
  }
}

export function mostrarHome() {
  resetState();
  destroyCharts();
  
  if (typeof document !== 'undefined') {
    const appEl = document.getElementById('app');
    const loginEl = document.getElementById('tela-login');
    const homeEl = document.getElementById('tela-home');
    if (appEl) appEl.style.display = 'none';
    if (loginEl) loginEl.style.display = 'none';
    if (homeEl) homeEl.style.display = 'block';
  }
}

/**
 * Switches UI to authentication mode.
 * @param {string} [msg='']
 */
export function mostrarLogin(msg = '') {
  resetState();
  destroyCharts();

  if (typeof document !== 'undefined') {
    const appEl = document.getElementById('app');
    const loginEl = document.getElementById('tela-login');
    const homeEl = document.getElementById('tela-home');
    if (appEl) appEl.style.display = 'none';
    if (homeEl) homeEl.style.display = 'none';
    if (loginEl) loginEl.style.display = 'flex';

    if (isRecoveryMode) {
      alternarTab('nova-senha');
    } else {
      alternarTab('login');
    }

    if (msg) {
      mensagemAuth('erro-login', msg);
    }
  }
}

/**
 * Initiates an authenticated user session, loading profile and tenant farms.
 * @param {any} user
 */
export async function iniciarSessao(user) {
  if (!user?.id || !user?.email) {
    mostrarLogin();
    return;
  }

  try {
    // 1. Guarantee multi-tenant setup in Postgres
    await ensureMyTenant();

    // 2. Fetch Profile & Farms
    const [profile, farms] = await Promise.all([
      getUserProfile(user.id).catch(() => ({ id: user.id, full_name: user.email.split('@')[0], cpf_cnpj: '', phone: '' })),
      listUserFarms()
    ]);

    setState(prev => ({
      auth: {
        ...prev.auth,
        user,
        profile,
        isAuthenticated: true,
        isRecoveryMode: false
      },
      tenant: {
        ...prev.tenant,
        farms
      }
    }), 'INIT_SESSION_SUCCESS');

    // 3. Switch to Main App Shell
    if (typeof document !== 'undefined') {
      const loginEl = document.getElementById('tela-login');
      const homeEl = document.getElementById('tela-home');
      const appEl = document.getElementById('app');
      if (loginEl) loginEl.style.display = 'none';
      if (homeEl) homeEl.style.display = 'none';
      if (appEl) appEl.style.display = 'block';
    }

    updateSidebarUserInfo(profile);

    if (!farms || !farms.length) {
      updateSidebarFarmInfo(null, []);
      mostrarToast('⚠️ Nenhuma fazenda encontrada para este usuário.');
      return;
    }

    // 4. Select Preferred or Default Farm
    let preferredFarmId = null;
    try {
      preferredFarmId = localStorage.getItem('olho_active_farm_id');
    } catch (_) {}

    const targetFarm = farms.find(f => f.id === preferredFarmId) || farms[0];
    await switchActiveFarm(targetFarm.id, false);

    // 5. Navigate to initial or saved view
    let targetView = 'dashboard';
    try {
      const savedView = localStorage.getItem('olho_ultima_tela');
      if (savedView && document.getElementById(`tela-${savedView}`)) {
        targetView = savedView;
      }
    } catch (_) {}

    navigate(targetView, {}, true);
  } catch (err) {
    console.error('[App] Failed to initialize user session:', err);
    mostrarHome(); // default to home if fail
  }
}

/**
 * Handles fatal configuration failure.
 */
export function falharConfiguracao() {
  mostrarHome();
  if (typeof document !== 'undefined') {
    const errorEl = document.getElementById('auth-config-error');
    if (errorEl) {
      errorEl.textContent = 'A autenticação ainda não foi configurada. Verifique config.js e as variáveis de ambiente.';
      errorEl.style.display = 'block';
    }
    document.querySelectorAll('#tela-login button, #tela-login input').forEach(e => {
      e.disabled = true;
    });
  }
}

/**
 * Main application initialization sequence.
 */
export async function bootstrapApp() {
  // 0. Initialize Telemetry & Global Error Traps
  initTelemetry();

  // 1. Initialize UI Managers & Components
  initToast();
  initModalManager();
  initSidebar();
  initTopbar();
  initGlobalSearch();
  initAttentionCenter();

  // 2. Initialize View Controllers
  initAuthView();
  initDashboardView();
  initLancarNfView();
  initCategoriasView();
  initItensManuaisView();
  initRelatoriosView();
  initGraficosView();
  initClimaView();
  initLocalizacaoView();
  initSmartMapView();
  initTimelineView();
  initIntelligenceView();
  initDocumentosView();
  initRebanhoView();
  initPerfilView();

  // 3. Register Actions
  registerAction('logout', () => signOut('global'));
  registerAction('abrir-modal-doc', () => abrirModalDoc());
  registerAction('abrir-modal-animal', () => abrirModalAnimal());

  // Home Page Buttons
  if (typeof document !== 'undefined') {
    document.getElementById('btn-login-home')?.addEventListener('click', () => mostrarLogin());
    document.getElementById('btn-start-now')?.addEventListener('click', () => mostrarLogin());
  }

  // 4. Initialize Event Delegation on Document
  initEventDelegation(document);

  // 5. Initialize Router Views Map
  initRouter({
    dashboard: () => renderDashboard(),
    'lancar-nf': () => preencherSelectCategorias(),
    categorias: () => renderCategorias(),
    'itens-manuais': () => {
      preencherSelectCategoriasItemManual();
      atualizarItensExistentes();
      renderizarTodosItensCustom();
    },
    relatorios: () => gerarRelatorio(),
    graficos: () => setTimeout(() => renderizarGraficos(), 60),
    clima: () => carregarClima(),
    localizacao: () => preencherDadosFazenda(),
    'smart-map': () => renderSmartMapView(),
    timeline: () => renderTimelineView(),
    copilot: () => renderIntelligenceView(),
    documentos: () => renderizarDocumentos(),
    rebanho: () => renderizarRebanho(),
    perfil: () => preencherPerfil()
  }, 'dashboard');

  // 6. Listen to Farm Change Events
  on(EVENT_CHANNELS.FARM_CHANGED, async ({ farmId, farm, notify }) => {
    updateSidebarFarmInfo(farm, getState().tenant.farms);
    await carregarDadosFazenda(farmId);
    if (notify) {
      mostrarToast(`✅ Fazenda ativa: ${farm.name}`);
    }
  });

  // 7. Verify Runtime Configuration
  const { valid } = validateRuntimeConfig();
  if (!valid || !window.supabase?.createClient) {
    falharConfiguracao();
    return;
  }

  // 8. Setup Auth Lifecycle & Listeners
  try {
    setupAuthStateListener((evento, sessao) => {
      setTimeout(() => {
        if (evento === 'PASSWORD_RECOVERY') {
          isRecoveryMode = true;
          mostrarLogin();
          alternarTab('nova-senha');
          return;
        }
        if (evento === 'SIGNED_OUT') {
          isRecoveryMode = false;
          mostrarHome();
          return;
        }
        if (sessao?.user && !isRecoveryMode) {
          iniciarSessao(sessao.user);
        }
      }, 0);
    });

    setupVisibilityListener(() => {
      mostrarLogin('Sua sessão expirou. Entre novamente.');
    });

    // Check Existing Session
    const { user } = await getCurrentSession();
    if (user && !isRecoveryMode) {
      await iniciarSessao(user);
    } else {
      mostrarHome();
    }
  } catch (err) {
    console.error('[App] Session check error:', err);
    mostrarHome();
  }
}

// Auto-boot when loaded in browser
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    bootstrapApp();
  });
}

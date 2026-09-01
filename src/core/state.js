/**
 * OLHO Central Reactive State Store
 * Version: 2.0.0
 * Architecture: Immutable State Container with Pub/Sub Notifications
 */

export function createInitialState() {
  return {
    auth: {
      user: null,
      profile: null,
      isAuthenticated: false,
      isRecoveryMode: false
    },
    tenant: {
      activeFarmId: null,
      activeOrganizationId: null,
      activeRole: null,
      farms: [],
      currentFarm: null,
      farmLoadToken: 0,
      isLoading: false
    },
    finance: {
      entries: [],
      categories: [],
      customItems: {}, // UI Category ID -> Array of custom items
      categoryIds: {}, // UI ID ('1'-'27') -> Supabase UUID
      itemIds: {},     // `${catUiId}:${name}` -> Supabase UUID
      relatorioAtual: []
    },
    herd: {
      animals: [],
      metrics: {
        totalActive: 0,
        matrizes: 0,
        bulls: 0,
        calves: 0
      }
    },
    documents: {
      records: []
    },
    weather: {
      telemetry: null,
      lastFetched: null,
      isLoading: false,
      error: null
    },
    system: {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      activeView: 'dashboard',
      theme: 'light'
    }
  };
}

let state = createInitialState();
const listeners = new Set();

/**
 * Returns current snapshot of application state.
 * @returns {typeof state}
 */
export function getState() {
  return state;
}

/**
 * Updates application state and notifies all subscribed listeners.
 * 
 * @param {Partial<typeof state> | ((prevState: typeof state) => Partial<typeof state>)} updater
 * @param {string} [action='SET_STATE']
 */
export function setState(updater, action = 'SET_STATE') {
  const previousState = state;
  const partial = typeof updater === 'function' ? updater(state) : updater;

  state = {
    ...state,
    ...partial,
    auth: { ...state.auth, ...(partial?.auth || {}) },
    tenant: { ...state.tenant, ...(partial?.tenant || {}) },
    finance: { ...state.finance, ...(partial?.finance || {}) },
    herd: { ...state.herd, ...(partial?.herd || {}) },
    documents: { ...state.documents, ...(partial?.documents || {}) },
    weather: { ...state.weather, ...(partial?.weather || {}) },
    system: { ...state.system, ...(partial?.system || {}) }
  };

  listeners.forEach(fn => {
    try {
      fn(state, previousState, action);
    } catch (err) {
      console.error(`[State Error] Exception in state listener during action '${action}':`, err);
    }
  });

  return state;
}

/**
 * Subscribes a listener function to state changes.
 * 
 * @param {(state: typeof state, prevState: typeof state, action: string) => void} listener
 * @returns {() => void} Unsubscribe function
 */
export function subscribe(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Resets the store back to clean initial state (e.g. upon user sign-out).
 */
export function resetState() {
  state = createInitialState();
  listeners.forEach(fn => {
    try {
      fn(state, null, 'RESET_STATE');
    } catch (err) {
      console.error('[State Error] Exception in reset listener:', err);
    }
  });
  return state;
}

/**
 * Clears data associated with the active farm when switching or logging out.
 */
export function clearFarmData() {
  return setState(prev => ({
    tenant: {
      ...prev.tenant,
      farmLoadToken: prev.tenant.farmLoadToken + 1
    },
    finance: {
      ...prev.finance,
      entries: [],
      customItems: {},
      categoryIds: {},
      itemIds: {},
      relatorioAtual: []
    },
    herd: {
      animals: [],
      metrics: { totalActive: 0, matrizes: 0, bulls: 0, calves: 0 }
    },
    documents: {
      records: []
    }
  }), 'CLEAR_FARM_DATA');
}

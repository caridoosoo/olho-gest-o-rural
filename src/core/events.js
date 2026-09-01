/**
 * OLHO Central Event Bus & Declarative DOM Event Delegation
 * Version: 2.0.0
 * Architecture: Decoupled Pub/Sub Broker + Global Delegation (Zero Inline Attributes)
 */

import { EVENT_CHANNELS } from './constants.js';
export { EVENT_CHANNELS };

class EventBus {
  constructor() {
    this.handlers = new Map();
  }

  /**
   * Registers a listener for an event channel.
   * @param {string} event
   * @param {(payload: any) => void} handler
   * @returns {() => void} Unsubscribe function
   */
  on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event).add(handler);
    return () => this.off(event, handler);
  }

  /**
   * Unregisters a listener from an event channel.
   * @param {string} event
   * @param {(payload: any) => void} handler
   */
  off(event, handler) {
    const set = this.handlers.get(event);
    if (set) {
      set.delete(handler);
      if (set.size === 0) {
        this.handlers.delete(event);
      }
    }
  }

  /**
   * Emits a payload to all listeners of an event channel.
   * @param {string} event
   * @param {any} [payload]
   */
  emit(event, payload) {
    const set = this.handlers.get(event);
    if (!set || set.size === 0) return;
    set.forEach(fn => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[EventBus Error] Exception in handler for channel '${event}':`, err);
      }
    });
  }

  /**
   * Registers a one-time listener that auto-unsubscribes after first trigger.
   * @param {string} event
   * @param {(payload: any) => void} handler
   * @returns {() => void}
   */
  once(event, handler) {
    const unsubscribe = this.on(event, payload => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  /**
   * Clears all registered handlers across all channels.
   */
  clear() {
    this.handlers.clear();
  }
}

export const eventBus = new EventBus();
export const on = (e, h) => eventBus.on(e, h);
export const off = (e, h) => eventBus.off(e, h);
export const emit = (e, p) => eventBus.emit(e, p);
export const once = (e, h) => eventBus.once(e, h);

// ============================================================
// DECLARATIVE DOM DELEGATION REGISTRY
// ============================================================
const actionHandlers = new Map();
const submitHandlers = new Map();
const changeHandlers = new Map();
const inputHandlers = new Map();

/**
 * Registers an action handler for elements with `data-action="name"`.
 * @param {string} name
 * @param {(event: MouseEvent, target: HTMLElement) => void} handler
 */
export function registerAction(name, handler) {
  actionHandlers.set(name, handler);
}

/**
 * Registers a submit handler for forms with `data-submit="name"` or `id="name"`.
 * @param {string} name
 * @param {(event: SubmitEvent, form: HTMLFormElement) => void} handler
 */
export function registerSubmit(name, handler) {
  submitHandlers.set(name, handler);
}

/**
 * Registers a change handler for inputs/selects with `data-change="name"` or `id="name"`.
 * @param {string} name
 * @param {(event: Event, element: HTMLElement) => void} handler
 */
export function registerChange(name, handler) {
  changeHandlers.set(name, handler);
}

/**
 * Registers an input handler for text inputs with `data-input="name"` or `id="name"`.
 * @param {string} name
 * @param {(event: InputEvent, element: HTMLInputElement) => void} handler
 */
export function registerInput(name, handler) {
  inputHandlers.set(name, handler);
}

let delegationInitialized = false;

/**
 * Initializes global event delegation on root element, eliminating inline handlers.
 * @param {HTMLElement|Document} [root=document]
 */
export function initEventDelegation(root = typeof document !== 'undefined' ? document : null) {
  if (!root || delegationInitialized) return;
  delegationInitialized = true;

  // 1. Click delegation
  root.addEventListener('click', (event) => {
    // Navigation items
    const navEl = event.target.closest?.('[data-nav]');
    if (navEl) {
      event.preventDefault();
      const targetScreen = navEl.dataset.nav;
      emit(EVENT_CHANNELS.NAVIGATE_VIEW, { viewId: targetScreen });
      return;
    }

    // Action items
    const actionEl = event.target.closest?.('[data-action]');
    if (actionEl) {
      const actionName = actionEl.dataset.action;
      const handler = actionHandlers.get(actionName);
      if (typeof handler === 'function') {
        handler(event, actionEl);
      }
      return;
    }

    // Password visibility toggle
    const togglePassEl = event.target.closest?.('[data-toggle-password]');
    if (togglePassEl) {
      event.preventDefault();
      const targetInputId = togglePassEl.dataset.togglePassword;
      const input = document.getElementById(targetInputId);
      if (input) {
        const isVisible = input.type === 'text';
        input.type = isVisible ? 'password' : 'text';
        togglePassEl.setAttribute('aria-label', isVisible ? 'Mostrar senha' : 'Ocultar senha');
      }
      return;
    }

    // Auth tab switcher
    const authTabEl = event.target.closest?.('[data-auth-tab]');
    if (authTabEl) {
      event.preventDefault();
      const tabName = authTabEl.dataset.authTab;
      const handler = actionHandlers.get('switch-auth-tab');
      if (typeof handler === 'function') {
        handler(event, authTabEl, tabName);
      }
      return;
    }

    // Category accordion toggle
    const accordionEl = event.target.closest?.('[data-accordion]');
    if (accordionEl) {
      event.preventDefault();
      const targetId = accordionEl.dataset.accordion;
      const bodyEl = document.getElementById(targetId);
      if (bodyEl) {
        bodyEl.classList.toggle('aberta');
      }
      return;
    }
  });

  // 2. Submit delegation
  root.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const submitKey = form.dataset.submit || form.id;
    const handler = submitHandlers.get(submitKey);
    if (typeof handler === 'function') {
      event.preventDefault();
      handler(event, form);
    }
  });

  // 3. Change delegation
  root.addEventListener('change', (event) => {
    const el = event.target;
    if (!el || !el.getAttribute) return;
    const changeKey = el.dataset.change || el.id;
    const handler = changeHandlers.get(changeKey);
    if (typeof handler === 'function') {
      handler(event, el);
    }
  });

  // 4. Input delegation
  root.addEventListener('input', (event) => {
    const el = event.target;
    if (!el || !el.getAttribute) return;
    const inputKey = el.dataset.input || el.id;
    const handler = inputHandlers.get(inputKey);
    if (typeof handler === 'function') {
      handler(event, el);
    }
  });
}

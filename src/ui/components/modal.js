/**
 * OLHO Accessible Modal Dialog Manager
 * Version: 2.1.0
 * Architecture: WCAG 2.1 AA Focus-Trapped Modal Dialog Overlay
 */

const FOCUSABLE_SELECTORS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

let lastActiveElement = null;

/**
 * Returns all currently visible focusable elements inside a container.
 * @param {HTMLElement} container
 * @returns {HTMLElement[]}
 */
export function getFocusableElements(container) {
  if (!container || typeof container.querySelectorAll !== 'function') return [];
  const elements = Array.from(container.querySelectorAll(FOCUSABLE_SELECTORS));
  return elements.filter((el) => {
    if (el.disabled || el.getAttribute('aria-hidden') === 'true') return false;
    // Check basic visibility if DOM layout engine is present
    if (typeof el.offsetWidth === 'number' && typeof el.offsetHeight === 'number') {
      if (el.offsetWidth === 0 && el.offsetHeight === 0 && el.offsetParent === null) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Opens a modal dialog by its container ID.
 * @param {string} modalId - e.g. 'modal-doc', 'modal-animal'
 */
export function abrirModal(modalId) {
  if (typeof document === 'undefined') return;
  const modalEl = document.getElementById(modalId);
  if (!modalEl) return;

  lastActiveElement = document.activeElement;
  modalEl.classList.add('aberto');
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.removeAttribute('aria-hidden');

  // Focus the first focusable input or button inside the modal
  const focusable = getFocusableElements(modalEl);
  if (focusable.length) {
    setTimeout(() => {
      focusable[0].focus();
    }, 50);
  }
}

/**
 * Closes an open modal dialog by its container ID.
 * @param {string} modalId
 */
export function fecharModal(modalId) {
  if (typeof document === 'undefined') return;
  const modalEl = document.getElementById(modalId);
  if (modalEl) {
    modalEl.classList.remove('aberto');
    modalEl.setAttribute('aria-hidden', 'true');
  }

  if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
    try {
      lastActiveElement.focus();
    } catch {
      // Ignore if triggering element was unmounted
    }
    lastActiveElement = null;
  }
}

/**
 * Handles Tab and Shift+Tab focus trap inside active modals.
 * @param {KeyboardEvent} e
 */
function handleFocusTrap(e) {
  if (e.key !== 'Tab') return;

  const openModal = document.querySelector('.modal-overlay.aberto');
  if (!openModal) return;

  const focusable = getFocusableElements(openModal);
  if (focusable.length === 0) {
    e.preventDefault();
    return;
  }

  const firstEl = focusable[0];
  const lastEl = focusable[focusable.length - 1];

  if (e.shiftKey) {
    // Shift + Tab: if focus is on first element, wrap to last
    if (document.activeElement === firstEl || !openModal.contains(document.activeElement)) {
      e.preventDefault();
      lastEl.focus();
    }
  } else {
    // Tab: if focus is on last element, wrap to first
    if (document.activeElement === lastEl || !openModal.contains(document.activeElement)) {
      e.preventDefault();
      firstEl.focus();
    }
  }
}

/**
 * Initializes modal keyboard handlers and backdrop click dismissals.
 */
export function initModalManager() {
  if (typeof document === 'undefined') return;

  // ESC key closes active modal, TAB traps focus
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal-overlay.aberto');
      if (openModal) {
        fecharModal(openModal.id);
      }
    } else if (e.key === 'Tab') {
      handleFocusTrap(e);
    }
  });

  // Backdrop click dismiss
  document.addEventListener('click', (e) => {
    if (e.target?.classList?.contains('modal-overlay') && e.target?.classList?.contains('aberto')) {
      fecharModal(e.target.id);
    }
  });
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.abrirModal = abrirModal;
  window.fecharModal = fecharModal;
  window.initModalManager = initModalManager;
}

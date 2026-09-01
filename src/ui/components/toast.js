/**
 * OLHO Notification Toast Component
 * Version: 2.0.0
 * Architecture: Accessible Transient Notification Banner
 */

import { on, EVENT_CHANNELS } from '../../core/events.js';

let toastTimeout = null;

/**
 * Displays a toast notification on the screen.
 * 
 * @param {string} msg - Message text to display
 * @param {'info'|'success'|'warning'|'error'} [tipo='info']
 * @param {number} [duration=3000] - Duration in ms before auto-dismiss
 */
export function mostrarToast(msg, tipo = 'info', duration = 3000) {
  if (typeof document === 'undefined') return;
  const t = document.getElementById('toast');
  if (!t) return;

  if (toastTimeout) {
    clearTimeout(toastTimeout);
    toastTimeout = null;
  }

  t.textContent = msg;
  t.classList.add('visivel');

  toastTimeout = setTimeout(() => {
    t.classList.remove('visivel');
    toastTimeout = null;
  }, duration);
}

/**
 * Initializes toast component and attaches to EventBus `TOAST_NOTIFY`.
 */
export function initToast() {
  on(EVENT_CHANNELS.TOAST_NOTIFY, ({ message, type, duration }) => {
    mostrarToast(message, type, duration);
  });
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.mostrarToast = mostrarToast;
}

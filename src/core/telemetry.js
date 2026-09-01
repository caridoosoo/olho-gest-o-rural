/**
 * OLHO Telemetry & Observability Engine
 * Version: 2.1.0
 * Architecture: Structured Logging, 50-Event Error Ring Buffer, Global Error Trapping & Performance Profiling
 */

import { getState } from './state.js';
import { emit, EVENT_CHANNELS } from './events.js';
import { mostrarToast } from '../ui/components/toast.js';

export const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  CRITICAL: 4
};

export const MAX_TELEMETRY_BUFFER_SIZE = 50;

let currentLogLevel = LOG_LEVELS.DEBUG;
let telemetryBuffer = [];
let isTelemetryInitialized = false;
const activeTimers = new Map();

/**
 * Normalizes error objects into structured serializable format.
 * @param {any} error
 * @returns {{ message: string, stack?: string, name?: string }}
 */
function serializeError(error) {
  if (!error) return null;
  if (error instanceof Error) {
    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      stack: error.stack || null
    };
  }
  if (typeof error === 'object') {
    let msg = error.message;
    if (!msg) {
      try {
        msg = JSON.stringify(error);
      } catch (_) {
        msg = '[Circular or Non-Serializable Object]';
      }
    }
    return {
      name: error.name || 'CustomError',
      message: String(msg || ''),
      stack: error.stack || null
    };
  }
  return {
    name: 'PrimitiveError',
    message: String(error),
    stack: null
  };
}

/**
 * Records a structured event into the ring buffer and console stream.
 * 
 * @param {'DEBUG'|'INFO'|'WARN'|'ERROR'|'CRITICAL'} level
 * @param {string} category - Subsystem (e.g. 'ROUTER', 'AUTH', 'PERF', 'UNHANDLED_ERROR')
 * @param {string} message - Descriptive event message
 * @param {Record<string, any>} [context={}] - Diagnostic metadata
 * @param {any} [error=null] - Optional error object
 * @returns {Record<string, any>} Formatted telemetry event
 */
export function recordTelemetry(level, category, message, context = {}, error = null) {
  const levelPriority = LOG_LEVELS[level] !== undefined ? LOG_LEVELS[level] : LOG_LEVELS.INFO;
  const timestamp = new Date().toISOString();
  const timestampMs = Date.now();
  const eventId = `evt_${timestampMs}_${Math.random().toString(36).substring(2, 7)}`;

  let activeFarmId = null;
  let activeView = null;
  try {
    const state = getState();
    activeFarmId = state?.tenant?.activeFarmId || null;
    activeView = state?.system?.activeView || null;
  } catch (_) {}

  const telemetryEvent = {
    id: eventId,
    timestamp,
    timestampMs,
    level,
    category: category || 'GENERAL',
    message: String(message || ''),
    context: {
      ...context,
      activeFarmId,
      activeView
    },
    error: serializeError(error)
  };

  // Ring Buffer management: maintain maximum 50 events
  telemetryBuffer.push(telemetryEvent);
  if (telemetryBuffer.length > MAX_TELEMETRY_BUFFER_SIZE) {
    telemetryBuffer.splice(0, telemetryBuffer.length - MAX_TELEMETRY_BUFFER_SIZE);
  }

  // Console output according to log level threshold
  if (levelPriority >= currentLogLevel) {
    const formattedPrefix = `[OLHO ${level}][${category}] ${message}`;
    if (level === 'CRITICAL' || level === 'ERROR') {
      console.error(formattedPrefix, telemetryEvent.context, error || '');
    } else if (level === 'WARN') {
      console.warn(formattedPrefix, telemetryEvent.context);
    } else if (level === 'INFO') {
      console.info(formattedPrefix, telemetryEvent.context);
    } else {
      console.debug(formattedPrefix, telemetryEvent.context);
    }
  }

  // Emit on EventBus if initialized
  try {
    emit('telemetry:event', telemetryEvent);
  } catch (_) {}

  return telemetryEvent;
}

/**
 * Structured Logging Shortcuts
 */
export function logDebug(category, message, context = {}) {
  return recordTelemetry('DEBUG', category, message, context);
}

export function logInfo(category, message, context = {}) {
  return recordTelemetry('INFO', category, message, context);
}

export function logWarn(category, message, context = {}) {
  return recordTelemetry('WARN', category, message, context);
}

export function logError(category, message, error = null, context = {}) {
  return recordTelemetry('ERROR', category, message, context, error);
}

export function logCritical(category, message, error = null, context = {}) {
  return recordTelemetry('CRITICAL', category, message, context, error);
}

/**
 * Returns a shallow copy of the last 50 telemetry events.
 * @returns {Array<Record<string, any>>}
 */
export function getTelemetryBuffer() {
  return [...telemetryBuffer];
}

/**
 * Clears the telemetry error ring buffer.
 */
export function clearTelemetryBuffer() {
  telemetryBuffer = [];
}

/**
 * Sets minimum logging priority threshold.
 * @param {'DEBUG'|'INFO'|'WARN'|'ERROR'|'CRITICAL'} level
 */
export function setLogLevel(level) {
  if (LOG_LEVELS[level] !== undefined) {
    currentLogLevel = LOG_LEVELS[level];
  }
}

/**
 * Exports complete diagnostic telemetry payload as a formatted JSON string.
 * @param {'json'} [format='json']
 * @returns {string}
 */
export function exportTelemetryLogs(format = 'json') {
  let appStateSnapshot = {};
  try {
    const state = getState();
    appStateSnapshot = {
      isAuthenticated: state?.auth?.isAuthenticated || false,
      activeFarmId: state?.tenant?.activeFarmId || null,
      activeRole: state?.tenant?.activeRole || null,
      activeView: state?.system?.activeView || null,
      totalEntries: state?.finance?.entries?.length || 0,
      totalAnimals: state?.herd?.animals?.length || 0,
      totalDocuments: state?.documents?.records?.length || 0
    };
  } catch (_) {}

  const payload = {
    schemaVersion: '2.0.0',
    exportedAt: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node.js/Headless',
    url: typeof window !== 'undefined' ? window.location?.href : 'local://olho',
    appState: appStateSnapshot,
    bufferSize: telemetryBuffer.length,
    events: getTelemetryBuffer()
  };

  const seen = new WeakSet();
  return JSON.stringify(
    payload,
    (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) return '[Circular]';
        seen.add(value);
      }
      return value;
    },
    2
  );
}

/**
 * Starts a performance timer for measuring execution durations.
 * @param {string} name
 * @returns {number} Start timestamp in ms
 */
export function startTimer(name) {
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  activeTimers.set(name, now);
  return now;
}

/**
 * Concludes a performance timer and returns elapsed time in milliseconds.
 * @param {string} name
 * @returns {number} Elapsed ms
 */
export function endTimer(name) {
  const startTime = activeTimers.get(name);
  if (startTime == null) return 0;
  activeTimers.delete(name);

  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const elapsedMs = Math.round((now - startTime) * 100) / 100;

  logDebug('PERF_TIMER', `Timer '${name}' finalizado em ${elapsedMs}ms`, { timerName: name, elapsedMs });
  return elapsedMs;
}

/**
 * Measures synchronous or asynchronous component render time (MED-05).
 * 
 * @param {string} componentName
 * @param {Function} renderFn
 * @returns {any} Result of renderFn()
 */
export function measureRender(componentName, renderFn) {
  const timerName = `render:${componentName}`;
  startTimer(timerName);

  try {
    const result = renderFn();

    // Support async render functions
    if (result && typeof result.then === 'function') {
      return result.then((asyncRes) => {
        const duration = endTimer(timerName);
        logInfo('PERF_RENDER', `Componente '${componentName}' renderizado em ${duration}ms`, {
          component: componentName,
          durationMs: duration
        });
        return asyncRes;
      }).catch((err) => {
        const duration = endTimer(timerName);
        logError('PERF_RENDER', `Falha na renderização assíncrona de '${componentName}' (${duration}ms)`, err, {
          component: componentName,
          durationMs: duration
        });
        throw err;
      });
    }

    const duration = endTimer(timerName);
    logInfo('PERF_RENDER', `Componente '${componentName}' renderizado em ${duration}ms`, {
      component: componentName,
      durationMs: duration
    });
    return result;
  } catch (err) {
    const duration = endTimer(timerName);
    logError('PERF_RENDER', `Falha na renderização de '${componentName}' (${duration}ms)`, err, {
      component: componentName,
      durationMs: duration
    });
    throw err;
  }
}

/**
 * Initializes global unhandled error and rejection listeners (MED-06).
 */
export function initTelemetry(options = {}) {
  if (isTelemetryInitialized) return;
  isTelemetryInitialized = true;

  if (options.logLevel) {
    setLogLevel(options.logLevel);
  }

  logInfo('TELEMETRY', 'Sistema de telemetria e observabilidade inicializado');

  if (typeof window !== 'undefined') {
    // 1. Global uncaught error handler
    window.addEventListener('error', (event) => {
      const errorObj = event.error || {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      };

      logError('UNHANDLED_ERROR', event.message || 'Erro não capturado na aplicação', errorObj, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });

      try {
        mostrarToast('⚠️ Ocorreu um erro inesperado. Verifique os dados.', 'error');
      } catch (_) {}
    });

    // 2. Global unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const message = typeof reason === 'string'
        ? reason
        : (reason?.message || 'Promessa assíncrona rejeitada sem tratamento');

      logError('UNHANDLED_REJECTION', message, reason instanceof Error ? reason : new Error(message), {
        reason: typeof reason === 'object' ? reason : { value: reason }
      });

      try {
        mostrarToast('⚠️ Falha em operação assíncrona. Verifique a conexão.', 'error');
      } catch (_) {}
    });
  }
}

// Global window registration for diagnostics
if (typeof window !== 'undefined') {
  window.OLHO_TELEMETRY = {
    getTelemetryBuffer,
    exportTelemetryLogs,
    clearTelemetryBuffer,
    logDebug,
    logInfo,
    logWarn,
    logError,
    logCritical,
    startTimer,
    endTimer,
    measureRender
  };
}

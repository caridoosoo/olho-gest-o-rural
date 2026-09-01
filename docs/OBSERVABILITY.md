# OLHO Observability & Telemetry Architecture

**System Version**: 2.1.0  
**Lead Role**: Senior Systems, DevOps, and Observability Worker  
**Target Platform**: Single-Page Web Application (SPA) & Netlify Edge  
**Quality Target**: High-Reliability Brazilian Rural Agribusiness SaaS  

---

## 1. Executive Observability Philosophy

In rural agricultural and cattle farm management operations, internet connectivity can be intermittent, user devices range from ruggedized field smartphones to desktop management terminals, and silent application failures can result in unrecorded financial transactions or missed compliance deadlines.

OLHO implements an **In-Browser Resilient Observability Architecture** designed around three core tenets:
1. **Zero Silent Errors (MED-06)**: Every unhandled JavaScript error, unhandled Promise rejection, and view mount failure is intercepted, cataloged in structured memory, and surfaced gracefully to the user without crashing the application shell.
2. **Performance Visibility (MED-05)**: Every critical view render and complex calculation is profiled with sub-millisecond precision, providing empirical insights into DOM reconstruction overhead and sluggish device rendering.
3. **Bounded Memory Diagnostics**: In-memory telemetry is managed through a strict 50-event FIFO Ring Buffer with zero risk of memory leaks, supporting instantaneous export of full diagnostic payloads for remote support.

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│                               OLHO APPLICATION SHELL                              │
│                                                                                   │
│   ┌─────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐   │
│   │   Window / Error    │   │  Router Mount Guard  │   │  Performance Timers  │   │
│   │  Global Error Trap  │   │ View Error Boundary  │   │    measureRender     │   │
│   └──────────┬──────────┘   └──────────┬───────────┘   └──────────┬───────────┘   │
│              │                         │                          │               │
│              ▼                         ▼                          ▼               │
│   ┌───────────────────────────────────────────────────────────────────────────┐   │
│   │              Central Structured Telemetry Engine (telemetry.js)           │   │
│   │                                                                           │   │
│   │  - Severity Engine: DEBUG (0), INFO (1), WARN (2), ERROR (3), CRITICAL (4) │   │
│   │  - Auto-Enrichment: activeFarmId, activeView, ISO Timestamp, Stack Trace  │   │
│   │  - EventBus Dispatch: 'telemetry:event' -> UI Notification Toasts         │   │
│   └─────────────────────────────────────┬─────────────────────────────────────┘   │
│                                         │                                         │
│                                         ▼                                         │
│                      ┌───────────────────────────────────────┐                    │
│                      │ 50-Event FIFO Diagnostics Ring Buffer │                    │
│                      └──────────────────┬────────────────────┘                    │
│                                         │                                         │
└─────────────────────────────────────────┼─────────────────────────────────────────┘
                                          │
                                          ▼
                      ┌───────────────────────────────────────┐
                      │ Exportable JSON Diagnostic Snapshot   │
                      │ (window.OLHO_TELEMETRY.exportLogs())  │
                      └───────────────────────────────────────┘
```

---

## 2. Structured Logging Engine & Severity Taxonomy

All log events in OLHO follow a formal JSON-serializable structure with explicit severity classifications:

### 2.1 Severity Levels (`LOG_LEVELS`)

| Level | Priority | Description | Console Sink | UI Feedback |
|---|---|---|---|---|
| `DEBUG` | 0 | Fine-grained internal diagnostic traces, event bus dispatches, timer updates | `console.debug` | None |
| `INFO` | 1 | Normal operational milestones (login, view navigation, report generation) | `console.info` | Transient confirmation (optional) |
| `WARN` | 2 | Recoverable anomalies (high latency, unselected farm, expired session warning) | `console.warn` | Informative toast (optional) |
| `ERROR` | 3 | Operation failures (failed DB query, invalid file upload, view mount failure) | `console.error` | Error Toast / View Error Boundary |
| `CRITICAL` | 4 | System-level breakdown (corrupted runtime configuration, critical session failure) | `console.error` | Modal Error Alert / Auth Reset |

### 2.2 Event Object Schema

Every event recorded via `recordTelemetry(level, category, message, context, error)` is structured as follows:

```json
{
  "id": "evt_1756137600000_a3x9f",
  "timestamp": "2026-08-25T17:50:00.000Z",
  "timestampMs": 1756137600000,
  "level": "ERROR",
  "category": "VIEW_ERROR_BOUNDARY",
  "message": "Falha ao executar renderizador da tela 'relatorios': Cannot read property 'map' of undefined",
  "context": {
    "viewId": "relatorios",
    "params": {},
    "activeFarmId": "d3b07384-d113-4f0e-b8d4-1a98075ef7a2",
    "activeView": "relatorios"
  },
  "error": {
    "name": "TypeError",
    "message": "Cannot read property 'map' of undefined",
    "stack": "TypeError: Cannot read property 'map' of undefined\n    at gerarRelatorio (relatorios.view.js:42:15)"
  }
}
```

---

## 3. Diagnostic Ring Buffer & Export Workflow

### 3.1 Bounded Ring Buffer
To prevent browser memory bloat during prolonged application sessions, telemetry events are stored in a fixed-size ring buffer (`MAX_TELEMETRY_BUFFER_SIZE = 50`):
* When the buffer reaches 50 events, incoming events cause the oldest entry to be dropped (`shift`/`splice`).
* The buffer is accessible via `getTelemetryBuffer()`, which returns an immutable shallow copy.
* `clearTelemetryBuffer()` allows resetting the buffer upon tenant switch or explicit operator action.

### 3.2 Diagnostic Export (`exportTelemetryLogs`)
Operators or support staff can extract the full application state and event history via `window.OLHO_TELEMETRY.exportTelemetryLogs()` or through the administration panel:

```json
{
  "schemaVersion": "2.0.0",
  "exportedAt": "2026-08-25T17:55:00.000Z",
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ...",
  "url": "https://olho.app/#relatorios",
  "appState": {
    "isAuthenticated": true,
    "activeFarmId": "d3b07384-d113-4f0e-b8d4-1a98075ef7a2",
    "activeRole": "owner",
    "activeView": "relatorios",
    "totalEntries": 48,
    "totalAnimals": 156,
    "totalDocuments": 12
  },
  "bufferSize": 14,
  "events": [
    { /* Event 1 */ },
    { /* Event 2 */ }
  ]
}
```

---

## 4. Global Error Trapping & Silent Failure Elimination (MED-06)

OLHO initializes two global browser listeners at bootstrap via `initTelemetry()`:

### 4.1 Uncaught Exception Listener
```javascript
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

  mostrarToast('⚠️ Ocorreu um erro inesperado. Verifique os dados.', 'error');
});
```

### 4.2 Unhandled Promise Rejection Listener
```javascript
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const message = typeof reason === 'string'
    ? reason
    : (reason?.message || 'Promessa assíncrona rejeitada sem tratamento');

  logError('UNHANDLED_REJECTION', message, reason instanceof Error ? reason : new Error(message), {
    reason: typeof reason === 'object' ? reason : { value: reason }
  });

  mostrarToast('⚠️ Falha em operação assíncrona. Verifique a conexão.', 'error');
});
```

**Benefits**:
* Eliminates blank white screens and unresponsive UI states.
* Informs the rural user immediately that an operation failed, avoiding repeated duplicate form submissions.
* Ensures full stack traces and source file locations are preserved in the diagnostics buffer.

---

## 5. View Error Boundary & Recovery Architecture

In single-page applications, a runtime exception inside a specific view's rendering logic (such as malformed invoice data or unexpected null fields) can crash the entire application lifecycle.

OLHO implements a **View Error Boundary** inside `src/core/router.js`:

```
User Navigates -> router.navigate(viewId)
                     │
                     ▼
          measureRender(`view:${viewId}`, renderFn)
                     │
             ┌───────┴───────┐
             │               │
        [SUCCESS]        [THROWS]
             │               │
             ▼               ▼
      View Mounted     Catch in router.navigate()
                             │
                             ├─► logError('VIEW_ERROR_BOUNDARY', ...)
                             │
                             ├─► Record in Telemetry Ring Buffer
                             │
                             └─► renderViewErrorBoundary(viewId, error)
                                       │
                                       ▼
                                Render Safe Fallback Card:
                                ⚠️ Falha no Carregamento da Tela
                                [Tentar Novamente] Button
```

### 5.1 Fallback UI Card Specification
When an error boundary triggers:
1. The corrupted view container (`#tela-{viewId}`) is safely cleared.
2. An accessible card (`role="alert"`, `.view-error-boundary`) is inserted with:
   - Warning Icon (`⚠️`)
   - Clear Title: *"Falha no Carregamento da Tela"*
   - Error Description: Sanitized error message
   - Action Button: *"Tentar Novamente"* (`data-action="retry-view"`)
3. When clicked, *"Tentar Novamente"* re-invokes `navigate(viewId, params, true)`, allowing transient failures (such as temporary network dropouts during data hydration) to recover seamlessly.

---

## 6. Performance Profiling & DOM Render Metrics (MED-05)

High DOM reconstruction overhead and frequent reflows degrade user experience on low-power mobile devices. OLHO provides built-in high-resolution performance monitoring:

### 6.1 Performance API Utilities
* `startTimer(name)`: Records high-resolution start timestamp (`performance.now()`).
* `endTimer(name)`: Calculates elapsed time in milliseconds with 2 decimal places and records a `DEBUG` telemetry event.
* `measureRender(componentName, renderFn)`: Wraps synchronous or asynchronous render executions:

```javascript
export function measureRender(componentName, renderFn) {
  const timerName = `render:${componentName}`;
  startTimer(timerName);
  try {
    const result = renderFn();
    if (result && typeof result.then === 'function') {
      return result.then((res) => {
        const duration = endTimer(timerName);
        logInfo('PERF_RENDER', `Componente '${componentName}' renderizado em ${duration}ms`, {
          component: componentName,
          durationMs: duration
        });
        return res;
      }).catch((err) => {
        const duration = endTimer(timerName);
        logError('PERF_RENDER', `Falha na renderização assíncrona de '${componentName}'`, err, {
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
    logError('PERF_RENDER', `Falha na renderização de '${componentName}'`, err, {
      component: componentName,
      durationMs: duration
    });
    throw err;
  }
}
```

### 6.2 Recommended Performance Budgets
* **View Render Duration**: < 50ms (desktop), < 100ms (mobile)
* **Search Filter Debounce**: 200ms
* **Chart.js Initialization**: < 80ms
* **Full Farm Data Hydration**: < 800ms (high-speed), < 2500ms (3G mobile)

---

## 7. Data Privacy & Telemetry Hardening

* **Zero PII in Unstructured Messages**: Passwords, CPF/CNPJ check-digit calculations, and financial values are never logged as raw plaintext in diagnostic log messages.
* **Tenant Isolation**: Telemetry context explicitly separates `activeFarmId` to guarantee that logs exported from one farm do not include cross-tenant references.
* **No Third-Party Tracker Ingestion**: All telemetry events remain strictly local to client memory until explicitly downloaded by the operator or sent to authenticated Supabase RPC endpoints.

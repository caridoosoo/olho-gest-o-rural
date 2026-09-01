# OLHO — Systems Integration Architecture & Interface Contracts Specification

**Document Version**: 1.0.0-PROD  
**Status**: ACTIVE / ARCHITECTURAL BASELINE  
**Author**: Systems Integration Architect  
**Approved For**: Phase 2 Modular Architecture & Subsystem Synthesis  
**Scope**: All Frontend Client Subsystems (`src/`), Database Interfaces (`supabase/`), External APIs, and Cross-Cutting Infrastructure.

---

## 1. Executive Architectural Overview & System Topography

The **OLHO** rural management application is architected as a modular, client-driven Single Page Application (SPA) backed by Supabase (PostgreSQL 15+, PostgREST, Supabase Auth, Row-Level Security, and Role-Based Access Control) and hosted on Netlify edge infrastructure.

To transition from the legacy monolithic script architecture into a secure, testable, and maintainable enterprise-grade system, the application is partitioned into six decoupled architectural layers:

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                             PRESENTATION LAYER (UI)                              │
│   ┌────────────────────────┐  ┌───────────────────────┐  ┌───────────────────┐   │
│   │   UI View Controllers  │  │ Reusable UI Components│  │ Global Search &   │   │
│   │   (Dashboard, NF-e,    │  │ (Modals, Toast, Tabs, │  │ Shortcuts Overlay  │   │
│   │   Herd, Docs, Weather) │  │  Sidebar, Topbar)     │  │                   │   │
│   └───────────┬────────────┘  └───────────┬───────────┘  └─────────┬─────────┘   │
└───────────────┼───────────────────────────┼────────────────────────┼─────────────┘
                ▼                           ▼                        ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                       CORE STATE, ROUTING & EVENT LAYER                          │
│   ┌────────────────────────┐  ┌───────────────────────┐  ┌───────────────────┐   │
│   │    State Store         │  │   Client SPA Router   │  │ Central Event Bus │   │
│   │   (Observable / Store) │  │  (Hash / History Sync)│  │ (Pub/Sub Broker)  │   │
│   └───────────┬────────────┘  └───────────┬───────────┘  └─────────┬─────────┘   │
└───────────────┼───────────────────────────┼────────────────────────┼─────────────┘
                ▼                           ▼                        ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                            DOMAIN SERVICES LAYER                                 │
│   ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────────────────┐ │
│   │  Auth Service   │  │  Tenant Service  │  │  Finance & Ledger Service       │ │
│   ├─────────────────┤  ├──────────────────┤  ├─────────────────────────────────┤ │
│   │  Herd Service   │  │ Document Service │  │  Weather & Telemetry Service    │ │
│   └────────┬────────┘  └─────────┬────────┘  └────────────────┬────────────────┘ │
└────────────┼─────────────────────┼────────────────────────────┼──────────────────┘
             ▼                     ▼                            ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                         CROSS-CUTTING UTILITIES LAYER                            │
│   ┌─────────────────┐  ┌──────────────────┐  ┌──────────────┐  ┌───────────────┐ │
│   │ Safe DOM Engine │  │ Formula-Safe CSV │  │ Data & File  │  │ Formatters &  │ │
│   │   (dom.js)      │  │   (export.js)    │  │  Validators  │  │ Parsers (BRL) │ │
│   └────────┬────────┘  └─────────┬────────┘  └──────┬───────┘  └───────┬───────┘ │
└────────────┼─────────────────────┼──────────────────┼──────────────────┼─────────┘
             ▼                     ▼                  ▼                  ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                       PERSISTENCE & EXTERNAL INTEGRATIONS                        │
│   ┌───────────────────────────────────────────────┐  ┌─────────────────────────┐ │
│   │ Supabase Client & PostgREST Gateways          │  │ Open-Meteo Weather APIs │ │
│   │ (Auth, RLS, RBAC, RPCs, Tenant Data)          │  │ (Geocoding & Forecast)  │ │
│   └───────────────────────────────────────────────┘  └─────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Subsystem Architecture & Dependency Graph

### 2.1 Subsystem Layering Rules
To maintain separation of concerns and prevent circular dependencies:
1. **Presentation Layer (`src/ui/`)**:
   - May consume Core (`src/core/`), Domain Services (`src/services/`), and Utilities (`src/utils/`).
   - Must NEVER directly invoke the raw `@supabase/supabase-js` client; all data operations must flow through Domain Services.
   - Must NEVER construct dynamic HTML strings using `innerHTML` on untrusted or remote data.
2. **Core Layer (`src/core/`)**:
   - `state.js`, `router.js`, and `events.js` are self-contained.
   - `state.js` acts as an in-memory observable cache. It does not perform network calls directly; Domain Services update the state upon successful remote operations.
3. **Domain Services Layer (`src/services/`)**:
   - Contains business logic, PostgREST query building, input payload validation, error mapping, and concurrency tokens.
   - Coordinates with `src/services/supabase.js` to execute authenticated requests.
   - Dispatches lifecycle events to `events.js` and updates `state.js`.
4. **Utilities Layer (`src/utils/`)**:
   - Pure, stateless helper functions (DOM builders, CPF/CNPJ masks, Brazilian currency and date formatters, file validators, CSV encoders).
   - Zero dependencies on Services or UI.

### 2.2 Boot & Lifecycle Sequence Diagram

```
[Browser Loads index.html]
        │
        ├── 1. Parse frozen window.OLHO_CONFIG from config.js
        ├── 2. Initialize Safe DOM Engine & Event Listeners
        ├── 3. Initialize Supabase Client Singleton (`services/supabase.js`)
        ├── 4. Check Session (`auth.service.js:initSession()`)
        │       │
        │       ├── [NO ACTIVE SESSION] ──────► Route to Auth View (`#tela-login`)
        │       │
        │       └── [ACTIVE SESSION VALID]
        │               │
        │               ├── 5. Tenant Bootstrap RPC (`tenant.service.js:ensureMyTenant()`)
        │               ├── 6. Load Farm Registry (`tenant.service.js:listUserFarms()`)
        │               ├── 7. Activate Selected / Default Farm (`tenant.service.js:switchActiveFarm()`)
        │               │       │
        │               │       └── 8. Parallel Data Hydration (`carregarDadosFazenda`):
        │               │               ├── finance.service.js:loadLedger()
        │               │               ├── finance.service.js:loadCategoriesAndCustomItems()
        │               │               ├── herd.service.js:loadHerd()
        │               │               ├── documents.service.js:loadDocuments()
        │               │               └── location.service.js:loadFarmLocation()
        │               │
        │               └── 9. State Hydrated ──► Publish `APP_READY` ──► Render Shell & Dashboard
```

---

## 3. Event Bus & Reactive State Management Contracts

### 3.1 Central Event Bus (`src/core/events.js`)
The Event Bus facilitates decoupled communication between UI components, background services, and external integrations without direct coupling.

```typescript
/** Event Channel Identifier Constants */
export const EVENT_CHANNELS = {
  // Auth Events
  AUTH_STATE_CHANGED: 'auth:state_changed',       // Payload: { user: UserObject | null, event: string }
  AUTH_SESSION_EXPIRED: 'auth:session_expired',   // Payload: { reason: string }
  AUTH_UNAUTHORIZED: 'auth:unauthorized',         // Payload: { action: string, requiredRole: string }

  // Tenant & Farm Events
  FARM_CHANGED: 'tenant:farm_changed',           // Payload: { farmId: string, farm: FarmObject }
  FARM_DATA_LOADED: 'tenant:data_loaded',         // Payload: { farmId: string, token: number }
  FARM_DATA_ERROR: 'tenant:data_error',           // Payload: { farmId: string, error: ErrorObject }

  // Domain Mutation Events
  ENTRY_CREATED: 'finance:entry_created',         // Payload: { entry: FinancialEntry }
  ENTRY_DELETED: 'finance:entry_deleted',         // Payload: { entryId: string }
  CUSTOM_ITEM_SAVED: 'finance:custom_item_saved', // Payload: { categoryId: string, item: CustomItem }
  CUSTOM_ITEM_DELETED: 'finance:custom_item_del', // Payload: { categoryId: string, itemId: string }
  ANIMAL_MUTATED: 'herd:animal_mutated',          // Payload: { action: 'create'|'update'|'delete', animal: Animal }
  DOCUMENT_MUTATED: 'docs:doc_mutated',           // Payload: { action: 'create'|'update'|'delete', doc: Document }

  // System & Telemetry Events
  CONNECTIVITY_CHANGED: 'system:connectivity',   // Payload: { online: boolean }
  WEATHER_UPDATED: 'weather:updated',             // Payload: { weather: WeatherTelemetry }
  TOAST_NOTIFY: 'ui:toast_notify',               // Payload: { message: string, type: 'info'|'success'|'warning'|'error', duration?: number }
  NAVIGATE_VIEW: 'router:navigate'                // Payload: { viewId: string, params?: Record<string, any> }
} as const;

export interface EventBus {
  on(event: string, handler: (payload: any) => void): () => void; // Returns unsubscribe function
  off(event: string, handler: (payload: any) => void): void;
  emit(event: string, payload?: any): void;
  once(event: string, handler: (payload: any) => void): () => void;
  clear(): void;
}
```

### 3.2 State Store Contract (`src/core/state.js`)
The State Store maintains an immutable in-memory representation of application data. Mutating state requires calling dedicated setter actions which notify registered subscribers.

```typescript
export interface FarmMetadata {
  id: string;
  organization_id: string;
  name: string;
  legal_name?: string | null;
  tax_id?: string | null;
  registration_number?: string | null;
  area_hectares?: number | null;
  productive_area_hectares?: number | null;
  pasture_hectares?: number | null;
  main_activity?: string | null;
  municipality?: string | null;
  state_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface FinancialEntryItem {
  id: string;
  category_id: string;
  category_item_id: string | null;
  category_code?: string;
  category_name?: string;
  subitem_name?: string;
  description: string;
  quantity: number;
  unit: string;
  unit_amount: number;
  total_amount: number;
}

export interface FinancialEntry {
  id: string;
  farm_id: string;
  entry_type: 'expense' | 'revenue';
  document_number: string;
  issue_date: string; // ISO date 'YYYY-MM-DD'
  month_name_pt: string; // e.g. "março"
  party_id: string | null;
  party_name: string | null;
  description: string;
  total_amount: number;
  notes?: string | null;
  items: FinancialEntryItem[];
  created_at: string;
}

export interface CustomCategoryItem {
  id: string;
  category_id: string;
  farm_id: string;
  name: string;
  default_unit: string;
  notes: string | null;
  is_custom: true;
}

export interface AnimalRecord {
  id: string;
  farm_id: string;
  tag_number: string;
  category: 'Vaca' | 'Touro' | 'Bezerra' | 'Bezerro' | 'Novilha' | 'Garrote' | 'Boi';
  breed: string;
  weight_kg: number;
  birth_date: string | null;
  status: 'Ativo' | 'Vendido' | 'Morto';
  notes?: string | null;
}

export interface DocumentRecord {
  id: string;
  farm_id: string;
  document_type: string;
  document_number: string;
  issued_on: string | null;
  expires_on: string | null;
  status_badge: {
    status: 'EM_DIA' | 'VENCENDO' | 'VENCIDO' | 'SEM_VALIDADE';
    label: string;
    cssClass: string;
    daysRemaining: number | null;
  };
  notes: string | null;
}

export interface AppState {
  auth: {
    user: { id: string; email: string; user_metadata: Record<string, any> } | null;
    profile: { id: string; full_name: string; cpf_cnpj: string; phone: string | null } | null;
    isAuthenticated: boolean;
    isRecoveryMode: boolean;
  };
  tenant: {
    activeFarmId: string | null;
    activeOrganizationId: string | null;
    activeRole: 'owner' | 'manager' | 'viewer' | null;
    farms: FarmMetadata[];
    currentFarm: FarmMetadata | null;
    farmLoadToken: number;
    isLoading: boolean;
  };
  finance: {
    entries: FinancialEntry[];
    categories: Array<{ id: string; code: string; name: string; is_system: boolean }>;
    customItems: Record<string, CustomCategoryItem[]>; // Keyed by category_id
    categoryMap: Record<string, string>; // UI Cat ID ('1'-'27') -> UUID
    itemMap: Record<string, string>;     // `${catId}:${itemName}` -> UUID
  };
  herd: {
    animals: AnimalRecord[];
    metrics: {
      totalActive: number;
      matrizes: number;
      bulls: number;
      calves: number;
    };
  };
  documents: {
    records: DocumentRecord[];
  };
  weather: {
    telemetry: any | null;
    lastFetched: number | null;
    isLoading: boolean;
    error: string | null;
  };
  system: {
    isOnline: boolean;
    activeView: string;
    theme: 'light' | 'dark';
  };
}
```

### 3.3 Router Contract (`src/core/router.js`)
Handles SPA client-side view switching, URL hash persistence, back-button handling, and accessibility focus management.

```typescript
export interface Router {
  /**
   * Initializes router with route definition map and default view.
   */
  init(routes: Record<string, (params?: Record<string, any>) => void>, defaultRoute: string): void;

  /**
   * Navigates to target screen.
   * @param {string} viewId - ID of view (e.g. 'dashboard', 'lancar-nf', 'rebanho')
   * @param {Record<string, any>} [params={}] - Optional query/route parameters
   * @param {boolean} [replaceState=false] - Whether to replace browser history state
   */
  navigate(viewId: string, params?: Record<string, any>, replaceState?: boolean): void;

  /**
   * Returns currently active view ID.
   */
  getCurrentView(): string;
}
```

---

## 4. Core Subsystem Interface Contracts

### 4.1 Supabase Client Singleton (`src/services/supabase.js`)

```typescript
/**
 * Retrieves the initialized Supabase client singleton.
 * Throws an explicit descriptive error if OLHO_CONFIG is missing or invalid.
 * 
 * @returns {import('@supabase/supabase-js').SupabaseClient}
 */
export function getSupabaseClient(): SupabaseClient;

/**
 * Validates public runtime configuration.
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateRuntimeConfig(): { valid: boolean; errors: string[] };
```

### 4.2 Authentication Service (`src/services/auth.service.js`)

```typescript
export interface AuthService {
  /**
   * Authenticates user using email and password.
   * Cleans legacy sensitive localStorage tokens.
   * 
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{ user: User, session: Session }>}
   * @throws {AuthError} Error codes: 'AUTH_INVALID_CREDENTIALS', 'AUTH_RATE_LIMIT', 'AUTH_NETWORK_ERROR'
   */
  signIn(email: string, password: string): Promise<{ user: User; session: Session }>;

  /**
   * Registers a new user account and attaches profile metadata.
   * Automatically validated against Brazilian strong password policy.
   * 
   * @param {Object} payload
   * @param {string} payload.email
   * @param {string} payload.password
   * @param {string} payload.fullName
   * @param {string} payload.cpfCnpj
   * @param {string} payload.farmName
   * @returns {Promise<{ user: User, session: Session | null }>}
   * @throws {AuthError} Error codes: 'AUTH_USER_EXISTS', 'AUTH_WEAK_PASSWORD', 'AUTH_INVALID_CPF_CNPJ'
   */
  signUp(payload: {
    email: string;
    password: string;
    fullName: string;
    cpfCnpj: string;
    farmName: string;
  }): Promise<{ user: User; session: Session | null }>;

  /**
   * Dispatches password reset email.
   * @param {string} email
   * @returns {Promise<void>}
   */
  requestPasswordReset(email: string): Promise<void>;

  /**
   * Updates user password during recovery flow.
   * @param {string} newPassword
   * @returns {Promise<void>}
   */
  updateRecoveryPassword(newPassword: string): Promise<void>;

  /**
   * Updates authenticated user password from Profile screen.
   * @param {string} newPassword
   * @returns {Promise<void>}
   */
  updateProfilePassword(newPassword: string): Promise<void>;

  /**
   * Updates authenticated user profile metadata.
   * @param {Object} profileData
   * @param {string} profileData.fullName
   * @param {string} [profileData.phone]
   * @param {string} [profileData.farmName]
   * @returns {Promise<void>}
   */
  updateProfileMetadata(profileData: {
    fullName: string;
    phone?: string;
    farmName?: string;
  }): Promise<void>;

  /**
   * Signs out current user session.
   * @param {'global' | 'local'} [scope='global']
   * @returns {Promise<void>}
   */
  signOut(scope?: 'global' | 'local'): Promise<void>;

  /**
   * Inspects current session and validates user token with Supabase Auth.
   * @returns {Promise<{ user: User | null, session: Session | null }>}
   */
  getCurrentSession(): Promise<{ user: User | null; session: Session | null }>;

  /**
   * Attaches listener for auth state transitions.
   * @param {(event: string, session: Session | null) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onAuthStateChange(callback: (event: string, session: Session | null) => void): () => void;
}
```

### 4.3 Tenant & Multi-Farm Service (`src/services/tenant.service.js`)

```typescript
export interface TenantService {
  /**
   * Invokes PostgreSQL RPC `ensure_my_tenant` to guarantee profile, organization,
   * farm, membership, and owner role bindings exist for authenticated user.
   * 
   * @returns {Promise<{ farm_id: string, organization_id: string }>}
   * @throws {TenantError} Error codes: 'TENANT_BOOTSTRAP_FAILED', 'TENANT_UNAUTHORIZED'
   */
  ensureMyTenant(): Promise<{ farm_id: string; organization_id: string }>;

  /**
   * Lists all active farms where user has an active membership.
   * 
   * @returns {Promise<FarmMetadata[]>}
   */
  listUserFarms(): Promise<FarmMetadata[]>;

  /**
   * Creates a new farm under an existing organization.
   * 
   * @param {string} organizationId
   * @param {string} farmName
   * @returns {Promise<string>} Created farm UUID
   */
  createOrganizationFarm(organizationId: string, farmName: string): Promise<string>;

  /**
   * Switches the active farm context, managing request token invalidation.
   * 
   * @param {string} targetFarmId
   * @returns {Promise<void>}
   */
  switchActiveFarm(targetFarmId: string): Promise<void>;

  /**
   * Updates farm registration and geographical metadata.
   * Validates coordinates within Brazilian territory.
   * 
   * @param {string} farmId
   * @param {Partial<FarmMetadata>} farmData
   * @returns {Promise<void>}
   */
  updateFarmMetadata(farmId: string, farmData: Partial<FarmMetadata>): Promise<void>;
}
```

### 4.4 Finance & Ledger Service (`src/services/finance.service.js`)

```typescript
export interface SaveFinancialEntryPayload {
  farmId: string;
  entryType: 'expense' | 'revenue';
  documentNumber: string;
  issueDate: string; // 'YYYY-MM-DD'
  partyName?: string;
  totalAmount: number;
  notes?: string;
  categoryId: string; // UI Category ID ('1'-'27') or UUID
  categoryItemId?: string;
  subitemName?: string;
  quantity: number;
  unit: string;
  unitAmount: number;
  description: string;
  source?: 'manual' | 'nfe_xml' | 'local_import';
}

export interface FinanceService {
  /**
   * Loads all categories and category items for the active farm.
   * Correctly combines system categories with farm-specific custom items.
   * 
   * @param {string} farmId
   * @returns {Promise<{
   *   categories: Array<{ id: string; code: string; name: string; is_system: boolean }>;
   *   customItems: Record<string, CustomCategoryItem[]>;
   *   categoryMap: Record<string, string>;
   *   itemMap: Record<string, string>;
   * }>}
   */
  loadCategoriesAndCustomItems(farmId: string): Promise<{
    categories: Array<{ id: string; code: string; name: string; is_system: boolean }>;
    customItems: Record<string, CustomCategoryItem[]>;
    categoryMap: Record<string, string>;
    itemMap: Record<string, string>;
  }>;

  /**
   * Persists a newly created custom category item to Supabase database (`finance_category_items`).
   * Fixes the critical desynchronization flaw in legacy implementation.
   * 
   * @param {Object} payload
   * @param {string} payload.farmId - Active farm UUID
   * @param {string} payload.categoryId - Parent Category UUID
   * @param {string} payload.name - Name of custom item
   * @param {string} payload.defaultUnit - Measurement unit (kg, L, sc, un, etc.)
   * @param {string} [payload.notes] - Optional description
   * @returns {Promise<CustomCategoryItem>}
   * @throws {FinanceError} Error codes: 'DUPLICATE_CUSTOM_ITEM', 'INVALID_CATEGORY', 'DATABASE_REJECTED'
   */
  saveCustomItem(payload: {
    farmId: string;
    categoryId: string;
    name: string;
    defaultUnit: string;
    notes?: string;
  }): Promise<CustomCategoryItem>;

  /**
   * Soft-deletes a custom category item from Supabase (`finance_category_items`).
   * 
   * @param {string} farmId
   * @param {string} itemId
   * @returns {Promise<void>}
   */
  deleteCustomItem(farmId: string, itemId: string): Promise<void>;

  /**
   * Loads active financial ledger entries for farm with items and party relations.
   * 
   * @param {string} farmId
   * @param {Object} [filterOptions]
   * @param {string} [filterOptions.month]
   * @param {string} [filterOptions.period]
   * @param {string} [filterOptions.searchQuery]
   * @returns {Promise<FinancialEntry[]>}
   */
  loadFinancialLedger(
    farmId: string,
    filterOptions?: { month?: string; period?: string; searchQuery?: string }
  ): Promise<FinancialEntry[]>;

  /**
   * Executes atomic financial entry creation across parties, entries, and items.
   * Implements automated rollback or invokes `create_financial_entry_atomic` RPC.
   * 
   * @param {SaveFinancialEntryPayload} payload
   * @returns {Promise<FinancialEntry>}
   * @throws {FinanceError} Error codes: 'ENTRY_VALIDATION_FAILED', 'PARTY_CREATION_FAILED', 'ATOMIC_INSERT_ABORTED'
   */
  createFinancialEntry(payload: SaveFinancialEntryPayload): Promise<FinancialEntry>;

  /**
   * Soft-deletes a financial ledger entry.
   * 
   * @param {string} farmId
   * @param {string} entryId
   * @returns {Promise<void>}
   */
  deleteFinancialEntry(farmId: string, entryId: string): Promise<void>;

  /**
   * Evaluates text keywords against domain dictionary to suggest accounting category and subitem.
   * 
   * @param {string} text - Description or invoice item text
   * @returns {{ categoryId: string, subitem: string, confidence: number } | null}
   */
  suggestCategory(text: string): { categoryId: string; subitem: string; confidence: number } | null;
}
```

### 4.5 Compliance & Documents Service (`src/services/documents.service.js`)

```typescript
export interface SaveDocumentPayload {
  id?: string;
  farmId: string;
  documentType: string;
  documentNumber: string;
  issuedOn?: string | null; // 'YYYY-MM-DD'
  expiresOn?: string | null; // 'YYYY-MM-DD'
  notes?: string | null;
}

export interface DocumentsService {
  /**
   * Loads active compliance documents for a farm.
   * Calculates days remaining and expiration badge status.
   * 
   * @param {string} farmId
   * @returns {Promise<DocumentRecord[]>}
   */
  loadDocuments(farmId: string): Promise<DocumentRecord[]>;

  /**
   * Creates or updates a statutory document record in `public.documents`.
   * 
   * @param {SaveDocumentPayload} payload
   * @returns {Promise<DocumentRecord>}
   */
  saveDocument(payload: SaveDocumentPayload): Promise<DocumentRecord>;

  /**
   * Soft-deletes a document record by setting `deleted_at = now()`.
   * 
   * @param {string} farmId
   * @param {string} documentId
   * @returns {Promise<void>}
   */
  deleteDocument(farmId: string, documentId: string): Promise<void>;

  /**
   * Calculates compliance status badge object given an expiration date string.
   * 
   * @param {string | null} expiresOn
   * @returns {{ status: 'EM_DIA'|'VENCENDO'|'VENCIDO'|'SEM_VALIDADE', label: string, cssClass: string, daysRemaining: number|null }}
   */
  calculateStatusBadge(expiresOn: string | null): {
    status: 'EM_DIA' | 'VENCENDO' | 'VENCIDO' | 'SEM_VALIDADE';
    label: string;
    cssClass: string;
    daysRemaining: number | null;
  };
}
```

### 4.6 Herd & Livestock Service (`src/services/herd.service.js`)

```typescript
export interface SaveAnimalPayload {
  id?: string;
  farmId: string;
  tagNumber: string;
  category: 'Vaca' | 'Touro' | 'Bezerra' | 'Bezerro' | 'Novilha' | 'Garrote' | 'Boi';
  breed: string;
  weightKg: number;
  birthDate?: string | null;
  status: 'Ativo' | 'Vendido' | 'Morto';
  notes?: string | null;
}

export interface HerdService {
  /**
   * Loads active livestock records for a farm.
   * 
   * @param {string} farmId
   * @returns {Promise<AnimalRecord[]>}
   */
  loadHerd(farmId: string): Promise<AnimalRecord[]>;

  /**
   * Registers or updates an animal record in `public.animals`.
   * 
   * @param {SaveAnimalPayload} payload
   * @returns {Promise<AnimalRecord>}
   * @throws {HerdError} Error codes: 'DUPLICATE_TAG_NUMBER', 'INVALID_WEIGHT', 'DATABASE_REJECTED'
   */
  saveAnimal(payload: SaveAnimalPayload): Promise<AnimalRecord>;

  /**
   * Soft-deletes an animal record (`deleted_at = now()`).
   * 
   * @param {string} farmId
   * @param {string} animalId
   * @returns {Promise<void>}
   */
  deleteAnimal(farmId: string, animalId: string): Promise<void>;

  /**
   * Computes aggregate herd metrics.
   * 
   * @param {AnimalRecord[]} animals
   * @returns {{ totalActive: number, matrizes: number, bulls: number, calves: number }}
   */
  calculateHerdMetrics(animals: AnimalRecord[]): {
    totalActive: number;
    matrizes: number;
    bulls: number;
    calves: number;
  };
}
```

### 4.7 Weather & Agro-Climatic Telemetry Service (`src/services/weather.service.js`)

```typescript
export interface WeatherTelemetry {
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  current: {
    temperature: number;
    humidity: number;
    windSpeed: number;
    precipitation: number;
    weatherCode: number;
    description: string;
    icon: string;
  };
  daily: Array<{
    date: string;
    dayOfWeek: string;
    tempMax: number;
    tempMin: number;
    precipitationSum: number;
    weatherCode: number;
    icon: string;
  }>;
  alerts: Array<{
    level: 'info' | 'warning' | 'danger' | 'success';
    title: string;
    message: string;
  }>;
}

export interface WeatherService {
  /**
   * Fetches real-time weather and 7-day forecast with AbortController and caching.
   * 
   * @param {Object} params
   * @param {string} [params.city]
   * @param {string} [params.state]
   * @param {number} [params.latitude]
   * @param {number} [params.longitude]
   * @param {AbortSignal} [params.signal]
   * @returns {Promise<WeatherTelemetry>}
   * @throws {WeatherError} Error codes: 'GEOCODING_NOT_FOUND', 'API_TIMEOUT', 'FETCH_FAILED'
   */
  fetchWeather(params: {
    city?: string;
    state?: string;
    latitude?: number;
    longitude?: number;
    signal?: AbortSignal;
  }): Promise<WeatherTelemetry>;

  /**
   * Evaluates agronomic rules against meteorological telemetry to produce operational recommendations.
   * 
   * @param {Object} metrics
   * @returns {Array<{ level: string, title: string, message: string }>}
   */
  generateAgroAlerts(metrics: {
    windSpeed: number;
    precipitation: number;
    tempMax: number;
    tempMin: number;
    humidity: number;
  }): Array<{ level: 'info' | 'warning' | 'danger' | 'success'; title: string; message: string }>;
}
```

### 4.8 Safe DOM Manipulation Engine (`src/utils/dom.js`)

```typescript
export interface SafeDOM {
  /**
   * Escapes HTML entities (&, <, >, ", ').
   * @param {*} str
   * @returns {string}
   */
  escapeHtml(str: any): string;

  /**
   * Creates a text node from any primitive value.
   * @param {*} text
   * @returns {Text}
   */
  safeText(text: any): Text;

  /**
   * Creates an HTMLElement safely without innerHTML.
   * String children are converted to safe text nodes.
   * Supports event listeners ('onClick'), dataset, style objects, and class names.
   * 
   * @param {string} tag
   * @param {Object} [attributes={}]
   * @param {...(Node|string|number|Array)} children
   * @returns {HTMLElement}
   */
  createElement(tag: string, attributes?: Record<string, any>, ...children: any[]): HTMLElement;

  /**
   * Appends child nodes and text recursively.
   * @param {Node} parent
   * @param {Array<Node|string|number|Array>} children
   */
  appendChildren(parent: Node, children: any[]): void;

  /**
   * Creates a DocumentFragment containing safe children.
   * @param {...any} children
   * @returns {DocumentFragment}
   */
  createFragment(...children: any[]): DocumentFragment;

  /**
   * Empties container element and appends new safe nodes.
   * @param {HTMLElement} element
   * @param {...any} children
   */
  clearAndAppend(element: HTMLElement, ...children: any[]): void;
}
```

### 4.9 Formula-Safe CSV Export Engine (`src/utils/export.js`)

```typescript
export interface SafeExport {
  /**
   * Sanitizes single cell value for CSV export, prefixing formula triggers (=, +, -, @, \t, \r)
   * with single quote (') to mitigate spreadsheet formula injection (CWE-1236 / SEC-15).
   * 
   * @param {*} valor
   * @returns {string}
   */
  escapeCsv(valor: any): string;

  /**
   * Generates RFC-4180 CSV string with UTF-8 BOM (\ufeff) and semicolon delimiters for pt-BR Excel.
   * 
   * @param {Array<Array<*>>} linhas
   * @param {string} [delimitador=';']
   * @returns {string}
   */
  gerarConteudoCSV(linhas: any[][], delimitador?: string): string;

  /**
   * Initiates browser file download of CSV content with proper cleanup.
   * 
   * @param {string} nomeArquivo
   * @param {Array<Array<*>>} linhas
   * @param {string} [delimitador=';']
   * @returns {string}
   */
  baixarCSV(nomeArquivo: string, linhas: any[][], delimitador?: string): string;
}
```

### 4.10 Data & File Validators (`src/utils/validators.js`)

```typescript
export interface FileValidationResult {
  valid: boolean;
  error?: string;
  ext?: string;
  size?: number;
  name?: string;
}

export interface ParsedNFeSummary {
  numero: string;
  data: string; // 'YYYY-MM-DD'
  emitente: string;
  valorTotal: number;
  descricao: string;
}

export interface Validators {
  /**
   * Validates uploaded File before reading into memory (checks <= 10MB, XML/PDF extension, MIME type).
   * 
   * @param {File} file
   * @param {Object} [options]
   * @returns {FileValidationResult}
   */
  validateUploadFile(file: File, options?: { maxSizeBytes?: number; allowedExtensions?: string[]; allowedMimeTypes?: string[] }): FileValidationResult;

  /**
   * Verifies if parsed XML document contains a DOMParser <parsererror> tag.
   * 
   * @param {Document} xmlDoc
   * @returns {{ hasError: boolean, errorMessage: string }}
   */
  checkXmlParserError(xmlDoc: Document): { hasError: boolean; errorMessage: string };

  /**
   * Safely parses Brazilian NF-e XML text, validating against parsererror and extracting fields.
   * 
   * @param {string} xmlText
   * @returns {ParsedNFeSummary}
   * @throws {Error}
   */
  parseNFeXML(xmlText: string): ParsedNFeSummary;

  /**
   * Validates Brazilian CPF (11 digits) or CNPJ (14 digits) checksum algorithm.
   * 
   * @param {string} cpfCnpj
   * @returns {boolean}
   */
  validarCpfCnpj(cpfCnpj: string): boolean;

  /**
   * Validates password strength (>= 12 chars, uppercase, lowercase, number, special char).
   * 
   * @param {string} password
   * @returns {boolean}
   */
  validarSenhaForte(password: string): boolean;
}
```

### 4.11 Brazilian Formatters & Parsers (`src/utils/formatters.js`, `src/utils/parsers.js`)

```typescript
export interface BrazilianFormattersAndParsers {
  /**
   * Formats numeric amount into Brazilian Real (e.g. 1250.5 -> "R$ 1.250,50").
   * @param {number} value
   * @returns {string}
   */
  formatarMoeda(value: number): string;

  /**
   * Parses Brazilian currency string or comma-formatted number into float (e.g. "R$ 1.250,50" -> 1250.50).
   * @param {string | number} raw
   * @returns {number}
   */
  parsearMoedaBRL(raw: string | number): number;

  /**
   * Formats ISO date string ('YYYY-MM-DD') into Brazilian display date ('DD/MM/YYYY').
   * Prevents UTC timezone rollback hazards.
   * @param {string} isoDate
   * @returns {string}
   */
  formatarData(isoDate: string): string;

  /**
   * Applies dynamic mask to CPF ('000.000.000-00') or CNPJ ('00.000.000/0000-00').
   * @param {string} raw
   * @returns {string}
   */
  mascararCpfCnpj(raw: string): string;
}
```

---

## 5. Concurrency Control & Async Race Hazard Mitigations

### 5.1 Request Token & Sequence Invalidation Pattern

#### The Problem:
When switching farms rapidly in the `#farm-selector` dropdown, or executing rapid financial search/filter keystrokes, multiple asynchronous PostgREST requests are dispatched out-of-order. A slower response from an earlier request can resolve *after* a faster subsequent response, causing stale data to overwrite active state.

#### The Architecture Solution:
Every asynchronous operation pipeline is assigned a monotonic sequence counter (`requestToken`). When a new request starts, the token increments. When the response arrives, the service verifies that its dispatch token matches the current active token before mutating state:

```javascript
// Implementation in src/services/tenant.service.js
let currentFarmLoadToken = 0;

export async function switchActiveFarm(farmId) {
  const thisToken = ++currentFarmLoadToken;
  
  // 1. Update active farm pointer immediately
  state.setTenantLoading(true);
  state.setActiveFarmId(farmId);
  events.emit(EVENT_CHANNELS.FARM_CHANGED, { farmId });

  try {
    // 2. Fetch parallel farm datasets
    const [farmMeta, ledger, categoriesData, herd, docs] = await Promise.all([
      fetchFarmById(farmId),
      financeService.loadFinancialLedger(farmId),
      financeService.loadCategoriesAndCustomItems(farmId),
      herdService.loadHerd(farmId),
      documentsService.loadDocuments(farmId)
    ]);

    // 3. Stale Response Guard: Ignore result if a newer switch was initiated
    if (thisToken !== currentFarmLoadToken) {
      console.warn(`[TenantService] Stale response discarded for farm ${farmId} (token ${thisToken} != ${currentFarmLoadToken})`);
      return;
    }

    // 4. Atomic State Update
    state.hydrateFarmData({
      farm: farmMeta,
      ledger,
      categories: categoriesData.categories,
      customItems: categoriesData.customItems,
      categoryMap: categoriesData.categoryMap,
      itemMap: categoriesData.itemMap,
      herd,
      docs
    });

    events.emit(EVENT_CHANNELS.FARM_DATA_LOADED, { farmId, token: thisToken });
  } catch (error) {
    if (thisToken === currentFarmLoadToken) {
      state.setTenantError(error);
      events.emit(EVENT_CHANNELS.FARM_DATA_ERROR, { farmId, error });
    }
  } finally {
    if (thisToken === currentFarmLoadToken) {
      state.setTenantLoading(false);
    }
  }
}
```

### 5.2 AbortController Lifecycle Management

For external API integrations (such as Open-Meteo Weather) and dynamic Global Search, all in-flight HTTP requests must hold an active `AbortController`. When a new fetch is triggered, any pending controller is aborted immediately:

```javascript
// Implementation in src/services/weather.service.js
let activeWeatherAbortController = null;

export async function fetchWeatherTelemetry(params) {
  // Cancel any existing in-flight weather request
  if (activeWeatherAbortController) {
    activeWeatherAbortController.abort('New weather request initiated');
  }
  activeWeatherAbortController = new AbortController();
  const signal = activeWeatherAbortController.signal;

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(params.city)}&count=1&language=pt&format=json`;
    const geoRes = await fetch(geoUrl, { signal });
    if (!geoRes.ok) throw new Error(`Geocoding HTTP ${geoRes.status}`);
    const geoData = await geoRes.json();
    
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error('Cidade não encontrada para previsão climática.');
    }

    const { latitude, longitude } = geoData.results[0];
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=America%2FSao_Paulo`;
    
    const forecastRes = await fetch(forecastUrl, { signal });
    if (!forecastRes.ok) throw new Error(`Forecast HTTP ${forecastRes.status}`);
    const forecastData = await forecastRes.json();

    return transformWeatherPayload(geoData.results[0], forecastData);
  } catch (err) {
    if (err.name === 'AbortError') {
      return null; // Silent cancellation
    }
    throw err;
  } finally {
    activeWeatherAbortController = null;
  }
}
```

### 5.3 Tab Visibility & Session Verification Polling

#### The Legacy Flaw:
The legacy code executed `supabaseClient.auth.getUser()` inside `document.addEventListener('visibilitychange', ...)` and unconditionally signed out the user and wiped the screen on *any* network error or packet drop when returning to the tab.

#### The Resilient Specification:
1. When `document.visibilityState === 'visible'`:
   - Inspect existing cached session timestamp.
   - If token is within valid lifetime (expiry > 5 minutes in future), do not execute blocking network validation.
   - If token is close to expiry or expired, trigger silent background refresh via `supabase.auth.getSession()`.
   - On network error: **DO NOT SIGN OUT**. Transition the UI connectivity status to `Offline` and preserve loaded tenant data in memory.
   - Sign out ONLY when Supabase returns an explicit `400 / 401 Invalid Token` or `USER_DELETED` response.

### 5.4 Network Resilience, Exponential Backoff & Retry Policies

For transient network failures (PostgREST connection drop, Netlify Edge gateway timeouts):
1. **Idempotent Reads (`GET / SELECT`)**:
   - Retry with exponential backoff: `delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 200, 5000)`.
   - Maximum 3 attempts before surfacing a non-blocking retry banner.
2. **Mutations (`POST / INSERT / UPDATE / DELETE`)**:
   - Do NOT automatically retry non-idempotent inserts without idempotency keys to prevent duplicate invoices or cattle records.
   - Surface an actionable error toast to the user with a "Tentar Novamente" button.

### 5.5 Offline Degradation & Read-Only Fallback

```
[Network Status Monitor]
        │
        ├── [online]  ──► Full Read/Write operations enabled. Status pill: "● Online" (Green)
        │
        └── [offline] ──► Read-Only Mode enabled. Status pill: "● Offline" (Amber/Red)
                          ├── Disable form submission buttons with tooltip ("Modo Offline: Conexão necessária para salvar")
                          ├── Allow viewing cached ledger, categories, herd records, documents
                          └── Suppress external Open-Meteo fetches
```

---

## 6. Transactional Integrity & Multi-Entity Operations

### 6.1 NF-e Transaction Pipeline (Party -> Entry -> Line Items)

Financial entry recording in OLHO requires coordinating three relational entities:
1. **`public.parties`**: Supplier / Customer identity.
2. **`public.financial_entries`**: Master transaction header.
3. **`public.financial_entry_items`**: Detail line item with category link.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          NF-E CREATION TRANSACTION                          │
│                                                                             │
│  [Step 1: Upsert Party]                                                     │
│   SELECT id FROM parties WHERE farm_id = :farmId AND name = :partyName      │
│   └── Found -> use party_id; Not Found -> INSERT party -> get party_id      │
│                                                                             │
│  [Step 2: Insert Header]                                                    │
│   INSERT INTO financial_entries (farm_id, party_id, document_number, ...)   │
│   └── RETURNING id AS entry_id                                              │
│                                                                             │
│  [Step 3: Insert Line Items]                                                │
│   INSERT INTO financial_entry_items (financial_entry_id, category_id, ...)  │
│   └── SUCCESS -> Commit in-memory state & Emit ENTRY_CREATED                │
│                                                                             │
│  [Error Handling / Rollback Strategy]                                       │
│   IF Step 3 Fails:                                                          │
│   1. Soft-delete created entry:                                             │
│      UPDATE financial_entries SET deleted_at = now() WHERE id = :entryId    │
│   2. Re-throw descriptive FinanceError('ATOMIC_INSERT_ABORTED')             │
│   3. State Store ignores uncommitted record; UI displays actionable warning  │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Preferred Database RPC Implementation (`create_financial_entry_atomic`):
```sql
CREATE OR REPLACE FUNCTION public.create_financial_entry_atomic(
  p_farm_id UUID,
  p_entry_type TEXT,
  p_document_number TEXT,
  p_issue_date DATE,
  p_party_name TEXT,
  p_total_amount NUMERIC,
  p_description TEXT,
  p_notes TEXT,
  p_source TEXT,
  p_category_id UUID,
  p_category_item_id UUID,
  p_quantity NUMERIC,
  p_unit TEXT,
  p_unit_amount NUMERIC
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_party_id UUID;
  v_entry_id UUID;
  v_item_id UUID;
BEGIN
  -- Verify permission
  IF NOT has_farm_permission(p_farm_id, 'finance.write') THEN
    RAISE EXCEPTION 'Forbidden: user lacks finance.write permission' USING ERRCODE = '42501';
  END IF;

  -- 1. Upsert party if provided
  IF p_party_name IS NOT NULL AND trim(p_party_name) <> '' THEN
    SELECT id INTO v_party_id FROM parties 
    WHERE farm_id = p_farm_id AND lower(name) = lower(trim(p_party_name)) AND deleted_at IS NULL LIMIT 1;
    
    IF v_party_id IS NULL THEN
      INSERT INTO parties (farm_id, name, is_supplier, is_customer)
      VALUES (p_farm_id, trim(p_party_name), (p_entry_type = 'expense'), (p_entry_type = 'revenue'))
      RETURNING id INTO v_party_id;
    END IF;
  END IF;

  -- 2. Insert Entry Header
  INSERT INTO financial_entries (
    farm_id, entry_type, document_number, issue_date, party_id, 
    description, total_amount, notes, source, created_by
  ) VALUES (
    p_farm_id, p_entry_type, p_document_number, p_issue_date, v_party_id,
    p_description, p_total_amount, p_notes, coalesce(p_source, 'manual'), auth.uid()
  ) RETURNING id INTO v_entry_id;

  -- 3. Insert Line Item
  INSERT INTO financial_entry_items (
    financial_entry_id, farm_id, category_id, category_item_id,
    description, quantity, unit, unit_amount, total_amount
  ) VALUES (
    v_entry_id, p_farm_id, p_category_id, p_category_item_id,
    p_description, p_quantity, p_unit, p_unit_amount, p_total_amount
  ) RETURNING id INTO v_item_id;

  RETURN jsonb_build_object(
    'entry_id', v_entry_id,
    'party_id', v_party_id,
    'item_id', v_item_id
  );
END;
$$;
```

### 6.2 Farm Initialization & Multi-Tenant Bootstrap

1. `ensure_my_tenant()`:
   - Validates `auth.uid()`.
   - Creates `profiles` row from `auth.users` metadata if absent.
   - Creates `organizations` row if user owns no organization.
   - Creates initial `farms` row if user has no farm membership.
   - Creates `farm_members` record with status `active`.
   - Binds `owner` role in `role_bindings`.
   - Idempotent and thread-safe via PostgreSQL locks.

### 6.3 Custom Item Remote Synchronization Pipeline

#### The Legacy Defect:
In the legacy codebase, adding custom items called a no-op `salvarEstado()` function, persisting items only in volatile memory. On page refresh, all custom category items were permanently lost.

#### The Integrated Solution:
1. `saveCustomItem(payload)`:
   - Queries `finance_category_items` with `farm_id = :activeFarmId` and `category_id = :categoryId` and `name = :name` to prevent duplicates.
   - Inserts row with `is_custom = true`, `farm_id = :activeFarmId`, `created_at = now()`.
   - Returns created UUID and updates `state.finance.customItems` and `state.finance.itemMap`.
   - Emits `EVENT_CHANNELS.CUSTOM_ITEM_SAVED`.
2. `deleteCustomItem(farmId, itemId)`:
   - Executes `UPDATE finance_category_items SET deleted_at = now() WHERE id = :itemId AND farm_id = :farmId`.
   - Removes item from `state.finance.customItems`.
   - Emits `EVENT_CHANNELS.CUSTOM_ITEM_DELETED`.

### 6.4 Soft-Delete vs Hard-Delete Consistency Matrix

| Entity | Primary Key | Soft Delete Column | Hard DELETE Allowed? | RLS Soft Delete Filter |
|---|---|---|---|---|
| `farms` | `id` (UUID) | `deleted_at` | ❌ Denied | `deleted_at IS NULL` |
| `parties` | `id` (UUID) | `deleted_at` | ❌ Denied | `deleted_at IS NULL` |
| `financial_entries` | `id` (UUID) | `deleted_at` | ❌ Denied | `deleted_at IS NULL` |
| `financial_entry_items` | `id` (UUID) | None (Cascade/Hard) | ✅ Finance Writers | Scoped by `farm_id` |
| `finance_category_items`| `id` (UUID) | `deleted_at` | ❌ Denied | `deleted_at IS NULL` |
| `animals` | `id` (UUID) | `deleted_at` | ❌ Denied | `deleted_at IS NULL` |
| `documents` | `id` (UUID) | `deleted_at` | ❌ Denied | `deleted_at IS NULL` |
| `profiles` | `id` (UUID) | None (Active Auth) | ❌ Denied | Scoped to `auth.uid()` |

---

## 7. Cross-Cutting Concerns & Security Integrations

### 7.1 Multi-Tenant RLS & RBAC Context Enforcement
1. Every PostgREST query generated by Domain Services MUST include `.eq('farm_id', activeFarmId)` as an explicit filter, even though PostgreSQL RLS policies enforce tenant isolation at the database layer. This provides defense-in-depth and leverages database indexing on `farm_id`.
2. UI controls (e.g. farm deletion, custom item removal, member invitation) MUST check user role bindings (`owner`, `manager`, `viewer`) stored in `state.tenant.activeRole` before rendering actionable buttons.

### 7.2 Safe DOM Rendering & CSP Zero-Inline Policy
1. The DOM engine (`src/utils/dom.js`) is the ONLY authorized mechanism for rendering dynamic database records, XML parser outputs, and user inputs into the DOM tree.
2. All 78+ legacy inline event handlers (`onclick="..."`, `onsubmit="..."`) are strictly replaced with programmatic `addEventListener` attachments or root-level event delegation.
3. Content Security Policy in `_headers` strictly bans `'unsafe-inline'` in `script-src`:
   ```http
   Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; credentials: 'include'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://zncniqqaneltlerbgxxj.supabase.co; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
   ```

### 7.3 Brazilian Data Formats, Numeric Precision & Formula Protection
1. **Currency**: All monetary values are stored in PostgreSQL as `NUMERIC(14,2)` and parsed in the client using `parsearMoedaBRL`. Output rendering strictly uses `formatarMoeda` (`R$ 1.234,56`).
2. **Dates**: All dates are stored as ISO `'YYYY-MM-DD'` strings. Calculations and displays strictly use `formatarData` with explicit day, month, and year extraction to prevent UTC-3 Brasília timezone rollback bugs.
3. **CSV Export**: All exports pass cell values through `escapeCsv` to prepend `'` on characters `=, +, -, @, \t, \r` and include `\ufeff` (UTF-8 BOM) with semicolon delimiters.

### 7.4 Global Error Boundary & Centralized Logging Model

```javascript
// Implementation in src/core/logger.js
export const Logger = {
  info(context, message, data = {}) {
    console.info(`[INFO][${context}] ${message}`, data);
  },
  warn(context, message, data = {}) {
    console.warn(`[WARN][${context}] ${message}`, data);
  },
  error(context, message, error = null) {
    console.error(`[ERROR][${context}] ${message}`, error);
    // Future: dispatch to structured observability telemetry endpoint
  }
};
```

---

## 8. Integration Verification & Compliance Matrix

| Subsystem Contract | Target Module | Verification Method | Pass Criteria |
|---|---|---|---|
| **Auth & Session** | `src/services/auth.service.js` | Unit & E2E Test Suite | Clean signin/signup/recovery; zero legacy plaintext storage; graceful visibility handling. |
| **Tenant & Multi-Farm**| `src/services/tenant.service.js`| pgTAP + E2E Farm Switcher | RPC `ensure_my_tenant` succeeds; zero race hazard during rapid farm switching. |
| **Finance & Ledger** | `src/services/finance.service.js`| Integration Tests | Multi-entity NF-e atomic rollback; custom category items persist to Supabase across page reloads. |
| **Herd Management** | `src/services/herd.service.js` | Unit & E2E Livestock CRUD | Animal registration, unique tag validation per farm, KPI calculations, soft delete. |
| **Compliance Docs** | `src/services/documents.service.js`| Unit Tests | Days-to-expiration badge math (`EM_DIA`, `VENCENDO`, `VENCIDO`, `SEM_VALIDADE`). |
| **Weather Telemetry** | `src/services/weather.service.js` | Mock API Tests | `AbortController` cancellation on rapid inputs; Agro alert rule evaluation. |
| **Safe DOM Engine** | `src/utils/dom.js` | AST & XSS Injection Tests | Zero `innerHTML` sinks with dynamic data; zero inline handlers in HTML. |
| **Formula-Safe CSV** | `src/utils/export.js` | Unit Tests with DDE Exploits | Characters `=, +, -, @` neutralized; UTF-8 BOM present; semicolon delimited. |
| **Validators & Masks**| `src/utils/validators.js` | Unit Tests | CPF/CNPJ checksums, password strength, XML parsererror detection, upload limits. |

---
*End of Systems Integration Architecture & Interface Contracts Specification.*

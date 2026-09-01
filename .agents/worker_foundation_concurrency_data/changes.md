# Changes Report — Foundation Concurrency & Data Quality

**Worker**: Foundation Concurrency & Data Quality Worker (`worker_foundation_concurrency_data`)  
**Timestamp**: 2026-08-25T00:00:00Z  
**Status**: IMPLEMENTED  

---

## 1. Summary of Modifications

| File | Scope of Changes | Rationale & Impact |
|---|---|---|
| `src/services/finance.service.js` | Added tenant active farmId guards (`getState().tenant?.activeFarmId === farmId`) inside `loadCategoriesAndCustomItems` and `loadFinancialLedger` before calling `setState(...)`. | Prevents race condition (HIGH-04) where slow/out-of-order responses from a previously queried farm overwrite active farm financial entries upon rapid tenant switching. |
| `src/services/herd.service.js` | Added tenant active farmId guard (`getState().tenant?.activeFarmId === farmId`) inside `loadHerd` before `setState(...)`. | Guarantees herd records and calculated metrics are committed to state only for the currently active farm context. |
| `src/services/documents.service.js` | Added tenant active farmId guard (`getState().tenant?.activeFarmId === farmId`) inside `loadDocuments` before `setState(...)`. | Guarantees compliance records and document statuses are committed only for the active farm. |
| `src/ui/components/search.js` | Implemented `debounce` utility (200ms) and applied it to `registerInput('global-search', ...)` in `initGlobalSearch()`. | Eliminates main-thread stuttering and unnecessary DOM recreation on every keystroke during global search. |
| `src/utils/parsers.js` | Fixed `parseNumeroBR` and `parseMoedaBR` to correctly distinguish thousand dots (e.g. `"1.250"` -> `1250`, `"1.500.000"` -> `1500000`, `"-1.250"` -> `-1250`) from decimal commas (`"1.234,56"` -> `1234.56`, `"45,50"` -> `45.50`) and support parenthetical negative currency (`"(R$ 1.500,00)"` -> `-1500`). | Resolves HIGH-05 fiscal calculation bug where dot-only integer strings were parsed as floats (1000x under-calculation). |
| `src/ui/views/lancar-nf.view.js` | Replaced native `parseFloat` with `parseNumeroBR` for invoice amount (`#nf-valor`) and quantity (`#nf-qtd`) inputs in `salvarNF`. | Ensures Brazilian currency inputs formatted as `"1.500,50"` or `"1.250"` are accurately parsed and persisted to database. |
| `src/ui/views/localizacao.view.js` | Added `validarCoordenadasBR` validation and `parseNumeroBR` parsing to `salvarLocalizacao` and `usarGeolocalizacao`. | Enforces Brazilian coordinate bounds `[-33.75, +5.27]` and `[-73.98, -34.79]` and formats numeric area inputs properly. |
| `src/utils/validators.js` | Implemented authentic Modulo 11 check-digit verification algorithms (`validarCPF`, `validarCNPJ`, `validarDocumento`), `BRAZIL_GEO_BOUNDS` constants, and `validarCoordenadasBR`. | Provides robust data quality validation for tax IDs, rejecting invalid checksums and identical-digit repetitive sequences (`000...`, `111...`), and enforces Brazilian territorial boundaries. |
| `tests/modules.test.mjs` | Added unit tests covering `parseNumeroBR` thousand dots, `validarCPF` Modulo 11, `validarCNPJ` Modulo 11, `validarDocumento`, and `validarCoordenadasBR`. | Extends Tier 1/2 test harness with verified assertion vectors. |
| `tests/empirical-challenger-phase2b.test.mjs` | Added strict assertions that slow out-of-order network responses from inactive farms do not contaminate active farm state across finance, herd, and documents. | Formalizes automated verification of HIGH-04 race condition fix. |
| `tests/adversarial-core-stress.test.mjs` | Added Suite 4 fuzzing 10,000 extreme numeric permutations, 10 identical-digit rejection patterns for CPF/CNPJ, off-by-one check-digit falsifications, and geographic boundary stress. | Hardens data quality against adversarial and malformed inputs. |

---

## 2. Detailed Technical Breakdown

### Concurrency Guards (HIGH-04)
- When switching between farms (e.g. Farm A to Farm B), asynchronous data loading calls are fired. If Farm A's response is delayed and returns after Farm B is active, `getState().tenant.activeFarmId` will equal `'Farm B'`. The check `getState().tenant?.activeFarmId === farmId` evaluates to `false`, safely discarding the stale state update while returning the mapped data to any caller expecting the Promise result.

### Debouncing (HIGH-04)
- A generic 200ms `debounce(fn, delayMs)` timer delays `renderSearchResults()` until the user stops typing, avoiding synchronous array filtering of finance entries, cattle, and documents on every input event.

### Brazilian Numeric Parsing (HIGH-05)
- Standardized parser checks:
  1. Both `,` and `.`: compares indices of `,` and `.` to determine Brazilian standard (dot=thousands, comma=decimals) vs international standard.
  2. Comma only: replaces `,` with `.` and parses float.
  3. Dot only: checks if multiple dots exist (always thousand separators) or if single dot matches `/^[-+]?\d+\.\d{3}$/` (group of 3 digits without decimal comma = thousand separator -> removes dot). Otherwise parses standard decimal float.
  4. Currency parser handles parenthetical negative values like `"(R$ 1.500,00)"` -> `-1500`.

### Modulo 11 Algorithms (HIGH-05 / Data Quality)
- `validarCPF`: Validates 11 digits, rejects all 10 uniform repetition sequences (`00000000000` to `99999999999`), calculates 1st digit with weights 10..2 and 2nd digit with weights 11..2 using $R = \sum \pmod{11}$, $D = R < 2 ? 0 : 11 - R$.
- `validarCNPJ`: Validates 14 digits, rejects all 10 uniform repetition sequences, calculates 1st digit with weights `[5,4,3,2,9,8,7,6,5,4,3,2]` and 2nd digit with weights `[6,5,4,3,2,9,8,7,6,5,4,3,2]`.

### Geographic Boundary Validation
- `BRAZIL_GEO_BOUNDS`: Latitude `[-33.75, +5.27]` (Chuí / RS to Monte Caburaí / RR), Longitude `[-73.98, -34.79]` (Serra do Divisor / AC to Ponta do Seixas / PB).
- Integrated into `usarGeolocalizacao()` and `salvarLocalizacao()`.

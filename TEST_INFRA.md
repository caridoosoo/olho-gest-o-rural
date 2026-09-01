# E2E Test Infra: OLHO Gestão Rural — Generation 3

## Test Philosophy
- **Opaque-box & Requirement-driven**: Derived directly from user requirements (`ORIGINAL_REQUEST.md`) and public API/route contracts, completely independent of internal implementation artifacts.
- **Methodology**: 4-Tier Hierarchical Testing (Category-Partition + Boundary Value Analysis + Pairwise Interaction + Real-World Agribusiness Scenarios) + Tier 5 Adversarial Coverage Hardening.

---

## Feature Inventory & Test Coverage Matrix

| # | Feature | Requirement Source | Tier 1 (Feature) | Tier 2 (Boundary) | Tier 3 (Cross-Feature) | Tier 4 (Agro Scenarios) |
|---|---------|-------------------|:----------------:|:-----------------:|:----------------------:|:-----------------------:|
| 1 | Public Homepage | ORIGINAL_REQUEST §R1, R5 | 5 | 5 | ✓ | ✓ |
| 2 | Auth (Login/Signup/Recovery) | ORIGINAL_REQUEST §R1, R2, R5 | 5 | 5 | ✓ | ✓ |
| 3 | Dashboard Command Center | ORIGINAL_REQUEST §R1, R4, R5 | 5 | 5 | ✓ | ✓ |
| 4 | Lançar NF (XML/Manual) | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 5 | Financeiro / Gráficos | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 6 | Categorias Contábeis | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 7 | Itens Manuais | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 8 | Relatórios & Exportação CSV | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 9 | Clima & Pulverização | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 10 | Localização & Sede | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 11 | Documentos & Compliance | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 12 | Rebanho & Pecuária | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 13 | Perfil & Segurança | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 14 | Smart Map & Piquetes | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 15 | Timeline Operacional | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| 16 | Copilot Agro AI | ORIGINAL_REQUEST §R1, R4 | 5 | 5 | ✓ | ✓ |
| 17 | Subscription & Billing | ORIGINAL_REQUEST §R3 | 5 | 5 | ✓ | ✓ |

---

## Test Architecture & Tiers Definition

- **Tier 1 — Feature Coverage (85 tests)**: 5 happy-path test cases per feature verifying isolated rendering, standard actions, and state changes.
- **Tier 2 — Boundary & Corner Cases (91 tests)**: Edge conditions, empty strings, Brazilian numbers formatting, 10MB file limit, extreme weather Delta T, expired documents, invalid CPF/CNPJ.
- **Tier 3 — Cross-Feature Combinations (17 tests)**: Pairwise flows (e.g. Invoice upload -> Auto-categorization -> Category rollup -> Dashboard KPI update -> Timeline event logged).
- **Tier 4 — Real-World Application Scenarios (10 scenarios)**: End-to-end user workflows (e.g., "Seu Carlos" quarterly tax filing, "Dr. Rodrigo" herd vaccination & compliance check).
- **Tier 5 — Adversarial Coverage Hardening (White-box Red Team)**: Tenant isolation breach attempts (Org A vs Org B), role privilege escalation, direct API bypassing of subscription gating, XSS payloads in invoice fields, CSV formula injection attempts.

---

## Real-World Application Scenarios (Tier 4)

| # | Scenario Name | User Persona & Objective | Features Exercised | Complexity |
|---|---|---|---|---|
| 1 | Safra Ingestion & Tax Filing | Ingest 10 NF-e XML invoices, auto-classify into 27 categories, verify BRL balance and export formula-safe CSV | F4, F5, F6, F8 | High |
| 2 | Cattle Herd Intake & Health Cycle | Register 50 Nelore cattle ear-tags, compute stocking rate (UA/ha), log vaccination docs with expiry alerts | F11, F12, F14 | High |
| 3 | Agro-Climatic Spraying Decision | Evaluate real-time Delta T and wind speed, trigger spraying feasibility alert, recommend Next Best Action | F3, F9, F15 | Medium |
| 4 | Premium Subscription Lifecycle | 14-day trial evaluation -> Checkout via Mercado Pago -> Entitlement activation -> Copilot Agro access | F2, F16, F17 | High |
| 5 | Multi-Tenant Organization Isolation | User in Org A switches to Farm B; verify zero data leakage from Org B to Org A | F2, F3, F10 | Critical |
| 6 | Command Palette Multi-Entity Search | `Ctrl+K` search across invoices, cattle tags, documents, and navigation routes | F3, F4, F11, F12 | Medium |
| 7 | Emergency Sunlight Field Operation | Toggle Field Mode in sunlight; verify $\ge 7:1$ contrast, 48px touch targets, offline cache display | F3, F9, F12 | Medium |
| 8 | Document Expiration & Risk Mitigation | CAR document expires in 10 days; Attention Center triggers alert; Next Best Action prompts renewal | F3, F11, F15 | High |
| 9 | Copilot Agro Operational Consultation | Producer queries pasture carrying capacity and monthly diesel expenses; Copilot replies with exact farm numbers | F4, F12, F16 | High |
| 10 | Security Penetration Resistance | Malicious payloads in invoice descriptions, forged Mercado Pago webhook signatures, unauthorized RLS reads | F2, F3, F17 | Critical |

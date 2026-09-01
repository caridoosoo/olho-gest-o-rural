# OLHO - Design Decisions (Phase 2 Convergence)

This document outlines the final convergence decisions from the Phase 2 visual identity directive.

## 1. Authentication Experience
**Decision: Concept 2 (Final)**
- **Why it won:** The full-bleed cinematic farm photo provides a premium entry point into the ecosystem. The floating live-context cards (Saúde da Fazenda and Clima) effectively communicate that "the system already knows your farm" before the user even logs in, distinguishing it from a generic admin form.
- **Constraints:** Capped at a maximum of 2 context cards. Includes password strength meter, passkey support, social login (Google/Microsoft), and an LGPD/security trust line at the bottom.

## 2. Dashboard Themes
**Decision: One Design, Two Themes (Dark/Light)**
- **Why they are a pair, not a choice:** The shared information architecture (IA) is locked and correct across both. Concept 1's dark treatment and Concept 2/3's light treatment have been converged into a single unified dashboard that supports both light and dark modes, ensuring a consistent production-quality, pixel-consistent system rather than two competing designs.
- **Locked IA:**
  - *Saúde da Fazenda* gauge (large, first viewport) with Financeiro/Rebanho/Operações/Risco breakdown.
  - *AI Brief*, visually distinct from operational widgets.
  - *Clima Atual* with operational context.
  - *Fluxo de Caixa* chart answering real questions (trend vs. period).
  - *Attention Center* with severity tiers (crítico / atenção / monitorando).
  - *Próxima Melhor Ação* as a one-click actionable card.
  - *Metric row + Mapa da Fazenda preview*.

## 3. Public Homepage
**Decision: Dedicated Build Required**
- **Why it needs a dedicated build:** None of the three Phase 1 concepts provided an acceptable public homepage (they reused the auth photo/hero as a backdrop). The homepage serves a distinct purpose ("Vender a visão do produto" - marketing experience) and requires its own dedicated route and visual narrative.
- **Key Elements:**
  - A real, distinct hero image (not the auth photo).
  - Capability storytelling for each area (Intelligence / Farm Operations / Farm Intelligence / Field Experience / Reports) with unique visual treatments.
  - A Trust section (security, RLS/RBAC, LGPD) with real info, no fake logos or invented numbers.
  - The final CTA tied to the brand line: "Veja sua fazenda com outros olhos."
  - Reusing Concept 1/3's connected node/line-over-photo motif specifically for the Intelligence sections as the signature visual element.

## 4. Typography & Icons (Global)
- **Typography:** Two-tier system. Serif is reserved strictly for hero numbers, greetings, and major headlines. Sans-serif for all UI text.
- **Casing:** Sentence case for all Portuguese UI text. Uppercase is strictly restricted to Sidebar group labels (VISÃO GERAL, OPERAÇÕES, FAZENDA, FERRAMENTAS).
- **Icons:** A single custom SVG icon system. No decorative emojis allowed (e.g., 👋 in greetings must be removed).

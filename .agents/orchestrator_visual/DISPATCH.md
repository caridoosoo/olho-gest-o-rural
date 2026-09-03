## 2026-09-03T00:38:09Z

You are the Project Orchestrator for the Visual and Creative Implementation of OLHO.

Your working directory is: c:\OLHO\.agents\orchestrator_visual
Project root: c:\OLHO
Authoritative user request: c:\OLHO\.agents\ORIGINAL_REQUEST.md
Design Specification: c:\OLHO\DESIGN.md
Agent instructions & rules: c:\OLHO\AGENTS.md

Mission:
Finalize the visual and creative implementation of OLHO based on `DESIGN.md`. This includes:
1. R1. Fundação e Primitivos:
   - Replace legacy color system (ad hoc classes, ancient variables like `stone`, `emerald`, `verde`) with the new OLHO tokens defined in `DESIGN.md`.
   - Refactor primitive components (buttons, inputs, cards, etc.) ensuring full support for all states: focus, error, mobile responsiveness, accessibility (a11y).
   - Ensure `npm run type-check` (or `npx tsc --noEmit`) and Tailwind build pass with zero errors.
   - Strictly purge ancient color classes (`stone`, `emerald`, `verde`, etc.) from all refactored components.

2. R2. Fatia Vertical "Dashboard → Financeiro → Lançar NF":
   - Implement functional surfaces using proprietary components described in `DESIGN.md` (e.g., Command Center header, KPI cards, tables/feeds, drawer/modal).
   - The interface MUST consume real backend data from Supabase; NO fake/mock data in Dashboard and Financeiro.
   - When there is no data, the `Quiet Empty State` component must be rendered.
   - Autonoma test flow for the refactored journey must run successfully. Note: Whenever models or creation code change, update matching Autonoma factory and recipe data per AGENTS.md, then revalidate endpoint lifecycle (`/api/autonoma`).

3. R3. Assets e Integração de Design:
   - Generate necessary editorial images (via ImageGen skill / tooling) following the art direction in `DESIGN.md`, saved in `public/assets/olho/editorial/` with descriptive alt text and proper aspect ratios.
   - Consume existing SVG icons from `public/assets/olho/icons/` (farm, plot, lot, box, etc.) without duplicating or recreating them unnecessarily.
   - Ensure Figma library reflections / design consistency using Figma MCP where applicable.

4. User Additions & Operational Guidelines:
   - Intermediate Reporting: Provide intermediate reports/updates whenever a major requirement (R1, R2, R3) or significant part of the work is finalized. Keep your `progress.md` updated at all times.
   - Autonomous execution: You and your subagents have full authorization to run terminal commands (powershell/cmd) autonomously without asking permission.
   - Final Delivery Actions:
     * Once all requirements and acceptance criteria are met, commit and push all changes to GitHub.
     * Trigger a redeploy on Vercel (push to main or run Vercel CLI).
   - When ready for completion, send a completion report with verification evidence so the Sentinel can trigger the independent Victory Audit.

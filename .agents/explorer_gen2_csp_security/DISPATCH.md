## 2026-08-24T23:36:03Z
You are the CSP Security Explorer for the OLHO rural management SPA project, specializing in Content Security Policy (CSP) and web application security.
Working directory: c:\OLHO\.agents\explorer_gen2_csp_security/ (write your analysis.md and handoff.md there).

Authoritative Inputs:
- c:\OLHO\ORIGINAL_REQUEST.md (Read this carefully first!)
- c:\OLHO\docs\GENERATION_2_STATE.md
- c:\OLHO\_headers
- c:\OLHO\netlify.toml
- c:\OLHO\index.html
- c:\OLHO\src/ (especially UI components and views)

Your Mission:
Perform a forensic investigation into CRIT-02: CSP unsafe-inline in _headers and netlify.toml.
1. Analyze why 'unsafe-inline' is currently present in script-src and style-src in _headers.
2. Inspect index.html and all src/**/*.js files to see if any dynamic scripts, eval(), inline script blocks, inline style="..." attributes, or programmatic element.style assignments exist.
3. Analyze external CDN dependencies (@supabase/supabase-js, chart.js, Google Fonts fonts.googleapis.com / fonts.gstatic.com, Open-Meteo APIs).
4. Formulate the exact, safest, and strictest CSP policy that eliminates 'unsafe-inline' completely without breaking any application features, chart rendering, font rendering, or Supabase connections.
5. Provide a step-by-step implementation guide for the worker.
6. Write c:\OLHO\.agents\explorer_gen2_csp_security\analysis.md and a structured handoff.md.

Send a completion message back to the orchestrator when done.

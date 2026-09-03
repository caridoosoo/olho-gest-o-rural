# Design Token Migration Task
# Agent: Frontend Engineer (Gemma 4)
# Objective: Replace all legacy Tailwind aliases with OLHO tokens

## Legacy Tokens to Migrate:

| Old Token | New OLHO Token |
|-----------|----------------|
| `text-stone-500` | `text-olho-ink-600` |
| `text-stone-400` | `text-olho-ink-600` |
| `text-emerald-500`, `text-emerald-400` | `text-olho-pine-700` |
| `text-purple-500`, `text-violet-700` | `text-olho-clay-600` |
| `bg-emerald-500`, `bg-emerald-400` | `bg-olho-pine-700` |
| `bg-purple-500` | `bg-olho-clay-600` |
| `bg-zinc-900`, `bg-emerald-950` | use `bg-olho-pine-900` |
| `text-zinc-*` | use `text-olho-ink-*` |
| `--verde`, `--creme`, `--cinza` | remove (replaced by globals.css) |

## Files to Edit:
1. components/dashboard/weather/*.tsx
2. components/dashboard/timeline/*.tsx
3. components/dashboard/smart-map/*.tsx
4. components/dashboard/copilot/*.tsx
5. components/dashboard/documents/*.tsx
6. components/dashboard/finance/*.tsx
7. components/dashboard/intelligence/*.tsx
8. components/dashboard/herd/*.tsx
9. lib/ai/*.ts
10. lib/validators/*.ts
11. stylesheets/components.css (may delete if tokens are in globals.css)
# Agent instructions

## Autonoma test data

Autonoma is the end-to-end testing system that provisions realistic data before browser scenarios and removes it afterward. Its factories run through this app's own creation paths via the `/api/autonoma` endpoint, so tests exercise the same validation and side effects as production.

Whenever models or the code that creates them change, add or update the matching Autonoma factory and recipe data, then revalidate the endpoint lifecycle.

## gstack (REQUIRED — global install)

This project uses [gstack](https://github.com/garrytan/gstack) for AI-assisted workflows.

**Before doing ANY work, verify gstack is installed.** At least one of these
must exist: `$GSTACK_ROOT`, `~/.config/opencode/skills/gstack` (opencode),
`~/.claude/skills/gstack`, `~/.codex/skills/gstack`, `~/.factory/skills/gstack`,
`~/.kiro/skills/gstack`, `~/.cursor/skills/gstack`.

```powershell
# PowerShell
$roots = @($env:GSTACK_ROOT, "$HOME/.config/opencode/skills/gstack", "$HOME/.claude/skills/gstack") | Where-Object { $_ -and (Test-Path "$_") }
if ($roots) { "GSTACK_OK: $($roots[0])" } else { "GSTACK_MISSING" }
```

```bash
# bash
for _D in "${GSTACK_ROOT:-}" "$HOME/.config/opencode/skills/gstack" "$HOME/.claude/skills/gstack"; do
  [ -n "$_D" ] && [ -d "$_D" ] && { echo "GSTACK_OK: $_D"; break; }
done || echo "GSTACK_MISSING"
```

If GSTACK_MISSING: STOP. Do not proceed. Tell the user:

> gstack is required for all AI-assisted work in this repo.
> Install it (`./setup --host opencode` for opencode users):
> `git clone --depth 1 https://github.com/garrytan/gstack.git ~/gstack && cd ~/gstack && ./setup --host opencode`
> Then restart your AI coding tool.

Do not skip skills, ignore gstack errors, or work around missing gstack.

Using gstack skills (opencode auto-loads `~/.config/opencode/skills/gstack-*/`;
invoke the specialist before the corresponding work):

- security audit → load gstack, run /cso
- code review → load gstack, run /review
- QA test a URL → load gstack, run /qa https://...
- build a feature end-to-end → load gstack, run /autoplan, implement the plan, then run /ship
- plan before building → load gstack, run /office-hours then /autoplan. Save the plan, don't implement.
- debug a bug → load gstack, run /investigate
- web browsing → load gstack, run /browse

## gstack skill discipline (Milestone 5 — permanent)

Use skills to answer a concrete question, never as formality:

- critical code ready → load gstack, run /review
- functional validation → load gstack, run /qa (needs live browser + staging)
- security/authorization change → load gstack, run /cso
- visual change → load gstack, run /design-review (needs live browser)
- unknown-cause bug → load gstack, run /investigate (root cause first, no random tries)
- relevant doc changes → load gstack, run /document-release
- ending long work → load gstack, run /context-save; resuming → /context-restore

Never install tooling automatically without operator approval.
Never change global environment config unless required.

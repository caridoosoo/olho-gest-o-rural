$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
  Write-Error 'BLOCKED: Supabase CLI is not installed or not on PATH. Install it, ensure Docker Desktop is running, then rerun.'
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Error 'BLOCKED: Docker is not installed or not on PATH.'
}
docker info *> $null
if ($LASTEXITCODE -ne 0) { Write-Error 'BLOCKED: Docker engine is not reachable.' }

supabase db reset
if ($LASTEXITCODE -ne 0) { throw 'supabase db reset failed' }

$container = docker ps --format '{{.Names}}' | Select-String 'supabase_db_' | Select-Object -First 1
if (-not $container) { throw 'Local Supabase database container not found after reset.' }
Get-Content -Raw 'supabase/tests/phase3_rls.sql' | docker exec -i $container.ToString().Trim() psql -U postgres -d postgres -v ON_ERROR_STOP=1
if ($LASTEXITCODE -ne 0) { throw 'Phase 3 RLS integration suite failed.' }

supabase db lint
if ($LASTEXITCODE -ne 0) { throw 'supabase db lint failed.' }
Write-Host 'PASS: clean migration, 59 pgTAP assertions, and database lint completed.'

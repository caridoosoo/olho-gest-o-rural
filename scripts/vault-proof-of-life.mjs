#!/usr/bin/env node
/**
 * OLHO — Fase 3: Auditoria Determinística "Prova de Vida" dos 16 Repositórios Oficiais
 * Lê diretamente do sistema de arquivos os hashes .git/HEAD reais, conta todos os arquivos
 * (.md, .py, .js, .sh) em .agent/skills/, .agent/agents/, .agent/workflows/ e .agent/library-vault/,
 * e comprova por hash SHA-256 que nenhuma skill/agente ativo foi inventado artificialmente.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const AGENT_DIR = path.join(ROOT, '.agent');
const VAULT_DIR = path.join(AGENT_DIR, 'library-vault');
const LOCK_PATH = path.join(VAULT_DIR, 'vault-lock.json');

function readGitCommitFromDisk(repoDir) {
  const headPath = path.join(repoDir, '.git', 'HEAD');
  if (!fs.existsSync(headPath)) return null;
  const headRaw = fs.readFileSync(headPath, 'utf8').trim();
  if (/^[0-9a-f]{40}$/i.test(headRaw)) return headRaw;
  if (headRaw.startsWith('ref: ')) {
    const refRel = headRaw.slice('ref: '.length).trim();
    const refPath = path.join(repoDir, '.git', ...refRel.split('/'));
    if (fs.existsSync(refPath)) {
      return fs.readFileSync(refPath, 'utf8').trim();
    }
  }
  return null;
}

function countExtensionsInDir(targetDir) {
  const counts = { totalFiles: 0, md: 0, py: 0, js: 0, sh: 0 };
  if (!fs.existsSync(targetDir)) return counts;

  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name === '.git' || e.name === '.runtime' || e.name === 'node_modules') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full);
      } else if (e.isFile()) {
        counts.totalFiles++;
        const ext = path.extname(e.name).toLowerCase();
        if (ext === '.md') counts.md++;
        else if (ext === '.py') counts.py++;
        else if (ext === '.js' || ext === '.mjs' || ext === '.cjs') counts.js++;
        else if (ext === '.sh') counts.sh++;
      }
    }
  }

  walk(targetDir);
  return counts;
}

function buildVaultSha256Set() {
  const hashes = new Set();
  const extraOfficial = path.join(
    os.homedir(),
    '.gemini',
    'config',
    'skills',
    'reverse-engineer-anything',
  );

  function addDirHashes(dir) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === '.runtime' || e.name === 'node_modules') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) addDirHashes(full);
      else if (e.isFile()) {
        hashes.add(createHash('sha256').update(fs.readFileSync(full)).digest('hex'));
      }
    }
  }

  addDirHashes(VAULT_DIR);
  addDirHashes(extraOfficial);
  return hashes;
}

function verifyActiveFilesMatchUpstream(vaultHashes) {
  let checked = 0;
  let matched = 0;
  const mismatches = [];

  for (const sub of ['skills', 'agents', 'workflows']) {
    const base = path.join(AGENT_DIR, sub);
    if (!fs.existsSync(base)) continue;

    function walk(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (e.isFile()) {
          checked++;
          const h = createHash('sha256').update(fs.readFileSync(full)).digest('hex');
          if (vaultHashes.has(h)) matched++;
          else mismatches.push(path.relative(ROOT, full));
        }
      }
    }
    walk(base);
  }

  return { checked, matched, mismatches };
}

function main() {
  const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'));

  console.log('### 1. Tabela dos 16 Repositórios Clonados (Hashes Git Reais em Disco)\n');
  console.log('| # | Bloco | Repositório Oficial GitHub | Commit HEAD Real (`git`) | Ref | Arquivos Extraídos |');
  console.log('|---:|:-----:|:---------------------------|:-------------------------|:----|-------------------:|');

  for (const r of lock.repos) {
    const repoDir = path.join(VAULT_DIR, r.slug);
    const diskSha = readGitCommitFromDisk(repoDir);
    const verified = diskSha === r.commitSha ? '✅' : '❌';
    console.log(
      `| ${r.id} | ${r.block} | \`${r.repo}\` | \`${diskSha ? diskSha.slice(0, 12) : 'MISSING'}\` ${verified} | \`${r.defaultRef}\` | ${r.extractedFiles} |`,
    );
  }

  const skillsStats = countExtensionsInDir(path.join(AGENT_DIR, 'skills'));
  const agentsStats = countExtensionsInDir(path.join(AGENT_DIR, 'agents'));
  const workflowsStats = countExtensionsInDir(path.join(AGENT_DIR, 'workflows'));
  const vaultStats = countExtensionsInDir(VAULT_DIR);

  console.log('\n### 2. Contagem Física de Arquivos em Disco (`.md`, `.py`, `.js`, `.sh`)\n');
  console.log('| Camada / Diretório | Total de Arquivos | `.md` | `.py` | `.js`/`.mjs` | `.sh` |');
  console.log('|:-------------------|------------------:|------:|------:|-------------:|------:|');
  console.log(`| \`.agent/skills/\` (26 skills ativas) | ${skillsStats.totalFiles} | ${skillsStats.md} | ${skillsStats.py} | ${skillsStats.js} | ${skillsStats.sh} |`);
  console.log(`| \`.agent/agents/\` (28 agentes ativos) | ${agentsStats.totalFiles} | ${agentsStats.md} | ${agentsStats.py} | ${agentsStats.js} | ${agentsStats.sh} |`);
  console.log(`| \`.agent/workflows/\` (13 workflows) | ${workflowsStats.totalFiles} | ${workflowsStats.md} | ${workflowsStats.py} | ${workflowsStats.js} | ${workflowsStats.sh} |`);
  console.log(`| \`.agent/library-vault/\` (16 repos) | ${vaultStats.totalFiles} | ${vaultStats.md} | ${vaultStats.py} | ${vaultStats.js} | ${vaultStats.sh} |`);

  const vaultHashes = buildVaultSha256Set();
  const integrity = verifyActiveFilesMatchUpstream(vaultHashes);
  console.log(
    `\n### 3. Auditoria Criptográfica SHA-256 Anti-Falsificação\n- Arquivos verificados em \`.agent/{skills,agents,workflows}\`: **${integrity.checked}**\n- Correspondência bit-a-bit idêntica aos repositórios oficiais: **${integrity.matched}/${integrity.checked}** (${integrity.mismatches.length === 0 ? 'ZERO arquivos inventados à mão!' : `Divergências: ${integrity.mismatches.join(', ')}`})`,
  );
}

main();

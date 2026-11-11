#!/usr/bin/env node
/**
 * OLHO — Library Vault Official GitHub Cloner
 * Clona os 16 repositórios oficiais diretamente do GitHub via Git Smart HTTP Protocol
 * (info/refs?service=git-upload-pack -> SHA-1 real do HEAD) + codeload.github.com/<sha>,
 * com extração USTAR/PAX resiliente a symlinks POSIX e caminhos longos no Windows.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

const ROOT_DIR = process.cwd();
const VAULT_DIR = path.join(ROOT_DIR, '.agent', 'library-vault');

export const OFFICIAL_REPOS = [
  // BLOCO A — Design AAA, Estética "Anti-AI-Slop" & Direção de Arte
  { id: 1, block: 'A', slug: 'impeccable', repo: 'pbakaus/impeccable', label: 'Impeccable (Paul Bakaus)' },
  { id: 2, block: 'A', slug: 'taste-skill', repo: 'senlindesign/taste-skill', label: 'Taste-Skill (Reductive Design)' },
  { id: 3, block: 'A', slug: 'huashu-design', repo: 'alchaincyf/huashu-design', label: 'Huashu Design' },
  { id: 4, block: 'A', slug: 'ui-ux-pro-max-skill', repo: 'nextlevelbuilder/ui-ux-pro-max-skill', label: 'UI/UX Pro Max' },
  { id: 5, block: 'A', slug: 'anthropics-skills', repo: 'anthropics/skills', label: 'Anthropic Official Skills' },

  // BLOCO B — Performance, Código Impecável (Zero Bugs) & Memória Persistente
  { id: 6, block: 'B', slug: 'vercel-agent-skills', repo: 'vercel-labs/agent-skills', label: 'Vercel Official Agent Skills' },
  { id: 7, block: 'B', slug: 'obra-superpowers', repo: 'obra/superpowers', label: 'Obra Superpowers (TDD)' },
  { id: 8, block: 'B', slug: 'planning-with-files', repo: 'OthmanAdi/planning-with-files', label: 'Planning With Files' },
  { id: 9, block: 'B', slug: 'antigravity-kit', repo: 'vudovn/antigravity-kit', label: 'Antigravity Kit 2.0' },

  // BLOCO C — Segurança Red-Team, Supabase Oficial & Scripts de Engenharia
  { id: 10, block: 'C', slug: 'supabase-agent-skills', repo: 'supabase/agent-skills', label: 'Supabase Official Agent Skills' },
  { id: 11, block: 'C', slug: 'behisecc-claude-skills', repo: 'BehiSecc/awesome-claude-skills', label: 'BehiSecc AppSec & Pentest' },
  { id: 12, block: 'C', slug: 'alireza-claude-skills', repo: 'alirezarezvani/claude-skills', label: 'Alireza Rezvani Skills' },
  { id: 13, block: 'C', slug: 'wshobson-agents', repo: 'wshobson/agents', label: 'Wshobson Specialist Subagents' },

  // BLOCO D — Catálogos Mestres (1.800+ Skills) & Máquina de Vendas CRO
  { id: 14, block: 'D', slug: 'voltagent-skills', repo: 'VoltAgent/awesome-agent-skills', label: 'VoltAgent Official Team Skills' },
  { id: 15, block: 'D', slug: 'sickn33-awesome-skills', repo: 'sickn33/antigravity-awesome-skills', label: 'Sickn33 Antigravity Awesome Skills' },
  { id: 16, block: 'D', slug: 'coreyhaines-marketingskills', repo: 'coreyhaines31/marketingskills', label: 'Corey Haines Marketing & CRO Pack' },
];

async function resolveGitHeadFromSmartHttp(repo) {
  const url = `https://github.com/${repo}.git/info/refs?service=git-upload-pack`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'git/2.47.0 olho-vault-cloner' },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao consultar refs Git de ${repo}`);
  }
  const text = await res.text();
  // Exemplo pkt-line: 00f8<40-hex> HEAD\0multi_ack ... symref=HEAD:refs/heads/main ...
  const headMatch = text.match(/([0-9a-f]{40})\s+HEAD(?:\0|\s|$)/i);
  const symrefMatch = text.match(/symref=HEAD:(refs\/heads\/[^\s\0]+)/);
  if (!headMatch) {
    // Fallback para primeira ref heads/main ou heads/master
    const branchMatch = text.match(/([0-9a-f]{40})\s+(refs\/heads\/(?:main|master))/i);
    if (!branchMatch) {
      throw new Error(`Não foi possível extrair HEAD SHA de ${repo}`);
    }
    return { sha: branchMatch[1], defaultRef: branchMatch[2] };
  }
  return {
    sha: headMatch[1],
    defaultRef: symrefMatch ? symrefMatch[1] : 'refs/heads/main',
  };
}

function parseNullTerminated(buf, start, length) {
  const slice = buf.subarray(start, start + length);
  const nul = slice.indexOf(0);
  return (nul === -1 ? slice : slice.subarray(0, nul)).toString('utf8');
}

function parseOctal(buf, start, length) {
  const raw = parseNullTerminated(buf, start, length).trim();
  if (!raw) return 0;
  return Number.parseInt(raw, 8) || 0;
}

function parsePaxRecords(buf) {
  const text = buf.toString('utf8');
  const out = {};
  let idx = 0;
  while (idx < text.length) {
    const spaceIdx = text.indexOf(' ', idx);
    if (spaceIdx === -1) break;
    const len = Number.parseInt(text.slice(idx, spaceIdx), 10);
    if (!Number.isFinite(len) || len <= 0) break;
    const record = text.slice(spaceIdx + 1, idx + len - 1); // remove trailing \n
    const eqIdx = record.indexOf('=');
    if (eqIdx !== -1) {
      out[record.slice(0, eqIdx)] = record.slice(eqIdx + 1);
    }
    idx += len;
  }
  return out;
}

function toWinSafePath(targetPath) {
  const resolved = path.resolve(targetPath);
  if (process.platform === 'win32' && resolved.length >= 245 && !resolved.startsWith('\\\\?\\')) {
    return `\\\\?\\${resolved}`;
  }
  return resolved;
}

function extractTarBuffer(tarBuf, destDir) {
  let offset = 0;
  let nextPax = {};
  let nextLongName = null;
  const deferredSymlinks = [];
  let extractedFiles = 0;

  while (offset + 512 <= tarBuf.length) {
    const header = tarBuf.subarray(offset, offset + 512);
    offset += 512;

    // Bloco zero (EOF)
    let allZero = true;
    for (let i = 0; i < 512; i++) {
      if (header[i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) continue;

    const name = parseNullTerminated(header, 0, 100);
    const size = parseOctal(header, 124, 12);
    const typeFlag = header[156] === 0 ? '0' : String.fromCharCode(header[156]);
    const linkName = parseNullTerminated(header, 157, 100);
    const magic = parseNullTerminated(header, 257, 6);
    const prefix = magic.startsWith('ustar') ? parseNullTerminated(header, 345, 155) : '';

    const dataStart = offset;
    const dataEnd = offset + size;
    const content = tarBuf.subarray(dataStart, dataEnd);
    offset += Math.ceil(size / 512) * 512;

    if (typeFlag === 'x') {
      nextPax = parsePaxRecords(content);
      continue;
    }
    if (typeFlag === 'g') {
      // pax_global_header (contém o commit SHA do git archive!)
      continue;
    }
    if (typeFlag === 'L') {
      nextLongName = parseNullTerminated(content, 0, content.length);
      continue;
    }

    let fullEntryPath =
      nextPax.path || nextLongName || (prefix ? `${prefix}/${name}` : name);
    const effectiveLinkTarget = nextPax.linkpath || linkName;
    nextPax = {};
    nextLongName = null;

    // Remove o diretório raiz "<repo>-<sha>/" do GitHub archive
    const slashIdx = fullEntryPath.indexOf('/');
    if (slashIdx === -1) continue;
    const relPath = fullEntryPath.slice(slashIdx + 1);
    if (!relPath || relPath === '.' || relPath.includes('..')) continue;

    // Sanitiza nomes inválidos no Windows (: * ? " < > |)
    const sanitizedSegments = relPath
      .split('/')
      .filter(Boolean)
      .map((seg) => seg.replace(/[:*?"<>|]/g, '_'));
    if (sanitizedSegments.length === 0) continue;

    const outPath = path.join(destDir, ...sanitizedSegments);

    if (typeFlag === '5') {
      fs.mkdirSync(toWinSafePath(outPath), { recursive: true });
    } else if (typeFlag === '0' || typeFlag === '') {
      fs.mkdirSync(toWinSafePath(path.dirname(outPath)), { recursive: true });
      fs.writeFileSync(toWinSafePath(outPath), content);
      extractedFiles++;
    } else if (typeFlag === '2' && effectiveLinkTarget) {
      deferredSymlinks.push({ outPath, linkTarget: effectiveLinkTarget });
    }
  }

  // Materializa symlinks internos como cópia real no Windows (sem depender de Admin SeCreateSymbolicLinkPrivilege)
  for (const sym of deferredSymlinks) {
    try {
      const resolvedTarget = path.resolve(path.dirname(sym.outPath), sym.linkTarget);
      if (!resolvedTarget.startsWith(path.resolve(destDir))) continue;
      const safeTarget = toWinSafePath(resolvedTarget);
      if (!fs.existsSync(safeTarget)) continue;
      const stat = fs.statSync(safeTarget);
      if (stat.isFile()) {
        fs.mkdirSync(toWinSafePath(path.dirname(sym.outPath)), { recursive: true });
        fs.copyFileSync(safeTarget, toWinSafePath(sym.outPath));
        extractedFiles++;
      } else if (stat.isDirectory()) {
        fs.cpSync(safeTarget, toWinSafePath(sym.outPath), { recursive: true, force: true });
      }
    } catch {
      // Ignora symlinks quebrados upstream
    }
  }

  return extractedFiles;
}

function writeShallowGitMetadata(destDir, repoUrl, sha, defaultRef) {
  const gitDir = path.join(destDir, '.git');
  const refPath = path.join(gitDir, ...defaultRef.split('/'));
  fs.mkdirSync(path.dirname(refPath), { recursive: true });
  fs.writeFileSync(path.join(gitDir, 'HEAD'), `ref: ${defaultRef}\n`, 'utf8');
  fs.writeFileSync(refPath, `${sha}\n`, 'utf8');
  fs.writeFileSync(
    path.join(gitDir, 'config'),
    `[core]\n\trepositoryformatversion = 0\n\tfilemode = false\n\tbare = false\n[remote "origin"]\n\turl = ${repoUrl}\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n`,
    'utf8',
  );
}

async function cloneOneRepo(entry) {
  const repoUrl = `https://github.com/${entry.repo}.git`;
  const destDir = path.join(VAULT_DIR, entry.slug);

  const { sha, defaultRef } = await resolveGitHeadFromSmartHttp(entry.repo);
  const codeloadUrl = `https://codeload.github.com/${entry.repo}/tar.gz/${sha}`;

  const archiveRes = await fetch(codeloadUrl, {
    headers: { 'User-Agent': 'git/2.47.0 olho-vault-cloner' },
    redirect: 'follow',
  });
  if (!archiveRes.ok) {
    throw new Error(`HTTP ${archiveRes.status} ao baixar tarball ${codeloadUrl}`);
  }

  const gzBuf = Buffer.from(await archiveRes.arrayBuffer());
  const tarballSha256 = createHash('sha256').update(gzBuf).digest('hex');
  const tarBuf = gunzipSync(gzBuf);

  if (fs.existsSync(destDir)) {
    fs.rmSync(destDir, { recursive: true, force: true });
  }
  fs.mkdirSync(destDir, { recursive: true });

  const extractedFiles = extractTarBuffer(tarBuf, destDir);
  writeShallowGitMetadata(destDir, repoUrl, sha, defaultRef);

  return {
    id: entry.id,
    block: entry.block,
    slug: entry.slug,
    repo: entry.repo,
    label: entry.label,
    url: `https://github.com/${entry.repo}`,
    commitSha: sha,
    shortSha: sha.slice(0, 8),
    defaultRef,
    tarballBytes: gzBuf.length,
    tarballSha256,
    extractedFiles,
    clonedAt: new Date().toISOString(),
  };
}

async function main() {
  fs.mkdirSync(VAULT_DIR, { recursive: true });
  const results = [];

  // Clona em lotes de 4 em paralelo para velocidade máxima e estabilidade de rede
  const concurrency = 4;
  for (let i = 0; i < OFFICIAL_REPOS.length; i += concurrency) {
    const batch = OFFICIAL_REPOS.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (entry) => {
        const started = Date.now();
        const info = await cloneOneRepo(entry);
        const ms = Date.now() - started;
        console.log(
          `[OK #${String(info.id).padStart(2, '0')}] ${info.repo.padEnd(38)} @ ${info.shortSha} | ${String(info.extractedFiles).padStart(5)} files | ${(info.tarballBytes / 1024 / 1024).toFixed(2)} MB (${ms}ms)`,
        );
        return info;
      }),
    );
    results.push(...batchResults);
  }

  results.sort((a, b) => a.id - b.id);
  const lockPath = path.join(VAULT_DIR, 'vault-lock.json');
  fs.writeFileSync(lockPath, JSON.stringify({ generatedAt: new Date().toISOString(), repos: results }, null, 2), 'utf8');
  console.log(`\nConcluído! ${results.length}/16 repositórios oficiais clonados em ${VAULT_DIR}`);
}

main().catch((err) => {
  console.error('FALHA NA CLONAGEM:', err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * OLHO — Buscador & Ativador Instantâneo do Library Vault (2.000+ Skills)
 * Uso:
 *   npm run skills:search -- <termo>
 *   npm run skills:activate -- <caminho-relativo-no-vault> [nome-destino]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const VAULT_DIR = path.join(ROOT, '.agent', 'library-vault');
const ACTIVE_SKILLS_DIR = path.join(ROOT, '.agent', 'skills');
const INDEX_CACHE_PATH = path.join(VAULT_DIR, '.vault-skills-index.json');

function extractFrontmatterSummary(content) {
  const lines = content.split(/\r?\n/).slice(0, 30);
  let name = '';
  let description = '';
  for (const line of lines) {
    if (!name && /^name:\s*(.+)$/i.test(line)) {
      name = line.replace(/^name:\s*/i, '').replace(/^['"]|['"]$/g, '').trim();
    }
    if (!description && /^description:\s*(.+)$/i.test(line)) {
      description = line.replace(/^description:\s*/i, '').replace(/^['"]|['"]$/g, '').trim();
    }
  }
  if (!description) {
    const firstPara = lines.find(
      (l) => l.trim().length > 20 && !l.startsWith('#') && !l.startsWith('---'),
    );
    description = firstPara ? firstPara.trim().slice(0, 180) : '';
  }
  return { name, description };
}

function buildVaultIndex() {
  if (!fs.existsSync(VAULT_DIR)) {
    throw new Error(`Vault não encontrado em ${VAULT_DIR}. Rode node scripts/clone-library-vault.mjs primeiro.`);
  }

  const entries = [];
  const seenSkillDirs = new Set();

  function walk(dir, depth = 0) {
    if (depth > 6) return;
    let list;
    try {
      list = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const item of list) {
      if (item.name === '.git' || item.name === 'node_modules' || item.name === '.runtime') continue;
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        walk(full, depth + 1);
      } else if (item.isFile() && item.name === 'SKILL.md') {
        const skillDir = path.dirname(full);
        const relDir = path.relative(VAULT_DIR, skillDir).replace(/\\/g, '/');
        if (seenSkillDirs.has(relDir)) continue;
        seenSkillDirs.add(relDir);

        const raw = fs.readFileSync(full, 'utf8');
        const meta = extractFrontmatterSummary(raw);
        const slug = meta.name || path.basename(skillDir);
        const repoSlug = relDir.split('/')[0];
        entries.push({
          slug,
          repoSlug,
          relDir,
          description: meta.description.slice(0, 220),
        });
      }
    }
  }

  walk(VAULT_DIR, 0);
  const payload = {
    indexedAt: new Date().toISOString(),
    totalSkills: entries.length,
    entries,
  };
  fs.writeFileSync(INDEX_CACHE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

function loadOrBuildIndex(forceRebuild = false) {
  if (!forceRebuild && fs.existsSync(INDEX_CACHE_PATH)) {
    return JSON.parse(fs.readFileSync(INDEX_CACHE_PATH, 'utf8'));
  }
  return buildVaultIndex();
}

function activateSkill(targetQuery, customDestName) {
  const index = loadOrBuildIndex(false);
  const exact =
    index.entries.find((e) => e.relDir === targetQuery) ||
    index.entries.find((e) => e.slug.toLowerCase() === targetQuery.toLowerCase());

  if (!exact) {
    console.error(`Skill "${targetQuery}" não encontrada no Vault. Use "npm run skills:search -- <termo>".`);
    process.exit(1);
  }

  const srcDir = path.join(VAULT_DIR, ...exact.relDir.split('/'));
  const destName = customDestName || path.basename(srcDir);
  const destDir = path.join(ACTIVE_SKILLS_DIR, destName);

  fs.rmSync(destDir, { recursive: true, force: true });
  fs.cpSync(srcDir, destDir, { recursive: true });
  console.log(`✅ Skill ativada com sucesso!`);
  console.log(`   Origem Vault : .agent/library-vault/${exact.relDir}`);
  console.log(`   Camada Ativa : .agent/skills/${destName}`);
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--activate') {
    if (!args[1]) {
      console.error('Uso: npm run skills:activate -- <slug-ou-relDir> [nome-destino]');
      process.exit(1);
    }
    activateSkill(args[1], args[2]);
    return;
  }

  const force = args.includes('--rebuild');
  const terms = args.filter((a) => a !== '--rebuild').map((t) => t.toLowerCase());
  const index = loadOrBuildIndex(force);

  console.log(`📚 OLHO Library Vault Index — Total catalogado: ${index.totalSkills} skills reais em disco\n`);

  if (terms.length === 0) {
    console.log('Uso: npm run skills:search -- <termo>   (ex.: npm run skills:search -- postgres rls)');
    console.log('     npm run skills:activate -- <relDir> [nome-destino]');
    return;
  }

  const scored = [];
  for (const item of index.entries) {
    const hay = `${item.slug} ${item.relDir} ${item.description}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (item.slug.toLowerCase() === t) score += 10;
      else if (item.slug.toLowerCase().includes(t)) score += 5;
      else if (hay.includes(t)) score += 2;
    }
    if (score > 0) scored.push({ ...item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 20);
  console.log(`Encontradas ${scored.length} skills para "${terms.join(' ')}" (exibindo top ${top.length}):\n`);
  for (const m of top) {
    console.log(`  • [${m.slug}]  (.agent/library-vault/${m.relDir})`);
    if (m.description) {
      console.log(`    ${m.description}`);
    }
  }
  console.log(`\nPara ativar com 1 comando: npm run skills:activate -- <caminho-relativo-acima>`);
}

main();

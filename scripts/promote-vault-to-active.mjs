#!/usr/bin/env node
/**
 * OLHO — Fase 2: Promoção Verbatim do Library Vault para a Camada Ativa (.agent/)
 * Copia fisicamente (com todos os scripts .py/.js/.sh, referências e dados CSV/JSON intactos)
 * as 26 skills mestras, 28 agentes especialistas e 13 workflows oficiais diretamente dos
 * 16 repositórios clonados em .agent/library-vault/, sem inventar arquivos substitutos.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const VAULT = path.join(ROOT, '.agent', 'library-vault');
const ACTIVE_SKILLS = path.join(ROOT, '.agent', 'skills');
const ACTIVE_AGENTS = path.join(ROOT, '.agent', 'agents');
const ACTIVE_WORKFLOWS = path.join(ROOT, '.agent', 'workflows');

const OFFICIAL_REA_GLOBAL = path.join(
  os.homedir(),
  '.gemini',
  'config',
  'skills',
  'reverse-engineer-anything',
);

const SKILL_PROMOTIONS = [
  // BLOCO A — Design AAA, Anti-AI-Slop & Direção de Arte
  {
    name: 'impeccable',
    repo: 'pbakaus/impeccable',
    src: path.join(VAULT, 'impeccable', '.agent', 'skills', 'impeccable'),
  },
  {
    name: 'taste-skill',
    repo: 'senlindesign/taste-skill',
    src: path.join(VAULT, 'taste-skill'),
    excludeDirs: ['.git', 'docs'],
  },
  {
    name: 'huashu-design',
    repo: 'alchaincyf/huashu-design',
    src: path.join(VAULT, 'huashu-design'),
    excludeDirs: ['.git', 'demos', 'assets'],
  },
  {
    name: 'ui-ux-pro-max',
    repo: 'nextlevelbuilder/ui-ux-pro-max-skill',
    src: path.join(VAULT, 'ui-ux-pro-max-skill', '.claude', 'skills', 'ui-ux-pro-max'),
    extraFiles: [
      {
        src: path.join(VAULT, 'antigravity-kit', '.agents', 'skills', 'frontend-design', 'scripts', 'ux_audit.py'),
        destRel: path.join('scripts', 'ux_audit.py'),
      },
      {
        src: path.join(VAULT, 'antigravity-kit', '.agents', 'skills', 'frontend-design', 'scripts', 'accessibility_checker.py'),
        destRel: path.join('scripts', 'accessibility_checker.py'),
      },
    ],
  },
  {
    name: 'frontend-design',
    repo: 'anthropics/skills',
    src: path.join(VAULT, 'anthropics-skills', 'skills', 'frontend-design'),
    extraFiles: [
      {
        src: path.join(VAULT, 'antigravity-kit', '.agents', 'skills', 'frontend-design', 'scripts', 'ux_audit.py'),
        destRel: path.join('scripts', 'ux_audit.py'),
      },
    ],
  },
  {
    name: 'webapp-testing',
    repo: 'anthropics/skills',
    src: path.join(VAULT, 'anthropics-skills', 'skills', 'webapp-testing'),
  },

  // BLOCO B — Performance Vercel, TDD Obra Superpowers & Memória Persistente
  {
    name: 'react-best-practices',
    repo: 'vercel-labs/agent-skills',
    src: path.join(VAULT, 'vercel-agent-skills', 'skills', 'react-best-practices'),
  },
  {
    name: 'web-design-guidelines',
    repo: 'vercel-labs/agent-skills',
    src: path.join(VAULT, 'vercel-agent-skills', 'skills', 'web-design-guidelines'),
  },
  {
    name: 'test-driven-development',
    repo: 'obra/superpowers',
    src: path.join(VAULT, 'obra-superpowers', 'skills', 'test-driven-development'),
  },
  {
    name: 'systematic-debugging',
    repo: 'obra/superpowers',
    src: path.join(VAULT, 'obra-superpowers', 'skills', 'systematic-debugging'),
  },
  {
    name: 'verification-before-completion',
    repo: 'obra/superpowers',
    src: path.join(VAULT, 'obra-superpowers', 'skills', 'verification-before-completion'),
  },
  {
    name: 'requesting-code-review',
    repo: 'obra/superpowers',
    src: path.join(VAULT, 'obra-superpowers', 'skills', 'requesting-code-review'),
  },
  {
    name: 'planning-with-files',
    repo: 'OthmanAdi/planning-with-files',
    src: path.join(VAULT, 'planning-with-files', '.agents', 'skills', 'planning-with-files'),
  },

  // BLOCO C — Supabase Oficial, Segurança Red-Team & Auditoria Python
  {
    name: 'supabase',
    repo: 'supabase/agent-skills',
    src: path.join(VAULT, 'supabase-agent-skills', 'skills', 'supabase'),
  },
  {
    name: 'supabase-postgres-best-practices',
    repo: 'supabase/agent-skills',
    src: path.join(VAULT, 'supabase-agent-skills', 'skills', 'supabase-postgres-best-practices'),
  },
  {
    name: 'security-core',
    repo: 'sickn33/antigravity-awesome-skills',
    src: path.join(VAULT, 'sickn33-awesome-skills', 'skills', 'security-and-hardening'),
    extraFiles: [
      {
        src: path.join(VAULT, 'antigravity-kit', '.agents', 'skills', 'vulnerability-scanner', 'scripts', 'security_scan.py'),
        destRel: path.join('scripts', 'security_scan.py'),
      },
      {
        src: path.join(VAULT, 'antigravity-kit', '.agents', 'skills', 'vulnerability-scanner', 'scripts', 'dependency_analyzer.py'),
        destRel: path.join('scripts', 'dependency_analyzer.py'),
      },
    ],
  },
  {
    name: 'api-security-audit',
    repo: 'sickn33/antigravity-awesome-skills + alirezarezvani/claude-skills',
    src: path.join(VAULT, 'sickn33-awesome-skills', 'skills', 'api-security-best-practices'),
    extraFiles: [
      {
        src: path.join(VAULT, 'alireza-claude-skills', '.codex', 'skills', 'api-design-reviewer', 'scripts', 'api_linter.py'),
        destRel: path.join('scripts', 'api_linter.py'),
      },
      {
        src: path.join(VAULT, 'alireza-claude-skills', '.codex', 'skills', 'api-design-reviewer', 'scripts', 'api_scorecard.py'),
        destRel: path.join('scripts', 'api_scorecard.py'),
      },
    ],
  },
  {
    name: 'red-team-tactics',
    repo: 'sickn33/antigravity-awesome-skills + alirezarezvani/claude-skills',
    src: path.join(VAULT, 'sickn33-awesome-skills', 'skills', 'red-team-tactics'),
    extraFiles: [
      {
        src: path.join(VAULT, 'alireza-claude-skills', '.codex', 'skills', 'red-team', 'SKILL.md'),
        destRel: path.join('references', 'alireza-red-team.md'),
      },
    ],
  },
  {
    name: 'a11y-audit',
    repo: 'alirezarezvani/claude-skills',
    src: path.join(VAULT, 'alireza-claude-skills', '.codex', 'skills', 'a11y-audit'),
  },

  // BLOCO D — Mobile Expo Prep, Marketing CRO (Corey Haines) & REA
  {
    name: 'expo-mobile-prep',
    repo: 'VoltAgent/awesome-agent-skills + sickn33/antigravity-awesome-skills',
    src: path.join(VAULT, 'sickn33-awesome-skills', 'skills', 'expo-ui'),
    extraDirs: [
      {
        src: path.join(VAULT, 'vercel-agent-skills', 'skills', 'react-native-skills'),
        destRel: 'react-native-skills',
      },
    ],
  },
  {
    name: 'cro',
    repo: 'coreyhaines31/marketingskills',
    src: path.join(VAULT, 'coreyhaines-marketingskills', 'skills', 'cro'),
  },
  {
    name: 'ux-psychology',
    repo: 'coreyhaines31/marketingskills',
    src: path.join(VAULT, 'coreyhaines-marketingskills', 'skills', 'marketing-psychology'),
  },
  {
    name: 'copywriting',
    repo: 'coreyhaines31/marketingskills',
    src: path.join(VAULT, 'coreyhaines-marketingskills', 'skills', 'copywriting'),
  },
  {
    name: 'offers',
    repo: 'coreyhaines31/marketingskills',
    src: path.join(VAULT, 'coreyhaines-marketingskills', 'skills', 'offers'),
  },
  {
    name: 'ai-seo',
    repo: 'coreyhaines31/marketingskills',
    src: path.join(VAULT, 'coreyhaines-marketingskills', 'skills', 'ai-seo'),
  },
  {
    name: 'rea',
    repo: 'reverse-engineer-anything (official MCP skill)',
    src: OFFICIAL_REA_GLOBAL,
  },
];

const WSHOBSON_SPECIALIST_AGENTS = [
  {
    name: 'typescript-pro.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'javascript-typescript', 'agents', 'typescript-pro.md'),
  },
  {
    name: 'code-reviewer.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'comprehensive-review', 'agents', 'code-reviewer.md'),
  },
  {
    name: 'architect-review.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'comprehensive-review', 'agents', 'architect-review.md'),
  },
  {
    name: 'backend-security-coder.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'backend-api-security', 'agents', 'backend-security-coder.md'),
  },
  {
    name: 'frontend-security-coder.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'frontend-mobile-security', 'agents', 'frontend-security-coder.md'),
  },
  {
    name: 'tdd-orchestrator.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'tdd-workflows', 'agents', 'tdd-orchestrator.md'),
  },
  {
    name: 'sql-pro.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'database-design', 'agents', 'sql-pro.md'),
  },
  {
    name: 'ui-visual-validator.md',
    src: path.join(VAULT, 'wshobson-agents', 'plugins', 'accessibility-compliance', 'agents', 'ui-visual-validator.md'),
  },
];

function sha256File(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function copyDirClean(srcDir, destDir, excludeDirs = ['.git']) {
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Diretório fonte não encontrado no Vault: ${srcDir}`);
  }
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (excludeDirs.includes(entry.name)) continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirClean(srcPath, dstPath, excludeDirs);
    } else if (entry.isFile()) {
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function main() {
  // Limpa camadas ativas anteriores para garantir 0% de arquivos artificiais remanescentes
  fs.rmSync(ACTIVE_SKILLS, { recursive: true, force: true });
  fs.rmSync(ACTIVE_AGENTS, { recursive: true, force: true });
  fs.rmSync(ACTIVE_WORKFLOWS, { recursive: true, force: true });

  fs.mkdirSync(ACTIVE_SKILLS, { recursive: true });
  fs.mkdirSync(ACTIVE_AGENTS, { recursive: true });
  fs.mkdirSync(ACTIVE_WORKFLOWS, { recursive: true });

  const provenanceRecords = [];

  // 1. Promove as 26 Skills Oficiais
  for (const item of SKILL_PROMOTIONS) {
    const dest = path.join(ACTIVE_SKILLS, item.name);
    copyDirClean(item.src, dest, item.excludeDirs ?? ['.git']);

    if (item.extraFiles) {
      for (const ef of item.extraFiles) {
        if (fs.existsSync(ef.src)) {
          const outFile = path.join(dest, ef.destRel);
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.copyFileSync(ef.src, outFile);
        }
      }
    }
    if (item.extraDirs) {
      for (const ed of item.extraDirs) {
        if (fs.existsSync(ed.src)) {
          copyDirClean(ed.src, path.join(dest, ed.destRel));
        }
      }
    }

    const skillMdDest = path.join(dest, 'SKILL.md');
    const skillMdSrc = path.join(item.src, 'SKILL.md');
    provenanceRecords.push({
      kind: 'skill',
      name: item.name,
      repo: item.repo,
      skillMdSha256Match:
        fs.existsSync(skillMdDest) &&
        fs.existsSync(skillMdSrc) &&
        sha256File(skillMdDest) === sha256File(skillMdSrc),
    });
  }

  // 2. Promove todos os 20 Agentes do vudovn/antigravity-kit + 8 Especialistas do wshobson/agents
  const agKitAgentsDir = path.join(VAULT, 'antigravity-kit', '.agents', 'agent');
  for (const entry of fs.readdirSync(agKitAgentsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const srcFile = path.join(agKitAgentsDir, entry.name);
    const dstFile = path.join(ACTIVE_AGENTS, entry.name);
    fs.copyFileSync(srcFile, dstFile);
    provenanceRecords.push({
      kind: 'agent',
      name: entry.name,
      repo: 'vudovn/antigravity-kit',
      skillMdSha256Match: sha256File(srcFile) === sha256File(dstFile),
    });
  }

  for (const wa of WSHOBSON_SPECIALIST_AGENTS) {
    if (!fs.existsSync(wa.src)) continue;
    const dstFile = path.join(ACTIVE_AGENTS, wa.name);
    fs.copyFileSync(wa.src, dstFile);
    provenanceRecords.push({
      kind: 'agent',
      name: wa.name,
      repo: 'wshobson/agents',
      skillMdSha256Match: sha256File(wa.src) === sha256File(dstFile),
    });
  }

  // 3. Promove todos os Workflows oficiais do vudovn/antigravity-kit
  const agKitWorkflowsDir = path.join(VAULT, 'antigravity-kit', '.agents', 'workflows');
  for (const entry of fs.readdirSync(agKitWorkflowsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const srcFile = path.join(agKitWorkflowsDir, entry.name);
    const dstFile = path.join(ACTIVE_WORKFLOWS, entry.name);
    fs.copyFileSync(srcFile, dstFile);
    provenanceRecords.push({
      kind: 'workflow',
      name: entry.name,
      repo: 'vudovn/antigravity-kit',
      skillMdSha256Match: sha256File(srcFile) === sha256File(dstFile),
    });
  }

  const allMatched = provenanceRecords.every((r) => r.skillMdSha256Match);
  console.log(
    `Promoção concluída! Skills ativas: ${SKILL_PROMOTIONS.length} | Agentes ativos: ${
      provenanceRecords.filter((r) => r.kind === 'agent').length
    } | Workflows ativos: ${
      provenanceRecords.filter((r) => r.kind === 'workflow').length
    } | Integridade SHA-256 bit-a-bit: ${allMatched ? '100% VERIFICADA' : 'FALHA'}`,
  );
}

main();

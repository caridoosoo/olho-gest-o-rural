/**
 * Comprehensive Multi-Suite Verification Runner
 * Author: Challenger 1 (CRIT-02 Strict CSP Remediation)
 * 
 * Sequentially loads and runs:
 * 1. .agents/challenger_crit02_1/empirical-csp-adversarial.test.mjs
 * 2. tests/security.test.mjs
 * 3. tests/adversarial-security.test.mjs
 * 4. tests/modules.test.mjs
 * 5. tests/adversarial-core-stress.test.mjs
 * 6. tests/empirical-challenger-phase2b.test.mjs
 */

import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT_DIR = process.cwd();

const suites = [
  path.join(ROOT_DIR, '.agents', 'challenger_crit02_1', 'empirical-csp-adversarial.test.mjs'),
  path.join(ROOT_DIR, 'tests', 'security.test.mjs'),
  path.join(ROOT_DIR, 'tests', 'adversarial-security.test.mjs'),
  path.join(ROOT_DIR, 'tests', 'modules.test.mjs'),
  path.join(ROOT_DIR, 'tests', 'adversarial-core-stress.test.mjs'),
  path.join(ROOT_DIR, 'tests', 'empirical-challenger-phase2b.test.mjs')
];

async function runAll() {
  console.log('🚀 Starting Full Empirical Verification Run...\n');
  let totalSuites = suites.length;
  let passedSuites = 0;

  for (const suitePath of suites) {
    const filename = path.basename(suitePath);
    console.log(`\n======================================================`);
    console.log(`▶️ RUNNING SUITE: ${filename}`);
    console.log(`======================================================`);
    try {
      await import(pathToFileURL(suitePath).href);
      passedSuites++;
      console.log(`\n✅ SUITE PASSED: ${filename}`);
    } catch (err) {
      console.error(`\n❌ SUITE FAILED: ${filename}`);
      console.error(err);
      process.exitCode = 1;
      return;
    }
  }

  console.log('\n======================================================');
  console.log(`🎉 ALL ${passedSuites}/${totalSuites} TEST SUITES PASSED PERFECTLY!`);
  console.log('======================================================\n');
}

runAll().catch(err => {
  console.error('Fatal Runner Error:', err);
  process.exitCode = 1;
});

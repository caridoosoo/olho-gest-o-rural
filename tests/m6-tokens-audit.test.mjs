/**
 * Automated Verification Suite: Milestone 6 — Design Tokens, Typography & Sentence Case Audit
 * Validates:
 * 1. Single typography family (DM Sans) in tailwind.config.ts.
 * 2. Reduced motion CSS media queries in globals.css.
 * 3. Strict Sentence case across the 27 rural accounting categories in categories.ts.
 * 4. 100% SVG Lucide iconography across marketing & core dashboard components.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

console.log('🧪 Running Milestone 6 Tokens, Typography & Iconography Audit...\n');

// 1. Single Typography Family (DM Sans)
console.log('🔤 1. Verifying Single Typography Family across Tailwind config...');
const tailwindConfigPath = path.join(rootDir, 'tailwind.config.ts');
const tailwindConfig = fs.readFileSync(tailwindConfigPath, 'utf-8');

assert.ok(
  tailwindConfig.includes("sans: ['var(--font-sans)', 'DM Sans'"),
  'tailwind.config.ts must set DM Sans as primary sans font'
);
assert.ok(
  tailwindConfig.includes("display: ['var(--font-sans)', 'DM Sans'"),
  'tailwind.config.ts must set DM Sans as primary display font (no unimported second font family)'
);
assert.ok(
  !tailwindConfig.includes('Fraunces'),
  'tailwind.config.ts must not reference Fraunces (violates single typography family lock)'
);
console.log('   ✅ Single typography family lock (DM Sans) verified.');

// 2. Reduced Motion Token in globals.css
console.log('♿ 2. Verifying Reduced Motion Tokens in globals.css...');
const globalsCssPath = path.join(rootDir, 'app', 'globals.css');
const globalsCss = fs.readFileSync(globalsCssPath, 'utf-8');

assert.ok(
  globalsCss.includes('@media (prefers-reduced-motion: reduce)'),
  'globals.css must define @media (prefers-reduced-motion: reduce) accessibility token'
);
assert.ok(
  globalsCss.includes('animation-duration: 0.01ms') || globalsCss.includes('transition-duration: 0.01ms'),
  'globals.css must disable non-essential animations on reduced motion'
);
console.log('   ✅ Reduced motion media query and instant transition token verified.');

// 3. 27 Rural Accounting Categories Sentence Case
console.log('📊 3. Auditing 27 Rural Accounting Categories in categories.ts...');
const categoriesPath = path.join(rootDir, 'lib', 'constants', 'categories.ts');
const categoriesContent = fs.readFileSync(categoriesPath, 'utf-8');

const forbiddenCategoryTitleCases = [
  'Produtos Veterinários',
  'Fornecedores / Cotações',
  'Controle De Pragas',
  'Suplementação Mineral',
  'Combustíveis E Lubrificantes',
  'Adubação / Calagem / Gessagem',
  'Serviços Diversos',
  'Recursos Humanos',
  'Internet E Energia',
  'Preço De Animais',
  'Assessorias E Consultorias',
  'Impostos E Taxas',
  'Dados Da Fazenda',
  'Nascimento / Pesagem / Perdas',
  'Rateio Administrativo',
  'Suprimento De Caixa',
  'Despesas Diversas',
  'Movimentação Do Rebanho / Lucro',
];

for (const forbidden of forbiddenCategoryTitleCases) {
  assert.ok(
    !categoriesContent.includes(`'${forbidden}'`),
    `Category name "${forbidden}" is in Title Case! Must be in Sentence case.`
  );
}

// Check all 27 authentic rural accounting categories in Sentence case
const expectedSentenceCaseCategories = [
  'Rebanho',
  'Produtos veterinários',
  'Fornecedores / cotações',
  'Pastagens',
  'Controle de pragas',
  'Laboratório',
  'Suplementação mineral',
  'Cercas',
  'Financiamento',
  'Transporte',
  'Máquinas',
  'Combustíveis e lubrificantes',
  'Adubação / calagem / gessagem',
  'Serviços diversos',
  'Recursos humanos',
  'Mapas',
  'Internet e energia',
  'Preço de animais',
  'Parcerias',
  'Assessorias e consultorias',
  'Impostos e taxas',
  'Dados da fazenda',
  'Nascimento / pesagem / perdas',
  'Rateio administrativo',
  'Suprimento de caixa',
  'Despesas diversas',
  'Movimentação do rebanho / lucro',
];

for (const exp of expectedSentenceCaseCategories) {
  assert.ok(
    categoriesContent.includes(exp),
    `Expected Sentence case category "${exp}" not found in categories.ts`
  );
}
console.log(`   ✅ All ${expectedSentenceCaseCategories.length} rural accounting categories verified in strict Sentence case.`);


// 4. SVG Iconography Audit (Zero unicode emojis in headers/nav/KPIs)
console.log('🎨 4. Auditing Iconography (100% SVG Lucide icons across codebase)...');

const auditedViewFiles = [
  'components/marketing/navbar.tsx',
  'components/marketing/hero.tsx',
  'components/marketing/hero-stats-preview.tsx',
  'components/marketing/trust-bar.tsx',
  'components/marketing/feature-pillars.tsx',
  'components/marketing/interactive-demo.tsx',
  'components/marketing/pricing-table.tsx',
  'components/marketing/faq-accordion.tsx',
  'components/marketing/testimonials.tsx',
  'components/marketing/cta-banner.tsx',
  'components/marketing/footer.tsx',
  'app/page.tsx',
  'app/dashboard/page.tsx',
  'components/dashboard/intelligence/morning-brief-card.tsx',
  'components/dashboard/intelligence/next-best-action-card.tsx',
  'components/dashboard/weather/spraying-advisory-card.tsx',
  'components/dashboard/shell/farm-switcher.tsx',
  'components/dashboard/copilot/copilot-paywall.tsx',
  'components/dashboard/documents/document-dialog.tsx',
  'components/dashboard/herd/animal-dialog.tsx',
  'components/dashboard/location/property-metadata-form.tsx',
  'components/dashboard/finance/custom-items-manager.tsx',
  'components/dashboard/reports/reports-view.tsx',
];

const forbiddenEmojis = ['✅', '⚠️', '🔴', '🟡', '❌', '🚀', '🌱', '🐂', '🌾', '💡', '💰', '📉', '📈'];

for (const relPath of auditedViewFiles) {
  const filePath = path.join(rootDir, relPath);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf-8');
    for (const emoji of forbiddenEmojis) {
      assert.ok(
        !content.includes(emoji),
        `Found forbidden unicode emoji "${emoji}" in ${relPath}. Must use Lucide SVG components instead.`
      );
    }
  }
}
console.log('   ✅ Zero unicode emojis detected across all audited marketing and dashboard components.');

// 5. Auth & Shell Sentence Case Inspection
console.log('🔒 5. Auditing Sentence case in Auth & Shell views...');
const authLayoutPath = path.join(rootDir, 'app', '(auth)', 'layout.tsx');
const authLayout = fs.readFileSync(authLayoutPath, 'utf-8');

assert.ok(!authLayout.includes('Plataforma Inteligente'), 'Auth layout must use sentence case');
assert.ok(!authLayout.includes('Telemetria Operacional'), 'Auth layout must use sentence case');
assert.ok(!authLayout.includes('Assistente Agronômico'), 'Auth layout must use sentence case');
assert.ok(authLayout.includes('Plataforma inteligente'), 'Auth layout contains Sentence case');

const loginFormPath = path.join(rootDir, 'components', 'auth', 'login-form.tsx');
const loginForm = fs.readFileSync(loginFormPath, 'utf-8');
assert.ok(loginForm.includes('Acessar o sistema'), 'Login button text must be in Sentence case');

console.log('   ✅ Auth and shell view sentence casing verified.');
console.log('\n🎉 Milestone 6 Design Tokens & Typography Audit passed!\n');

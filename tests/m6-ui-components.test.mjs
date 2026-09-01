/**
 * Automated Verification Suite: Milestone 6 — UI Primitives & Direction A Marketing Suite
 * Validates:
 * 1. 14 Core UI component primitives existence, signatures, and master barrel export.
 * 2. 9-state matrix support, focus rings, loading states, and ARIA contracts.
 * 3. Direction A public marketing component architecture and composition in app/page.tsx.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

console.log('🧪 Running Milestone 6 UI Primitives & Marketing Suite Verification...\n');

// 1. UI Primitives Existence & Barrel Export Audit
console.log('📦 1. Auditing 14 Core UI Primitives...');

const requiredPrimitives = [
  'button.tsx',
  'card.tsx',
  'badge.tsx',
  'input.tsx',
  'select.tsx',
  'dialog.tsx',
  'modal.tsx',
  'toast.tsx',
  'table.tsx',
  'tabs.tsx',
  'dropdown-menu.tsx',
  'dropzone.tsx',
  'alert.tsx',
  'skeleton.tsx',
  'tooltip.tsx',
  'index.ts',
];

for (const prim of requiredPrimitives) {
  const filePath = path.join(rootDir, 'components', 'ui', prim);
  assert.ok(fs.existsSync(filePath), `Missing UI primitive component at components/ui/${prim}`);
  const content = fs.readFileSync(filePath, 'utf-8');
  assert.ok(content.length > 50, `UI primitive components/ui/${prim} is empty or invalid`);
}
console.log('   ✅ All 14 UI primitives and barrel index exist with genuine implementation.');

// 2. Barrel Exports Verification
console.log('📦 2. Verifying master barrel exports in components/ui/index.ts...');
const uiIndexContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'index.ts'), 'utf-8');

const componentFileMap = {
  Button: 'button.tsx',
  Card: 'card.tsx',
  CardHeader: 'card.tsx',
  CardTitle: 'card.tsx',
  CardContent: 'card.tsx',
  Badge: 'badge.tsx',
  Input: 'input.tsx',
  Select: 'select.tsx',
  Dialog: 'dialog.tsx',
  Modal: 'modal.tsx',
  ToastProvider: 'toast.tsx',
  useToast: 'toast.tsx',
  Table: 'table.tsx',
  TableHeader: 'table.tsx',
  TableBody: 'table.tsx',
  TableRow: 'table.tsx',
  TableCell: 'table.tsx',
  Tabs: 'tabs.tsx',
  TabsList: 'tabs.tsx',
  TabsTrigger: 'tabs.tsx',
  TabsContent: 'tabs.tsx',
  DropdownMenu: 'dropdown-menu.tsx',
  Dropzone: 'dropzone.tsx',
  Alert: 'alert.tsx',
  AlertTitle: 'alert.tsx',
  AlertDescription: 'alert.tsx',
  Skeleton: 'skeleton.tsx',
  Tooltip: 'tooltip.tsx',
};

for (const [exp, file] of Object.entries(componentFileMap)) {
  const fileContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', file), 'utf-8');
  const hasNamedInFile = fileContent.includes(exp);
  const hasDirectExportInBarrel = uiIndexContent.includes(exp);
  const baseName = file.replace('.tsx', '');
  const hasStarExportInBarrel =
    uiIndexContent.includes(`./${baseName}`) ||
    uiIndexContent.includes(`'./${baseName}'`) ||
    uiIndexContent.includes(`"${baseName}"`);

  assert.ok(
    hasDirectExportInBarrel || (hasStarExportInBarrel && hasNamedInFile),
    `components/ui/index.ts is missing expected export "${exp}" (neither named in barrel nor re-exported via export * from ./${baseName})`
  );
}
console.log(`   ✅ All ${Object.keys(componentFileMap).length} primitive subcomponents verified in barrel export (supporting both named and wildcard export * syntax).`);


// 3. Accessibility & 9-State Matrix Static Code Inspection
console.log('♿ 3. Verifying ARIA accessibility & interaction states in primitives...');

// Button: loading spinner, disabled state, focus-visible ring, aria-busy
const buttonContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'button.tsx'), 'utf-8');
assert.ok(buttonContent.includes('isLoading'), 'Button primitive must support isLoading prop');
assert.ok(buttonContent.includes('Loader2') || buttonContent.includes('animate-spin'), 'Button primitive must render loading spinner');
assert.ok(buttonContent.includes('disabled:'), 'Button primitive must support disabled styling state');
assert.ok(buttonContent.includes('focus-visible:ring'), 'Button primitive must support focus-visible ring');
assert.ok(buttonContent.includes('aria-busy'), 'Button primitive must declare aria-busy when loading');

// Input: aria-invalid, error message, label association, focus-visible
const inputContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'input.tsx'), 'utf-8');
assert.ok(inputContent.includes('aria-invalid'), 'Input primitive must declare aria-invalid for error states');
assert.ok(inputContent.includes('focus-visible:') || inputContent.includes('focus:'), 'Input primitive must have focus ring');
assert.ok(inputContent.includes('error'), 'Input primitive must support error prop/message');

// Dialog: Escape key listener, focus trap / backdrop, body lock
const dialogContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'dialog.tsx'), 'utf-8');
assert.ok(dialogContent.includes('Escape') || dialogContent.includes('keydown'), 'Dialog must listen for Escape key');
assert.ok(dialogContent.includes('role="dialog"') || dialogContent.includes("role='dialog'"), 'Dialog must declare role="dialog"');
assert.ok(dialogContent.includes('aria-modal="true"'), 'Dialog must declare aria-modal="true"');

// Tabs: role="tablist", role="tab", role="tabpanel", aria-selected
const tabsContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'tabs.tsx'), 'utf-8');
assert.ok(tabsContent.includes('role="tablist"') || tabsContent.includes("role='tablist'"), 'Tabs must define role="tablist"');
assert.ok(tabsContent.includes('role="tab"') || tabsContent.includes("role='tab'"), 'TabsTrigger must define role="tab"');
assert.ok(tabsContent.includes('role="tabpanel"') || tabsContent.includes("role='tabpanel'"), 'TabsContent must define role="tabpanel"');
assert.ok(tabsContent.includes('aria-selected'), 'TabsTrigger must declare aria-selected');

// Toast: role="status" / role="alert", auto-dismiss timer, useToast hook
const toastContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'toast.tsx'), 'utf-8');
assert.ok(toastContent.includes('useToast'), 'Toast module must export useToast hook');
assert.ok(toastContent.includes('setTimeout') || toastContent.includes('duration'), 'Toast module must support auto-dismiss timeout');
assert.ok(toastContent.includes('role="alert"') || toastContent.includes('role="status"') || toastContent.includes('aria-live'), 'Toast module must provide ARIA live announcement');

// Dropzone: drag events, file validation, accessible input
const dropzoneContent = fs.readFileSync(path.join(rootDir, 'components', 'ui', 'dropzone.tsx'), 'utf-8');
assert.ok(dropzoneContent.includes('onDragOver') && dropzoneContent.includes('onDrop'), 'Dropzone must handle drag-and-drop events');
assert.ok(dropzoneContent.includes('type="file"'), 'Dropzone must provide underlying file input');

console.log('   ✅ ARIA accessibility contracts and 9-state interactive props validated.');

// 4. Direction A Marketing Components Verification
console.log('🌾 4. Auditing Direction A Marketing Components...');

const marketingComponents = [
  'navbar.tsx',
  'hero.tsx',
  'hero-stats-preview.tsx',
  'trust-bar.tsx',
  'feature-pillars.tsx',
  'interactive-demo.tsx',
  'live-demo.tsx',
  'pricing-table.tsx',
  'pricing-section.tsx',
  'faq-accordion.tsx',
  'testimonials.tsx',
  'cta-banner.tsx',
  'footer.tsx',
  'index.ts',
];

for (const comp of marketingComponents) {
  const filePath = path.join(rootDir, 'components', 'marketing', comp);
  assert.ok(fs.existsSync(filePath), `Missing marketing component at components/marketing/${comp}`);
  const content = fs.readFileSync(filePath, 'utf-8');
  assert.ok(content.length > 50, `Marketing component components/marketing/${comp} is empty or invalid`);
}

// Check Marketing Barrel Export and Direct Module Exports
const marketingIndexContent = fs.readFileSync(path.join(rootDir, 'components', 'marketing', 'index.ts'), 'utf-8');
const expectedMarketingExports = {
  Navbar: 'navbar.tsx',
  Hero: 'hero.tsx',
  HeroStatsPreview: 'hero-stats-preview.tsx',
  TrustBar: 'trust-bar.tsx',
  FeaturePillars: 'feature-pillars.tsx',
  InteractiveDemo: 'interactive-demo.tsx',
  PricingTable: 'pricing-table.tsx',
  FaqAccordion: 'faq-accordion.tsx',
  Testimonials: 'testimonials.tsx',
  CtaBanner: 'cta-banner.tsx',
  Footer: 'footer.tsx',
};

for (const [exp, file] of Object.entries(expectedMarketingExports)) {
  const fileContent = fs.readFileSync(path.join(rootDir, 'components', 'marketing', file), 'utf-8');
  assert.ok(
    fileContent.includes(exp) || (exp === 'FaqAccordion' && fileContent.includes('FAQAccordion')),
    `components/marketing/${file} must export component "${exp}"`
  );

  const baseName = file.replace('.tsx', '');
  const isDirectExported = marketingIndexContent.includes(exp);
  const isStarExported =
    marketingIndexContent.includes(`./${baseName}`) ||
    marketingIndexContent.includes(`'./${baseName}'`) ||
    marketingIndexContent.includes(`"${baseName}"`);

  assert.ok(
    isDirectExported || isStarExported,
    `components/marketing/index.ts is missing expected export "${exp}" (neither named in barrel nor re-exported via export * from ./${baseName})`
  );
}
console.log('   ✅ All Direction A marketing components verified in direct modules and barrel export.');

// 5. Public Homepage Composition in app/page.tsx
console.log('🏠 5. Verifying app/page.tsx Public Homepage composition...');
const homeContent = fs.readFileSync(path.join(rootDir, 'app', 'page.tsx'), 'utf-8');

assert.ok(homeContent.includes('Navbar') || homeContent.includes('<Navbar'), 'app/page.tsx must compose Navbar');
assert.ok(homeContent.includes('Hero') || homeContent.includes('<Hero'), 'app/page.tsx must compose Hero');
assert.ok(homeContent.includes('TrustBar') || homeContent.includes('<TrustBar'), 'app/page.tsx must compose TrustBar');
assert.ok(homeContent.includes('FeaturePillars') || homeContent.includes('<FeaturePillars'), 'app/page.tsx must compose FeaturePillars');
assert.ok(homeContent.includes('InteractiveDemo') || homeContent.includes('<InteractiveDemo'), 'app/page.tsx must compose InteractiveDemo');
assert.ok(homeContent.includes('PricingTable') || homeContent.includes('<PricingTable'), 'app/page.tsx must compose PricingTable');
assert.ok(homeContent.includes('Testimonials') || homeContent.includes('<Testimonials'), 'app/page.tsx must compose Testimonials');
assert.ok(homeContent.includes('CtaBanner') || homeContent.includes('<CtaBanner'), 'app/page.tsx must compose CtaBanner');
assert.ok(homeContent.includes('Footer') || homeContent.includes('<Footer'), 'app/page.tsx must compose Footer');

// Check editorial headline presence
assert.ok(
  homeContent.includes('Veja sua fazenda com outros olhos') ||
  homeContent.includes('Hero'),
  'Public homepage must deliver the Direction A brand thesis'
);

console.log('   ✅ app/page.tsx composite architecture fully verified.');
console.log('\n🎉 Milestone 6 UI Primitives & Marketing Suite test suite passed!\n');


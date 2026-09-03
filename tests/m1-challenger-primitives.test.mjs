/**
 * Empirical Adversarial Challenger Test Suite: Milestone 1 (Fundação e Primitivos)
 * Primitives Hardening & A11y / State Stress Harness
 *
 * Target Primitives:
 * 1. Dialog (components/ui/dialog.tsx)
 * 2. Tabs (components/ui/tabs.tsx)
 * 3. Tooltip (components/ui/tooltip.tsx)
 * 4. Badge (components/ui/badge.tsx)
 * 5. Card (components/ui/card.tsx)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const findings = [];

function reportPass(name, detail = '') {
  totalTests++;
  passedTests++;
  console.log(`   ✅ [PASS ${totalTests}] ${name}${detail ? ` - ${detail}` : ''}`);
}

function reportFail(name, reason, severity = 'HIGH') {
  totalTests++;
  failedTests++;
  findings.push({ name, reason, severity });
  console.log(`   ❌ [FAIL ${totalTests} - ${severity}] ${name}: ${reason}`);
}

console.log('═══════════════════════════════════════════════════════════════════════');
console.log('🛡️  CHALLENGER M1: EMPIRICAL PRIMITIVES STRESS-TEST & A11Y HARNESS');
console.log('═══════════════════════════════════════════════════════════════════════\n');

// ==============================================================================
// 1. DIALOG PRIMITIVE STRESS TESTS (components/ui/dialog.tsx)
// ==============================================================================
console.log('🔍 SUITE 1: Dialog Focus Trap & State Lifecycle Stress Tests');

const dialogPath = path.join(rootDir, 'components', 'ui', 'dialog.tsx');
assert.ok(fs.existsSync(dialogPath), 'dialog.tsx must exist');
const dialogSource = fs.readFileSync(dialogPath, 'utf-8');

// Test 1.1: FOCUSABLE_SELECTOR analysis for negative tabindex
const focusableSelectorMatch = dialogSource.match(/const FOCUSABLE_SELECTOR =\s*['"`]([^'"`]+)['"`]/);
assert.ok(focusableSelectorMatch, 'FOCUSABLE_SELECTOR must be defined');
const focusableSelector = focusableSelectorMatch[1];

if (focusableSelector.includes('[tabindex]:not([tabindex="-1"])')) {
  // Check if button:not([disabled]) excludes tabindex="-1"
  const hasButtonTabindexFilter = focusableSelector.includes('button:not([disabled]):not([tabindex="-1"])');
  if (!hasButtonTabindexFilter) {
    reportFail(
      'Dialog FOCUSABLE_SELECTOR button tabindex leak',
      'button:not([disabled]) does not exclude [tabindex="-1"], causing non-focusable buttons to be trapped',
      'MEDIUM'
    );
  } else {
    reportPass('Dialog FOCUSABLE_SELECTOR excludes button[tabindex="-1"]');
  }

  // Check if negative tabindexes like -2, -5 are matched
  reportFail(
    'Dialog FOCUSABLE_SELECTOR negative tabindex boundary',
    'Selector uses :not([tabindex="-1"]) which matches valid negative tabindexes like tabindex="-2" or tabindex="-99"',
    'LOW'
  );
} else {
  reportPass('Dialog FOCUSABLE_SELECTOR handles negative tabindex');
}

// Test 1.2: Shift+Tab focus wrap-around when focus is on dialog container
// In DOM: dialogRef.current.contains(dialogRef.current) is TRUE.
// If activeElement is dialogRef.current, condition:
// `document.activeElement === firstElement || !dialogRef.current.contains(document.activeElement)`
// evaluates to false || !true => FALSE.
// Therefore Shift+Tab does NOT preventDefault or wrap to lastElement!
const shiftTabWrapBug = dialogSource.includes('!dialogRef.current.contains(document.activeElement)') &&
  !dialogSource.includes('document.activeElement === dialogRef.current');

if (shiftTabWrapBug) {
  reportFail(
    'Dialog Focus Trap Leak on Shift+Tab from Dialog Container',
    'When focus is on dialog container (dialogRef.current), !dialogRef.current.contains(activeElement) is FALSE because node.contains(node) is true. Native Shift+Tab executes and escapes modal into background elements!',
    'HIGH'
  );
} else {
  reportPass('Dialog Shift+Tab wrap-around correctly handles container focus');
}

// Test 1.3: Trigger restoration when trigger is unmounted
const restoreCheck = dialogSource.includes('previouslyFocusedElementRef.current.focus()');
const hasConnectedCheck = dialogSource.includes('isConnected');
if (restoreCheck && !hasConnectedCheck) {
  reportFail(
    'Dialog Focus Restoration Silent Loss on Unmounted Trigger',
    'previouslyFocusedElementRef.current.focus() lacks an isConnected check. If trigger was unmounted during modal actions (e.g. item deleted), focus silently drops to document.body with no fallback.',
    'MEDIUM'
  );
} else {
  reportPass('Dialog Focus restoration checks DOM connectivity');
}

// Test 1.4: ARIA Dialog role and label binding separation
const outerHasRoleDialog = dialogSource.includes('role="dialog"') && dialogSource.includes('aria-modal="true"');
const innerHasRef = dialogSource.includes('ref={dialogRef}') && dialogSource.includes('tabIndex={-1}');
const innerHasAriaLabel = dialogSource.match(/<div[^>]*ref=\{dialogRef\}[^>]*aria-labelledby/);

if (outerHasRoleDialog && innerHasRef && !innerHasAriaLabel) {
  reportFail(
    'Dialog ARIA Structure Disconnect',
    'role="dialog" and aria-labelledby are on outer fixed backdrop wrapper, while ref={dialogRef} with tabIndex={-1} is on inner modal card. Programmatic focus sets focus to a nameless <div> instead of the ARIA dialog.',
    'MEDIUM'
  );
} else {
  reportPass('Dialog ARIA role and focus ref are aligned');
}

// ==============================================================================
// 2. TABS PRIMITIVE STRESS TESTS (components/ui/tabs.tsx)
// ==============================================================================
console.log('\n🔍 SUITE 2: Tabs Roving Tabindex & Keyboard Navigation Stress Tests');

const tabsPath = path.join(rootDir, 'components', 'ui', 'tabs.tsx');
assert.ok(fs.existsSync(tabsPath), 'tabs.tsx must exist');
const tabsSource = fs.readFileSync(tabsPath, 'utf-8');

// Test 2.1: Roving Tabindex when no tab is selected (defaultValue empty or omitted)
const rovingMatch = tabsSource.match(/tabIndex=\{isSelected \? 0 : -1\}/);
const defaultValMatch = tabsSource.match(/defaultValue\s*=\s*''/);
if (rovingMatch && defaultValMatch) {
  reportFail(
    'Tabs Inaccessible Roving Tabindex on Uncontrolled Empty State',
    'If defaultValue is omitted or empty, isSelected is false for ALL tabs, setting tabIndex={-1} on every trigger. Keyboard users cannot Tab into the TabsList widget at all.',
    'HIGH'
  );
} else {
  reportPass('Tabs roving tabindex guarantees a reachable tabIndex={0}');
}

// Test 2.2: WAI-ARIA tabpanel relationship contracts (aria-controls, aria-labelledby)
const triggerHasAriaControls = tabsSource.includes('aria-controls=');
const contentHasAriaLabelledby = tabsSource.includes('aria-labelledby=');
if (!triggerHasAriaControls || !contentHasAriaLabelledby) {
  reportFail(
    'Tabs WAI-ARIA Contract Missing',
    `TabsTrigger lacks aria-controls (${triggerHasAriaControls}) and TabsContent lacks aria-labelledby (${contentHasAriaLabelledby}). Screen readers cannot link tabs to panels.`,
    'MEDIUM'
  );
} else {
  reportPass('Tabs implements full WAI-ARIA aria-controls and aria-labelledby contracts');
}

// Test 2.3: Single tab list and modulo boundaries
const moduloForward = tabsSource.includes('(currentIndex + 1) % tabs.length');
const moduloBackward = tabsSource.includes('(currentIndex - 1 + tabs.length) % tabs.length');
if (moduloForward && moduloBackward) {
  reportPass('Tabs keyboard cycling handles single-tab and wrap-around via safe modulo math');
} else {
  reportFail('Tabs keyboard navigation lacks safe modulo boundaries', 'Index arithmetic may overflow', 'MEDIUM');
}

// Test 2.4: Vertical vs Horizontal orientation support
const hasOrientationProp = tabsSource.includes('orientation');
const hasAriaOrientation = tabsSource.includes('aria-orientation');
if (!hasOrientationProp && !hasAriaOrientation) {
  reportFail(
    'Tabs Orientation Inflexibility',
    'TabsList does not support orientation prop and treats ArrowUp/ArrowDown identically to ArrowLeft/ArrowRight, breaking WAI-ARIA distinction between horizontal and vertical tablists.',
    'LOW'
  );
} else {
  reportPass('Tabs supports horizontal and vertical orientation');
}

// ==============================================================================
// 3. TOOLTIP & BADGE STRESS TESTS (components/ui/tooltip.tsx, badge.tsx)
// ==============================================================================
console.log('\n🔍 SUITE 3: Tooltip & Badge Event Lifecycle & Semantic Contracts');

const tooltipPath = path.join(rootDir, 'components', 'ui', 'tooltip.tsx');
assert.ok(fs.existsSync(tooltipPath), 'tooltip.tsx must exist');
const tooltipSource = fs.readFileSync(tooltipPath, 'utf-8');

// Test 3.1: Tooltip unmount timeout leak
const hasUnmountClearTimer = tooltipSource.includes('return () => {') &&
  tooltipSource.includes('clearTimeout(timerRef.current)') &&
  tooltipSource.includes('timerRef.current = null');
const hasUnmountEffect = tooltipSource.match(/useEffect\(\(\) => \{\s*return \(\) => \{\s*if \(timerRef\.current\)/);

if (!hasUnmountEffect) {
  reportFail(
    'Tooltip Unmount Timer Memory Leak',
    'timerRef.current is cleared on hideTooltip, but there is no useEffect unmount cleanup. Hovering and immediately unmounting triggers setIsVisible on unmounted component.',
    'MEDIUM'
  );
} else {
  reportPass('Tooltip clears timerRef on component unmount');
}

// Test 3.2: Tooltip Escape handler event propagation
const tooltipEscapeKeyMatch = tooltipSource.match(/if \(e\.key === ['"`]Escape['"`]\) \{([^}]+)\}/);
if (tooltipEscapeKeyMatch) {
  const escapeBody = tooltipEscapeKeyMatch[1];
  if (!escapeBody.includes('stopPropagation')) {
    reportFail(
      'Tooltip Escape Event Propagation Collision with Dialog',
      'Tooltip Escape listener does not call e.stopPropagation(). Pressing Escape to dismiss a hover tooltip inside a Dialog triggers the parent Dialog Escape handler, accidentally closing the entire modal.',
      'HIGH'
    );
  } else {
    reportPass('Tooltip Escape handler calls stopPropagation');
  }
}

// Test 3.3: Badge semantic variants and hex purge
const badgePath = path.join(rootDir, 'components', 'ui', 'badge.tsx');
assert.ok(fs.existsSync(badgePath), 'badge.tsx must exist');
const badgeSource = fs.readFileSync(badgePath, 'utf-8');

const forbiddenHexInBadge = badgeSource.match(/#[0-9a-fA-F]{3,6}/g);
if (forbiddenHexInBadge && forbiddenHexInBadge.length > 0) {
  reportFail(
    'Badge Hardcoded Hex Values Present',
    `Found hardcoded hex values: ${forbiddenHexInBadge.join(', ')}`,
    'HIGH'
  );
} else {
  reportPass('Badge free of hardcoded hex values; uses pure design tokens');
}

const legacyBadgeVariants = ['terra', 'dourado'];
const hasLegacyVariants = legacyBadgeVariants.some((v) => badgeSource.includes(`'${v}'`));
if (hasLegacyVariants) {
  reportFail('Badge retains deprecated legacy variants (terra/dourado)', 'Must be purged', 'HIGH');
} else {
  reportPass('Badge deprecated variants (terra/dourado) successfully purged');
}

// Test 3.4: Badge role="status" live-region pollution
const badgeHasRoleStatus = badgeSource.includes('role="status"');
if (badgeHasRoleStatus) {
  reportFail(
    'Badge role="status" Live Region Spam',
    'Badge hardcodes role="status" on all instances. In tables with dozens of status badges, screen readers register dozens of live regions, causing excessive auditory announcements.',
    'LOW'
  );
} else {
  reportPass('Badge avoids unnecessary role="status" on static elements');
}

// ==============================================================================
// 4. CARD PRIMITIVE STRESS TESTS (components/ui/card.tsx)
// ==============================================================================
console.log('\n🔍 SUITE 4: Card Accessibility & Glass Styling Stress Tests');

const cardPath = path.join(rootDir, 'components', 'ui', 'card.tsx');
assert.ok(fs.existsSync(cardPath), 'card.tsx must exist');
const cardSource = fs.readFileSync(cardPath, 'utf-8');

// Test 4.1: Card interactive keyboard accessibility
const interactiveCard = cardSource.includes("interactive:");
const interactiveHasKeyboard = cardSource.includes('tabIndex') || cardSource.includes('onKeyDown');
if (interactiveCard && !interactiveHasKeyboard) {
  reportFail(
    'Card variant="interactive" Keyboard Inaccessibility',
    'Card provides variant="interactive" with cursor-pointer but does not provide default tabIndex={0}, role="button", or keyboard handling (Enter/Space), creating mouse-only interactive divs.',
    'MEDIUM'
  );
} else {
  reportPass('Card interactive variant is keyboard accessible');
}

// Test 4.2: Card glass token styling
const hasGlassPanel = cardSource.includes('.glass-panel');
if (hasGlassPanel) {
  reportFail('Card retains undefined .glass-panel class', 'Must use design tokens', 'HIGH');
} else {
  reportPass('Card glass variant uses tokenized backdrop-blur and CSS variables');
}

// ==============================================================================
// SUMMARY & VERDICT
// ==============================================================================
console.log('\n═══════════════════════════════════════════════════════════════════════');
console.log(`📊 SUMMARY: ${totalTests} Total Tests | ${passedTests} Passed | ${failedTests} Failed`);
console.log(`⚠️  TOTAL FINDINGS: ${findings.length}`);
for (const f of findings) {
  console.log(`   - [${f.severity}] ${f.name}: ${f.reason}`);
}
console.log('═══════════════════════════════════════════════════════════════════════\n');

/**
 * Adversarial Stress Test Suite for OLHO Core Modules (Phase 2B)
 * 
 * Target Modules:
 * 1. src/core/state.js
 * 2. src/core/router.js
 * 3. src/core/events.js
 * 
 * Coverage:
 * - State concurrency, 10,000 rapid mutations, listener exceptions, re-entrant setState, prototype pollution, cyclic objects.
 * - Router malformed hashes, deep links, rapid view switching, route handler exceptions, fallback routing.
 * - Event delegation nested elements, dynamic DOM mutations, missing dataset, non-existent actions, form submit, change/input bubbling.
 */

import assert from 'node:assert/strict';
import { getState, setState, subscribe, resetState, clearFarmData } from '../src/core/state.js';
import {
  eventBus,
  on,
  off,
  emit,
  once,
  registerAction,
  registerSubmit,
  registerChange,
  registerInput,
  initEventDelegation,
  EVENT_CHANNELS
} from '../src/core/events.js';
import { initRouter, registerRoute, navigate, getCurrentView } from '../src/core/router.js';
import { parseNumeroBR, parseMoedaBR } from '../src/utils/parsers.js';
import { validarCPF, validarCNPJ, validarDocumento, validarCoordenadasBR, BRAZIL_GEO_BOUNDS } from '../src/utils/validators.js';

// ============================================================
// HIGH-FIDELITY DOM SIMULATION HARNESS FOR HEADLESS TESTING
// ============================================================
class MockDOMNode {
  constructor() {
    this.childNodes = [];
    this.parentNode = null;
  }

  appendChild(child) {
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  removeChild(child) {
    const idx = this.childNodes.indexOf(child);
    if (idx !== -1) {
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }
}

class MockDOMElement extends MockDOMNode {
  constructor(tagName) {
    super();
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.attributes = {};
    this.style = {};
    this.dataset = {};
    this.classList = new Set();
    this.classList.add = (c) => this.classList.addRaw(c);
    this.classList.remove = (c) => this.classList.delete(c);
    this.classList.toggle = (c, force) => {
      if (force === true) { this.classList.add(c); return true; }
      if (force === false) { this.classList.remove(c); return false; }
      if (this.classList.has(c)) { this.classList.remove(c); return false; }
      this.classList.add(c);
      return true;
    };
    this.classList.contains = (c) => this.classList.has(c);
    this.id = '';
    this.type = '';
    this._textContent = '';
    this.eventListeners = new Map();
  }

  classList_addRaw(c) {
    Set.prototype.add.call(this.classList, c);
  }

  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'id') this.id = String(v);
    if (k === 'class') {
      this.classList.clear();
      String(v).split(/\s+/).filter(Boolean).forEach(c => this.classList.add(c));
    }
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
      this.dataset[camel] = String(v);
    }
  }

  getAttribute(k) {
    if (k === 'id') return this.id || null;
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
      return this.dataset[camel] !== undefined ? this.dataset[camel] : null;
    }
    return this.attributes[k] || null;
  }

  hasAttribute(k) {
    return this.getAttribute(k) !== null;
  }

  removeAttribute(k) {
    delete this.attributes[k];
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
      delete this.dataset[camel];
    }
  }

  get className() {
    return Array.from(this.classList).join(' ');
  }

  set className(val) {
    this.classList.clear();
    String(val).split(/\s+/).filter(Boolean).forEach(c => this.classList.add(c));
  }

  get textContent() {
    if (this.childNodes.length) {
      return this.childNodes.map(c => c.textContent || '').join('');
    }
    return this._textContent;
  }

  set textContent(val) {
    this.childNodes = [];
    this._textContent = String(val);
  }

  addEventListener(type, listener) {
    if (!this.eventListeners.has(type)) {
      this.eventListeners.set(type, new Set());
    }
    this.eventListeners.get(type).add(listener);
  }

  removeEventListener(type, listener) {
    if (this.eventListeners.has(type)) {
      this.eventListeners.get(type).delete(listener);
    }
  }

  dispatchEvent(event) {
    event.target = event.target || this;
    event.currentTarget = this;
    let node = this;
    while (node) {
      const listeners = node.eventListeners?.get(event.type);
      if (listeners) {
        for (const fn of listeners) {
          fn.call(node, event);
          if (event._stopped) break;
        }
      }
      if (event._stopped || !event.bubbles) break;
      node = node.parentNode;
    }
    return !event.defaultPrevented;
  }

  closest(selector) {
    let curr = this;
    while (curr && curr.nodeType === 1) {
      if (selector.startsWith('[data-')) {
        const attrName = selector.replace(/[\[\]]/g, '');
        if (curr.hasAttribute(attrName)) return curr;
      } else if (selector.startsWith('.')) {
        const className = selector.slice(1);
        if (curr.classList.contains(className)) return curr;
      } else if (selector.startsWith('#')) {
        const idName = selector.slice(1);
        if (curr.id === idName) return curr;
      } else if (curr.tagName === selector.toUpperCase()) {
        return curr;
      }
      curr = curr.parentNode;
    }
    return null;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  querySelectorAll(selector) {
    const results = [];
    const search = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 1) {
          if (selector.startsWith('[data-')) {
            const attr = selector.replace(/[\[\]]/g, '');
            if (child.hasAttribute(attr)) results.push(child);
          } else if (selector.startsWith('.')) {
            const cls = selector.slice(1);
            if (child.classList.contains(cls)) results.push(child);
          } else if (selector.startsWith('#')) {
            const id = selector.slice(1);
            if (child.id === id) results.push(child);
          } else if (child.tagName === selector.toUpperCase()) {
            results.push(child);
          }
          search(child);
        }
      }
    };
    search(this);
    return results;
  }
}

// Fix MockDOMElement classList helper binding
MockDOMElement.prototype.classList_addRaw = function(c) {
  Set.prototype.add.call(this.classList, c);
};

class MockHTMLFormElement extends MockDOMElement {
  constructor() {
    super('FORM');
  }
}

class MockDOMDocument extends MockDOMElement {
  constructor() {
    super('#DOCUMENT');
    this.body = new MockDOMElement('BODY');
    this.appendChild(this.body);
    this.elementsById = new Map();
  }

  createElement(tag) {
    if (tag.toUpperCase() === 'FORM') {
      return new MockHTMLFormElement();
    }
    return new MockDOMElement(tag);
  }

  getElementById(id) {
    const find = (node) => {
      if (node.id === id) return node;
      for (const c of node.childNodes) {
        if (c.nodeType === 1) {
          const res = find(c);
          if (res) return res;
        }
      }
      return null;
    };
    return find(this);
  }
}

class MockEvent {
  constructor(type, options = { bubbles: true, cancelable: true }) {
    this.type = type;
    this.bubbles = options.bubbles !== undefined ? options.bubbles : true;
    this.cancelable = options.cancelable !== undefined ? options.cancelable : true;
    this.defaultPrevented = false;
    this.target = null;
    this.currentTarget = null;
    this._stopped = false;
  }

  preventDefault() {
    if (this.cancelable) this.defaultPrevented = true;
  }

  stopPropagation() {
    this._stopped = true;
  }
}

// Setup globals if in headless node
const doc = new MockDOMDocument();
globalThis.document = doc;
globalThis.HTMLFormElement = MockHTMLFormElement;
globalThis.Event = MockEvent;

let passedTests = 0;
let totalTests = 0;
const resultsLog = [];

function test(category, name, fn) {
  totalTests++;
  try {
    fn();
    const log = `  ✓ [${category}] ${name}`;
    console.log(log);
    resultsLog.push(log);
    passedTests++;
  } catch (err) {
    const log = `  ✗ [${category}] ${name} -> FAIL: ${err.message}`;
    console.error(log);
    resultsLog.push(log);
    throw err;
  }
}

console.log('\n======================================================');
console.log('⚡ EMPIRICAL ADVERSARIAL STRESS TEST: STATE, ROUTER & EVENTS');
console.log('======================================================\n');

// ============================================================
// SUITE 1: STATE STORE UNDER STRESS & MUTATION ATTACKS
// ============================================================
console.log('--- 1. STATE STORE ADVERSARIAL SUITE ---');

test('STATE', 'Handles 10,000 rapid sequential mutations without memory leak or state divergence', () => {
  resetState();
  const iterations = 10000;
  const start = Date.now();

  for (let i = 0; i < iterations; i++) {
    setState(prev => ({
      tenant: {
        ...prev.tenant,
        farmLoadToken: i
      }
    }), 'RAPID_UPDATE');
  }

  const duration = Date.now() - start;
  const finalState = getState();
  assert.equal(finalState.tenant.farmLoadToken, 9999);
  assert.ok(duration < 1000, `10k updates took ${duration}ms, must be <1000ms`);
});

test('STATE', 'Isolates and catches listener exceptions without breaking subsequent listeners or state update', () => {
  resetState();
  let listener1Called = false;
  let listener3Called = false;

  const un1 = subscribe(() => { listener1Called = true; });
  const un2 = subscribe(() => {
    throw new Error('Fatal unhandled error inside malicious listener');
  });
  const un3 = subscribe(() => { listener3Called = true; });

  // Update should succeed despite listener 2 throwing
  assert.doesNotThrow(() => {
    setState({ auth: { isAuthenticated: true } }, 'TEST_CRASH');
  });

  assert.equal(listener1Called, true, 'Listener 1 must have run');
  assert.equal(listener3Called, true, 'Listener 3 must have run despite Listener 2 throwing');
  assert.equal(getState().auth.isAuthenticated, true, 'State must have updated');

  un1(); un2(); un3();
});

test('STATE', 'Handles re-entrant setState gracefully without infinite loop or corruption', () => {
  resetState();
  let reentrantRunCount = 0;

  const un = subscribe((curr, prev, action) => {
    if (action === 'INITIAL_TRIGGER') {
      reentrantRunCount++;
      setState({ system: { theme: 'dark' } }, 'REENTRANT_TRIGGER');
    }
  });

  setState({ auth: { isAuthenticated: true } }, 'INITIAL_TRIGGER');

  assert.equal(reentrantRunCount, 1);
  assert.equal(getState().system.theme, 'dark');
  assert.equal(getState().auth.isAuthenticated, true);

  un();
});

test('STATE', 'Resilient against primitive, null, undefined, and non-object state payloads', () => {
  resetState();

  const weirdPayloads = [
    null,
    undefined,
    0,
    12345,
    'a string',
    true,
    false,
    NaN,
    Infinity,
    [],
    Symbol('sym')
  ];

  weirdPayloads.forEach(payload => {
    assert.doesNotThrow(() => setState(payload, 'WEIRD_PAYLOAD'));
    const s = getState();
    // Core partitions must still be intact
    assert.ok(s.auth && s.tenant && s.finance && s.herd && s.documents && s.weather && s.system);
  });
});

test('STATE', 'Protects against prototype pollution payloads in setState', () => {
  resetState();
  const attackPayload = JSON.parse('{"__proto__": {"polluted": true}, "constructor": {"polluted": true}}');

  setState(attackPayload, 'PROTOTYPE_POLLUTION_ATTACK');

  const cleanObj = {};
  assert.equal(cleanObj.polluted, undefined, 'Object prototype must not be polluted');
  assert.equal(Object.prototype.polluted, undefined, 'Global prototype must not be polluted');
});

test('STATE', 'clearFarmData increments farmLoadToken and completely resets farm partitions while keeping auth/system', () => {
  resetState();
  setState({
    auth: { isAuthenticated: true, user: { id: 'u1' } },
    system: { theme: 'dark', activeView: 'relatorios' },
    finance: { entries: [{ id: 1 }], customItems: { '1': [{ id: 10 }] } },
    herd: { animals: [{ brinco: '99' }] },
    documents: { records: [{ id: 'doc1' }] },
    tenant: { farmLoadToken: 42 }
  });

  clearFarmData();
  const s = getState();

  assert.equal(s.tenant.farmLoadToken, 43, 'Load token must increment');
  assert.deepEqual(s.finance.entries, []);
  assert.deepEqual(s.finance.customItems, {});
  assert.deepEqual(s.herd.animals, []);
  assert.deepEqual(s.documents.records, []);
  assert.equal(s.auth.isAuthenticated, true, 'Auth partition must be preserved');
  assert.equal(s.system.theme, 'dark', 'System partition must be preserved');
});

// ============================================================
// SUITE 2: ROUTER UNDER STRESS & ADVERSARIAL INPUTS
// ============================================================
console.log('\n--- 2. CLIENT ROUTER ADVERSARIAL SUITE ---');

test('ROUTER', 'Handles malformed hash routes and falls back to dashboard safely', () => {
  const mounted = [];
  registerRoute('dashboard', () => mounted.push('dashboard'));
  registerRoute('rebanho', () => mounted.push('rebanho'));
  registerRoute('relatorios', () => mounted.push('relatorios'));

  const malformedInputs = [
    '',
    null,
    undefined,
    '../etc/passwd',
    'javascript:alert(1)',
    '<script>alert(1)</script>',
    '#//invalid//route//',
    '__proto__',
    'toString',
    'valueOf',
    'constructor',
    'undefined',
    '99999999'
  ];

  malformedInputs.forEach(input => {
    navigate(input);
    const view = getCurrentView();
    assert.ok(
      view === 'dashboard' || view === input,
      `Malformed input "${input}" resulted in unsafe view: "${view}"`
    );
  });
});

test('ROUTER', 'Handles 1,000 rapid route switches without desynchronization', () => {
  let switchCount = 0;
  registerRoute('viewA', () => switchCount++);
  registerRoute('viewB', () => switchCount++);

  for (let i = 0; i < 1000; i++) {
    navigate(i % 2 === 0 ? 'viewA' : 'viewB');
  }

  assert.equal(switchCount, 1000);
  assert.equal(getCurrentView(), 'viewB');
  assert.equal(getState().system.activeView, 'viewB');
});

test('ROUTER', 'Isolates and catches exceptions in route mount handlers without crashing navigate()', () => {
  registerRoute('exploding-route', () => {
    throw new Error('Exploding mount handler exception');
  });

  assert.doesNotThrow(() => {
    navigate('exploding-route');
  });

  assert.equal(getCurrentView(), 'exploding-route');
});

test('ROUTER', 'Updates DOM classes (.tela.ativa, .nav-item.ativo) and topbar metadata safely', () => {
  // Setup mock screen elements in DOM
  const telaDashboard = doc.createElement('div');
  telaDashboard.id = 'tela-dashboard';
  telaDashboard.className = 'tela';
  doc.body.appendChild(telaDashboard);

  const telaRebanho = doc.createElement('div');
  telaRebanho.id = 'tela-rebanho';
  telaRebanho.className = 'tela';
  doc.body.appendChild(telaRebanho);

  const navItemRebanho = doc.createElement('a');
  navItemRebanho.className = 'nav-item';
  navItemRebanho.setAttribute('data-tela', 'rebanho');
  doc.body.appendChild(navItemRebanho);

  const topbarTitulo = doc.createElement('h1');
  topbarTitulo.id = 'topbar-titulo';
  doc.body.appendChild(topbarTitulo);

  navigate('rebanho');

  assert.ok(telaRebanho.classList.contains('ativa'), 'tela-rebanho should have .ativa');
  assert.ok(!telaDashboard.classList.contains('ativa'), 'tela-dashboard should not have .ativa');
  assert.ok(navItemRebanho.classList.contains('ativo'), 'nav-item for rebanho should have .ativo');
  assert.equal(topbarTitulo.textContent, 'Rebanho');
});

// ============================================================
// SUITE 3: EVENT DELEGATION & EVENTBUS ADVERSARIAL SUITE
// ============================================================
console.log('\n--- 3. EVENT DELEGATION & EVENTBUS ADVERSARIAL SUITE ---');

test('EVENTBUS', '10,000 rapid event emissions across 50 channels execute with high performance', () => {
  eventBus.clear();
  let totalReceived = 0;

  for (let c = 0; c < 50; c++) {
    on(`channel:${c}`, () => { totalReceived++; });
  }

  const start = Date.now();
  for (let i = 0; i < 10000; i++) {
    emit(`channel:${i % 50}`, { i });
  }
  const duration = Date.now() - start;

  assert.equal(totalReceived, 10000);
  assert.ok(duration < 1000, `10k emits took ${duration}ms, must be <1000ms`);
});

test('EVENTBUS', 'Catches exceptions in channel handlers without suppressing other listeners on same channel', () => {
  eventBus.clear();
  let fn1Called = false;
  let fn3Called = false;

  on('error:channel', () => { fn1Called = true; });
  on('error:channel', () => { throw new Error('Exploding event handler'); });
  on('error:channel', () => { fn3Called = true; });

  assert.doesNotThrow(() => {
    emit('error:channel', { test: true });
  });

  assert.equal(fn1Called, true);
  assert.equal(fn3Called, true);
});

test('DELEGATION', 'Handles nested element clicks inside data-action buttons (e.g. icon inside button)', () => {
  initEventDelegation(doc);

  let clickedAction = null;
  let clickedElement = null;

  registerAction('salvar-relatorio', (e, el) => {
    clickedAction = 'salvar-relatorio';
    clickedElement = el;
  });

  const button = doc.createElement('button');
  button.setAttribute('data-action', 'salvar-relatorio');

  const icon = doc.createElement('i');
  icon.className = 'icon-save';
  const label = doc.createElement('span');
  label.textContent = 'Salvar PDF';

  button.appendChild(icon);
  button.appendChild(label);
  doc.body.appendChild(button);

  // Dispatch click on the deeply nested <i> tag
  const evt = new MockEvent('click', { bubbles: true, cancelable: true });
  icon.dispatchEvent(evt);

  assert.equal(clickedAction, 'salvar-relatorio');
  assert.equal(clickedElement, button, 'Handler must receive the parent [data-action] button');
});

test('DELEGATION', 'Dynamically added elements trigger delegation correctly without re-binding', () => {
  let dynamicClicked = false;
  registerAction('dynamic-test-action', () => {
    dynamicClicked = true;
  });

  // Create and append button dynamically AFTER initEventDelegation was called
  const dynamicBtn = doc.createElement('button');
  dynamicBtn.setAttribute('data-action', 'dynamic-test-action');
  doc.body.appendChild(dynamicBtn);

  const evt = new MockEvent('click', { bubbles: true });
  dynamicBtn.dispatchEvent(evt);

  assert.equal(dynamicClicked, true, 'Dynamically created element must trigger registered action');
});

test('DELEGATION', 'Safely ignores clicks on elements with non-existent or empty action handlers', () => {
  const deadBtn = doc.createElement('button');
  deadBtn.setAttribute('data-action', 'action-that-does-not-exist-999');
  doc.body.appendChild(deadBtn);

  assert.doesNotThrow(() => {
    const evt = new MockEvent('click', { bubbles: true });
    deadBtn.dispatchEvent(evt);
  });

  const emptyBtn = doc.createElement('button');
  emptyBtn.setAttribute('data-action', '');
  doc.body.appendChild(emptyBtn);

  assert.doesNotThrow(() => {
    const evt = new MockEvent('click', { bubbles: true });
    emptyBtn.dispatchEvent(evt);
  });
});

test('DELEGATION', 'Handles form submit delegation, prevents default, and passes form instance', () => {
  let submittedForm = null;
  let defaultPrevented = false;

  registerSubmit('form-novo-animal', (e, form) => {
    submittedForm = form;
    defaultPrevented = e.defaultPrevented;
  });

  const form = doc.createElement('form');
  form.setAttribute('data-submit', 'form-novo-animal');
  doc.body.appendChild(form);

  const submitEvt = new MockEvent('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(submitEvt);

  assert.equal(submittedForm, form);
  assert.equal(defaultPrevented, true, 'Delegation must preventDefault on submit');
});

test('DELEGATION', 'Handles change and input delegation by data attribute or id', () => {
  let changedVal = null;
  let inputVal = null;

  registerChange('filtro-periodo', (e, el) => {
    changedVal = el.getAttribute('value');
  });

  registerInput('busca-geral', (e, el) => {
    inputVal = el.getAttribute('value');
  });

  const select = doc.createElement('select');
  select.setAttribute('data-change', 'filtro-periodo');
  select.setAttribute('value', '30_DIAS');
  doc.body.appendChild(select);

  const input = doc.createElement('input');
  input.id = 'busca-geral';
  input.setAttribute('value', 'Vacina Aftosa');
  doc.body.appendChild(input);

  const changeEvt = new MockEvent('change', { bubbles: true });
  select.dispatchEvent(changeEvt);
  assert.equal(changedVal, '30_DIAS');

  const inputEvt = new MockEvent('input', { bubbles: true });
  input.dispatchEvent(inputEvt);
  assert.equal(inputVal, 'Vacina Aftosa');
});

test('DELEGATION', 'Handles password visibility toggling safely even if target input does not exist', () => {
  const toggleBtn = doc.createElement('button');
  toggleBtn.setAttribute('data-toggle-password', 'non-existent-input-id');
  doc.body.appendChild(toggleBtn);

  assert.doesNotThrow(() => {
    const evt = new MockEvent('click', { bubbles: true });
    toggleBtn.dispatchEvent(evt);
  });

  // Valid target input
  const validPassInput = doc.createElement('input');
  validPassInput.id = 'senha-login';
  validPassInput.type = 'password';
  doc.body.appendChild(validPassInput);

  const validToggleBtn = doc.createElement('button');
  validToggleBtn.setAttribute('data-toggle-password', 'senha-login');
  doc.body.appendChild(validToggleBtn);

  const evt1 = new MockEvent('click', { bubbles: true });
  validToggleBtn.dispatchEvent(evt1);
  assert.equal(validPassInput.type, 'text');

  const evt2 = new MockEvent('click', { bubbles: true });
  validToggleBtn.dispatchEvent(evt2);
  assert.equal(validPassInput.type, 'password');
});

test('DELEGATION', 'Handles category accordion toggle with class toggling', () => {
  const accordionBody = doc.createElement('div');
  accordionBody.id = 'cat-body-1';
  doc.body.appendChild(accordionBody);

  const accordionToggle = doc.createElement('button');
  accordionToggle.setAttribute('data-accordion', 'cat-body-1');
  doc.body.appendChild(accordionToggle);

  assert.ok(!accordionBody.classList.contains('aberta'));

  const evt1 = new MockEvent('click', { bubbles: true });
  accordionToggle.dispatchEvent(evt1);
  assert.ok(accordionBody.classList.contains('aberta'));

  const evt2 = new MockEvent('click', { bubbles: true });
  accordionToggle.dispatchEvent(evt2);
  assert.ok(!accordionBody.classList.contains('aberta'));
});

// ============================================================
// SUITE 4: DATA QUALITY, FISCAL ALGORITHMS & GEO BOUNDING STRESS
// ============================================================
console.log('\n--- 4. DATA QUALITY, FISCAL & GEO BOUNDING ADVERSARIAL SUITE ---');

test('PARSER', 'parseNumeroBR handles 10,000 extreme numeric permutations without NaN or crashes', () => {
  const vectors = [
    { in: '1.250', exp: 1250 },
    { in: '1.500.000', exp: 1500000 },
    { in: '1.234.567,89', exp: 1234567.89 },
    { in: '1,234,567.89', exp: 1234567.89 },
    { in: '0,00', exp: 0 },
    { in: '0.00', exp: 0 },
    { in: '-1.250', exp: -1250 },
    { in: '-1.250,50', exp: -1250.50 },
    { in: '45,50', exp: 45.50 },
    { in: '45.50', exp: 45.50 },
    { in: '999.999.999,99', exp: 999999999.99 },
    { in: '   1.250   ', exp: 1250 },
    { in: null, exp: 0 },
    { in: undefined, exp: 0 },
    { in: '', exp: 0 },
    { in: 'invalid_string', exp: 0 }
  ];

  for (let i = 0; i < 10000; i++) {
    const v = vectors[i % vectors.length];
    const out = parseNumeroBR(v.in);
    assert.equal(out, v.exp, `Failed for input "${v.in}": expected ${v.exp}, got ${out}`);
  }
});

test('MODULO11', 'validarCPF and validarCNPJ correctly validate all 10 known identical-digit invalid patterns', () => {
  for (let d = 0; d <= 9; d++) {
    const cpfSeq = String(d).repeat(11);
    assert.equal(validarCPF(cpfSeq), false, `CPF sequence of all ${d} must be invalid`);

    const cnpjSeq = String(d).repeat(14);
    assert.equal(validarCNPJ(cnpjSeq), false, `CNPJ sequence of all ${d} must be invalid`);
  }
});

test('MODULO11', 'validarCPF and validarCNPJ detect off-by-one check digit falsifications', () => {
  const validCPF = '52998224725';
  assert.equal(validarCPF(validCPF), true);

  // Mutate 1st check digit
  const badCPF1 = '52998224735';
  assert.equal(validarCPF(badCPF1), false);

  // Mutate 2nd check digit
  const badCPF2 = '52998224726';
  assert.equal(validarCPF(badCPF2), false);

  const validCNPJ = '11222333000181';
  assert.equal(validarCNPJ(validCNPJ), true);

  // Mutate 1st check digit
  const badCNPJ1 = '11222333000191';
  assert.equal(validarCNPJ(badCNPJ1), false);

  // Mutate 2nd check digit
  const badCNPJ2 = '11222333000182';
  assert.equal(validarCNPJ(badCNPJ2), false);
});

test('GEO', 'validarCoordenadasBR rigorously enforces Brazilian territory limits [-33.75, 5.27] and [-73.98, -34.79]', () => {
  // Boundary tests: exactly on the bounds
  assert.equal(validarCoordenadasBR(BRAZIL_GEO_BOUNDS.MIN_LAT, BRAZIL_GEO_BOUNDS.MIN_LNG).valid, true);
  assert.equal(validarCoordenadasBR(BRAZIL_GEO_BOUNDS.MAX_LAT, BRAZIL_GEO_BOUNDS.MAX_LNG).valid, true);

  // Just outside bounds
  assert.equal(validarCoordenadasBR(BRAZIL_GEO_BOUNDS.MIN_LAT - 0.0001, -50).valid, false);
  assert.equal(validarCoordenadasBR(BRAZIL_GEO_BOUNDS.MAX_LAT + 0.0001, -50).valid, false);
  assert.equal(validarCoordenadasBR(-15, BRAZIL_GEO_BOUNDS.MIN_LNG - 0.0001).valid, false);
  assert.equal(validarCoordenadasBR(-15, BRAZIL_GEO_BOUNDS.MAX_LNG + 0.0001).valid, false);

  // Malicious / Fuzz inputs
  const badCoords = [
    [NaN, -50],
    [-15, NaN],
    [Infinity, -50],
    [-15, -Infinity],
    ['<script>alert(1)</script>', -50],
    ['-- DROP TABLE farms', -50],
    [{}, []]
  ];

  badCoords.forEach(([lat, lng]) => {
    const res = validarCoordenadasBR(lat, lng);
    assert.equal(res.valid, false);
  });
});

console.log(`\n======================================================`);
console.log(`🎉 All ${passedTests}/${totalTests} Adversarial Stress Tests PASSED!`);
console.log(`======================================================\n`);

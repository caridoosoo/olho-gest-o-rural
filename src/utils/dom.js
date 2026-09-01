/**
 * Safe DOM Manipulation & Sanitization Utilities for OLHO SPA
 * Prevents Cross-Site Scripting (XSS) by enforcing textContent,
 * DOM creation APIs, and secure attribute handling.
 */

/**
 * Escapes special HTML characters in a string.
 * @param {*} str - Raw input value
 * @returns {string} - HTML-safe escaped string
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Creates a text node from any value.
 * @param {*} text - Content for the text node
 * @returns {Text}
 */
export function safeText(text) {
  return document.createTextNode(text === null || text === undefined ? '' : String(text));
}

/**
 * Creates a DOM element with specified tag, attributes, and children.
 * String children are automatically converted to safe text nodes.
 * 
 * @param {string} tag - HTML tag name
 * @param {Object} [attributes={}] - HTML attributes, classes, styles, and event listeners
 * @param {...(Node|string|number|Array)} children - Child nodes or primitive text
 * @returns {HTMLElement}
 */
export function createElement(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  let resolvedChildren = children;

  // Guard attribute parsing: if the second argument is a Node, an Array, or a primitive,
  // treat it as a child rather than an attributes object.
  const isChild =
    (typeof Node !== 'undefined' && attributes instanceof Node) ||
    (attributes !== null && typeof attributes === 'object' && typeof attributes.nodeType === 'number') ||
    Array.isArray(attributes) ||
    (attributes !== null && attributes !== undefined && typeof attributes !== 'object');

  if (isChild) {
    resolvedChildren = [attributes, ...children];
  } else if (attributes && typeof attributes === 'object') {
    for (const [key, value] of Object.entries(attributes)) {
      if (value === null || value === undefined) continue;

      if (key === 'className' || key === 'class') {
        element.className = String(value);
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(element.style, value);
      } else if (key === 'style' && typeof value === 'string') {
        element.style.cssText = value;
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          element.dataset[dataKey] = String(dataVal);
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        const eventName = key.slice(2).toLowerCase();
        element.addEventListener(eventName, value);
      } else if (typeof value === 'boolean') {
        if (value) {
          element.setAttribute(key, '');
        }
      } else {
        element.setAttribute(key, String(value));
      }
    }
  }

  appendChildren(element, resolvedChildren);
  return element;
}

/**
 * Recursively appends children (Nodes, Strings, Arrays) to a parent node safely.
 * @param {Node} parent - Target parent node
 * @param {Array} children - List of children
 */
export function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(safeText(child));
    }
  }
}

/**
 * Creates a DocumentFragment containing the given children.
 * @param {...(Node|string|number|Array)} children
 * @returns {DocumentFragment}
 */
export function createFragment(...children) {
  const fragment = document.createDocumentFragment();
  appendChildren(fragment, children);
  return fragment;
}

/**
 * Clears all children from an element and appends new children safely.
 * @param {HTMLElement} element - Target container element
 * @param {...(Node|string|number|Array)} children - New children to append
 */
export function clearAndAppend(element, ...children) {
  if (!element) return;
  if (typeof element.replaceChildren === 'function') {
    const flatNodes = [];
    const flatten = (items) => {
      for (const item of items) {
        if (item === null || item === undefined) continue;
        if (Array.isArray(item)) flatten(item);
        else if (item instanceof Node) flatNodes.push(item);
        else flatNodes.push(safeText(item));
      }
    };
    flatten(children);
    element.replaceChildren(...flatNodes);
  } else {
    element.textContent = '';
    appendChildren(element, children);
  }
}

// Global window registration for compatibility
if (typeof window !== 'undefined') {
  window.OLHO_DOM = {
    escapeHtml,
    safeText,
    createElement,
    appendChildren,
    createFragment,
    clearAndAppend
  };
}

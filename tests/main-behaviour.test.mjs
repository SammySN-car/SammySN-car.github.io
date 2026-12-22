import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert';
import vm from 'node:vm';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');

// Just enough DOM for main.js's theme toggle and mobile nav.
function el(attrs = {}) {
  const listeners = {};
  const classes = new Set();
  return {
    attrs: { ...attrs },
    focused: false,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
      contains: (c) => classes.has(c),
    },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    dispatch: (type, ev = {}) => (listeners[type] || []).forEach((fn) => fn(ev)),
    focus() { this.focused = true; },
    querySelectorAll: () => [],
  };
}

function boot(theme) {
  const root = el({ 'data-theme': theme });
  const themeBtn = el({ 'aria-label': 'Toggle color theme' });
  const navToggle = el({ 'aria-expanded': 'false' });
  const navMenu = el();
  const byId = { 'theme-toggle': themeBtn, 'nav-toggle': navToggle, 'nav-menu': navMenu };
  const doc = el();
  Object.assign(doc, {
    documentElement: root,
    getElementById: (id) => byId[id] || null,
    querySelectorAll: () => [],
  });
  const stored = {};
  vm.runInNewContext(js, {
    document: doc,
    window: { matchMedia: () => ({ matches: true }) },
    localStorage: { setItem: (k, v) => { stored[k] = v; } },
  });
  doc.dispatch('DOMContentLoaded');
  return { root, themeBtn, navToggle, navMenu, doc, stored };
}

test('theme toggle label describes the action from first paint', () => {
  assert.strictEqual(boot('dark').themeBtn.attrs['aria-label'], 'Switch to light theme');
  assert.strictEqual(boot('light').themeBtn.attrs['aria-label'], 'Switch to dark theme');
});

test('loading the page does not persist the system theme', () => {
  assert.deepStrictEqual(boot('light').stored, {});
});

test('clicking the theme toggle flips and stores the theme', () => {
  const { root, themeBtn, stored } = boot('dark');
  themeBtn.dispatch('click');
  assert.strictEqual(root.attrs['data-theme'], 'light');
  assert.strictEqual(stored.theme, 'light');
  assert.strictEqual(themeBtn.attrs['aria-label'], 'Switch to dark theme');
});

test('Escape closes the open mobile menu and returns focus to the toggle', () => {
  const { navToggle, navMenu, doc } = boot('dark');
  navToggle.dispatch('click');
  assert.strictEqual(navToggle.attrs['aria-expanded'], 'true');
  assert.ok(navMenu.classList.contains('is-open'));
  doc.dispatch('keydown', { key: 'Escape' });
  assert.strictEqual(navToggle.attrs['aria-expanded'], 'false');
  assert.ok(!navMenu.classList.contains('is-open'));
  assert.ok(navToggle.focused);
});

test('Escape does nothing when the menu is closed', () => {
  const { navToggle, doc } = boot('dark');
  doc.dispatch('keydown', { key: 'Escape' });
  assert.ok(!navToggle.focused);
});

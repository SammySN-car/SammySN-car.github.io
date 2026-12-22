import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');

// Run the real inline <head> script (not a copy of it) against a stubbed browser.
const headScript = html.match(/<head>[\s\S]*?<script>([\s\S]*?)<\/script>/)[1];

function runHead({ stored = null, prefersLight = false, storageThrows = false } = {}) {
  const attrs = {};
  const classes = new Set();
  const documentElement = {
    setAttribute: (k, v) => { attrs[k] = v; },
    classList: { add: (c) => classes.add(c) },
  };
  const localStorage = {
    getItem: () => {
      if (storageThrows) throw new Error('SecurityError');
      return stored;
    },
  };
  const window = { matchMedia: (q) => ({ matches: q.includes('light') && prefersLight }) };
  vm.runInNewContext(headScript, { document: { documentElement }, localStorage, window });
  return { theme: attrs['data-theme'], classes };
}

test('head script uses stored theme when valid', () => {
  assert.strictEqual(runHead({ stored: 'light' }).theme, 'light');
  assert.strictEqual(runHead({ stored: 'dark', prefersLight: true }).theme, 'dark');
});

test('head script falls back to system preference when stored is missing or bogus', () => {
  assert.strictEqual(runHead({ prefersLight: true }).theme, 'light');
  assert.strictEqual(runHead({ prefersLight: false }).theme, 'dark');
  assert.strictEqual(runHead({ stored: 'bogus', prefersLight: true }).theme, 'light');
});

test('head script survives blocked storage', () => {
  assert.strictEqual(runHead({ storageThrows: true }).theme, 'dark');
});

test('head script marks JS as available so reveal can hide content', () => {
  assert.ok(runHead().classes.has('js'));
  assert.ok(runHead({ storageThrows: true }).classes.has('js'));
});

test('reveal only hides content when JS is running', () => {
  // A bare `.reveal { opacity: 0 }` leaves the whole page blank without JS.
  for (const m of css.matchAll(/([^{}]*\.reveal[^{}]*)\{([^}]*)\}/g)) {
    if (/opacity:\s*0[;\s]/.test(m[2])) {
      assert.match(m[1], /\.js\s+\.reveal/, `selector "${m[1].trim()}" hides content without JS`);
    }
  }
});

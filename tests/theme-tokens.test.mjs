import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert';

const css = readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');

test('defines dark theme tokens on :root', () => {
  assert.match(css, /:root\s*\{[^}]*--bg:\s*#101214/);
  assert.match(css, /--surface:\s*#171a1e/);
  assert.match(css, /--primary:\s*#8c9bff/);
  assert.match(css, /--pass:\s*#4cc38a/);
  assert.match(css, /--text:\s*#e8eae6/);
});

test('defines light theme overrides', () => {
  assert.match(css, /\[data-theme="light"\]/);
  assert.match(css, /--bg:\s*#f3f4f1/);
  assert.match(css, /--primary:\s*#2f4bff/);
  assert.match(css, /--mark:\s*#ffe45c/);
});

test('score highlight animation respects reduced motion', () => {
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.mark/);
});

test('gates scroll-behavior behind no-preference', () => {
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*scroll-behavior:\s*smooth/);
});

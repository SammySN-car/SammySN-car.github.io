// Offline HTML and link checks: no network, so CI stays deterministic.
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const body = html.replace(/<script>[\s\S]*?<\/script>/g, '');

const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const attr = (name) => [...body.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((m) => m[1]);

test('ids are unique', () => {
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepStrictEqual(dupes, []);
});

test('every in-page anchor points at an existing id', () => {
  const missing = attr('href')
    .filter((h) => h.startsWith('#') && h !== '#')
    .filter((h) => !ids.includes(h.slice(1)));
  assert.deepStrictEqual(missing, []);
});

test('aria-controls and aria-labelledby reference existing ids', () => {
  const refs = [...attr('aria-controls'), ...attr('aria-labelledby')].flatMap((v) => v.split(/\s+/));
  assert.deepStrictEqual(refs.filter((r) => !ids.includes(r)), []);
});

test('local href/src targets exist in the repo', () => {
  const local = [...attr('href'), ...attr('src')].filter(
    (u) => u && !/^(?:[a-z]+:|#|\/\/)/i.test(u),
  );
  assert.ok(local.length > 0, 'expected local assets (css/js/favicon)');
  const missing = local.filter((u) => !existsSync(new URL(u.split(/[?#]/)[0], root)));
  assert.deepStrictEqual(missing, []);
});

test('external links are well-formed https URLs', () => {
  const bad = attr('href').filter((u) => /^[a-z]+:/i.test(u) && !/^(https:\/\/[^\s/]+\.[^\s]+|mailto:[^\s@]+@[^\s@]+\.\w+)$/.test(u));
  assert.deepStrictEqual(bad, []);
});

test('images have alt text and buttons have an accessible name', () => {
  for (const tag of body.match(/<img\b[^>]*>/g) || []) assert.match(tag, /\salt="/, tag);
  for (const m of body.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    const text = m[2].replace(/<[^>]+>/g, '').trim();
    assert.ok(/aria-label="[^"]+"/.test(m[1]) || text, `unnamed button: ${m[0].slice(0, 80)}`);
  }
});

test('core elements are balanced', () => {
  for (const tag of ['section', 'article', 'ul', 'dl', 'details', 'table', 'nav', 'main', 'a', 'button']) {
    const open = (body.match(new RegExp(`<${tag}\\b`, 'g')) || []).length;
    const close = (body.match(new RegExp(`</${tag}>`, 'g')) || []).length;
    assert.strictEqual(open, close, `<${tag}>: ${open} open vs ${close} close`);
  }
});

test('head carries description, canonical, favicon and social meta', () => {
  for (const needle of [
    'name="description"',
    'rel="canonical"',
    'rel="icon"',
    'name="theme-color"',
    'property="og:title"',
    'property="og:description"',
  ]) {
    assert.ok(html.includes(needle), `missing ${needle}`);
  }
});

test('theme script runs before the stylesheet to avoid a flash', () => {
  assert.ok(html.indexOf("setAttribute('data-theme'") < html.indexOf('css/styles.css'));
});

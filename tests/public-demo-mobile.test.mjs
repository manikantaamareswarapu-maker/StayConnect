import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
test('sample photo is a separate image and save action is a native control', () => {
  const component = read('src/app/property-browser.tsx');
  assert.match(component, /<img[^>]*alt="Illustrative apartment interior"/);
  assert.match(component, /loading="lazy"/);
  assert.match(component, /srcSet=/);
  assert.doesNotMatch(component, /role="img"/);
  assert.match(component, /aria-pressed=\{saved\.includes\(h\.id\)\}/);
});
test('public demo is disconnected from the backend and noindex remains', () => {
  assert.match(read('src/lib/supabase-browser.ts'), /supabaseConfigured: boolean = false/);
  assert.match(read('src/app/layout.tsx'), /robots: \{ index: false, follow: false \}/);
});

test('demo hero uses responsive eager image; inactive notification bell is not in root layout', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /fetchPriority="high"/);
  assert.match(page, /srcSet=/);
  assert.doesNotMatch(read('src/app/layout.tsx'), /NotificationBell/);
});

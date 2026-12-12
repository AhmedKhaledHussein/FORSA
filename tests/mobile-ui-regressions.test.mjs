import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const layout = read('../app/layout.jsx');
const profileStyles = read('../app/experience.css');

test('the floating share control is not mounted globally', () => {
  assert.doesNotMatch(layout, /import ShareButton from ['"]\.\/share-button['"]/);
  assert.doesNotMatch(layout, /<ShareButton\s*\/>/);
});

test('mobile profile navigation uses compact content-sized rounded pills', () => {
  assert.match(profileStyles, /Mobile profile navigation: compact content-sized pills/);
  assert.match(profileStyles, /\.profile-builder \.pb-nav-item\s*\{[^}]*width:max-content/s);
  assert.match(profileStyles, /\.profile-builder \.pb-nav-item\s*\{[^}]*border-radius:999px/s);
  assert.match(profileStyles, /\.profile-builder \.pb-nav-icon svg\{width:18px!important;height:18px!important\}/);
});

test('Arabic homepage search preserves RTL alignment and shifts the action inward', () => {
  assert.match(profileStyles, /html\[lang=ar\] \.hero-search\s*\{[^}]*direction:rtl/s);
  assert.match(profileStyles, /html\[lang=ar\] \.hero-search input\s*\{[^}]*text-align:right/s);
  assert.match(profileStyles, /@media\(max-width:650px\)\s*\{\s*html\[lang=ar\] \.hero-search\{padding-left:4px;padding-right:10px\}/s);
});

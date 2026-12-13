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


const workspace = read('../app/home-client.jsx');
const dock = read('../app/pwa-ui.jsx');
const pwaStyles = read('../app/pwa.css');

test('mobile workspace has no drawer and exposes the workspace hub directly', () => {
  assert.ok(workspace.includes('mobile-workspace-home'));
  assert.ok(workspace.includes("{shell&&!mobileViewport&&<aside className={'workspace-sidebar"));
  assert.ok(workspace.includes('{shell&&!mobileViewport&&sideOpen&&<button className="ghost drawer-shade"'));
  assert.ok(workspace.includes("mobileViewport&&shell&&!adminArea&&page==='dashboard'"));
  assert.ok(workspace.includes("mobileViewport&&shell&&adminArea&&page==='admin'"));
  assert.ok(pwaStyles.includes('.workspace-shell .workspace-sidebar'));
  assert.ok(pwaStyles.includes('.workspace-shell .drawer-shade'));
});

test('mobile profile overview is a vertical profile and editor is a separate view', () => {
  const profile = read('../app/profile-builder.jsx');
  assert.ok(profile.includes('pb-mobile-overview'));
  assert.ok(profile.includes('pb-mobile-editor-mode'));
  assert.ok(profile.includes("const openEditor=(section='overview')"));
  assert.ok(profile.includes('Back to profile'));
  assert.ok(profile.includes("key:'skills-interests'"));
  assert.ok(profile.includes("key:'experience-projects'"));
  assert.ok(profile.includes("key:'education-certifications'"));
  assert.ok(profile.includes("key:'languages-links'"));
  assert.ok(profile.includes("key:'availability'"));
  assert.ok(profile.includes("key:'settings'"));
  for (const section of ['education','experience','projects','certifications','languages','links','preferences','privacy']) {
    assert.ok(profile.includes("['"+section+"'") || profile.includes("openEditor('"+section+"')") || profile.includes("section:'"+section+"'"));
  }
});

test('mobile dock uses a floating active icon surface and respects safe areas', () => {
  assert.ok(dock.includes('className="mobile-nav-icon"'));
  assert.ok(pwaStyles.includes('.mobile-nav .mobile-active .mobile-nav-icon{background:var(--primary)'));
  assert.ok(pwaStyles.includes('env(safe-area-inset-bottom)'));
});

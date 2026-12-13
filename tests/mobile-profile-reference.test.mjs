import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const profile = read('../app/profile-builder.jsx');
const styles = read('../app/experience.css');
const pwaStyles = read('../app/pwa.css');
const icons = read('../app/admin-console.jsx');

test('mobile profile follows the centered reference hierarchy without replacing the desktop editor', () => {
  assert.ok(profile.includes('pb-ref-hero'));
  assert.ok(profile.includes('pb-ref-username-row'));
  assert.ok(profile.includes("t('About me','عني')"));
  assert.ok(profile.includes("t('Quick information','معلومات سريعة')"));
  assert.ok(profile.includes("t('Skills','المهارات')"));
  assert.ok(profile.includes("t('Skill challenge','تحدي المهارات')"));
  assert.ok(profile.includes("if(mobileViewport&&!editorOpen&&!onboarding)"));
  assert.ok(profile.includes('pb-mobile-editor-mode'));
});

test('all existing profile collections remain reachable through grouped mobile sections', () => {
  for (const group of ['skills-interests','experience-projects','education-certifications','languages-links','availability','settings']) {
    assert.ok(profile.includes("key:'"+group+"'"), 'missing profile group: '+group);
  }
  for (const section of ['projects','certifications','privacy']) {
    assert.ok(profile.includes("['"+section+"'") || profile.includes("openEditor('"+section+"')"), 'missing editor section: '+section);
  }
  assert.ok(profile.includes("sectionCounts.education+sectionCounts.certifications"));
  assert.ok(profile.includes("sectionCounts.experience+sectionCounts.projects"));
  assert.ok(profile.includes("sectionCounts.languages+sectionCounts.links"));
});

test('quick information is based on profile and collection data, not placeholder records', () => {
  assert.ok(profile.includes('collections.education[0]?.institution_name'));
  assert.ok(profile.includes('collections.experience.length'));
  assert.ok(profile.includes('availabilitySelected'));
  assert.ok(profile.includes("t('No work experience added','لم تتم إضافة خبرات عمل')"));
});

test('mobile profile uses SVG icons for all new visual controls', () => {
  for (const name of ['edit','map-pin','trophy','medal','compass']) {
    assert.ok(icons.includes('shapes.'+name) || icons.includes("shapes['"+name+"']"), 'missing SVG icon: '+name);
  }
  assert.ok(profile.includes('<AdminIcon name="trophy"'));
  assert.ok(profile.includes("icon:'map-pin'"));
  assert.doesNotMatch(profile, /[\u{1F300}-\u{1FAFF}]/u);
});

test('mobile profile cards support both themes, responsive spacing and the installed-app dock', () => {
  assert.ok(styles.includes('html[data-theme=dark] .pb-mobile-overview'));
  assert.ok(styles.includes('html[data-theme=light] .pb-mobile-overview'));
  assert.ok(styles.includes('.app:has(.pb-mobile-overview) .mobile-nav .mobile-active'));
  assert.ok(pwaStyles.includes('env(safe-area-inset-bottom)'));
  assert.ok(styles.includes('.pb-ref-group-row'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const profile = read('../app/profile-builder.jsx');
const styles = read('../app/experience.css');
const pwaStyles = read('../app/pwa.css');
const pwaUi = read('../app/pwa-ui.jsx');
const icons = read('../app/admin-icon.jsx');

test('mobile profile follows the centered reference hierarchy without replacing the desktop editor', () => {
  assert.ok(profile.includes('pb-ref-hero'));
  assert.ok(profile.includes('pb-ref-username-row'));
  assert.ok(profile.includes("t('About me','عني')"));
  assert.ok(profile.includes("t('Quick information','معلومات سريعة')"));
  assert.ok(profile.includes("t('Skills','المهارات')"));
  assert.ok(!profile.includes('pb-ref-card pb-ref-challenge'));
  assert.ok(profile.includes("if(mobileViewport&&!editorOpen&&!onboarding)"));
  assert.ok(profile.includes('pb-mobile-editor-mode'));
});

test('all existing profile collections remain reachable through grouped mobile sections', () => {
  for (const group of ['experience-projects','education-certifications','languages','social-links','availability','settings']) {
    assert.ok(profile.includes("key:'"+group+"'"), 'missing profile group: '+group);
  }
  for (const section of ['projects','certifications','privacy']) {
    assert.ok(profile.includes("['"+section+"'") || profile.includes("openEditor('"+section+"')"), 'missing editor section: '+section);
  }
  assert.ok(profile.includes("t('Skills','المهارات')"));
  assert.ok(!profile.includes("key:'skills',icon:'spark',title:t('Skills','المهارات')"));
  assert.ok(profile.includes("sectionCounts.education+sectionCounts.certifications"));
  assert.ok(profile.includes("sectionCounts.experience+sectionCounts.projects"));
  assert.ok(profile.includes("sectionCounts.languages"));
  assert.ok(profile.includes("sectionCounts.links"));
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
  assert.ok(profile.includes('<ProfileActionIcon name="plus"'));
  assert.ok(profile.includes('<ProfileActionIcon name="close"'));
  assert.ok(profile.includes("icon:'map-pin'"));
  assert.doesNotMatch(profile, /[\u{1F300}-\u{1FAFF}]/u);
});

test('mobile profile cards support both themes, responsive spacing and the installed-app dock', () => {
  assert.ok(styles.includes('html[data-theme=dark] .pb-mobile-overview'));
  assert.ok(styles.includes('html[data-theme=light] .pb-mobile-overview'));
  assert.ok(pwaUi.includes("import {TabBar} from 'glisse'"));
  assert.ok(pwaUi.includes('<TabBar'));
  assert.ok(pwaStyles.includes('.forsa-glisse-tabbar'));
  assert.ok(!styles.includes('.app:has(.pb-mobile-overview) .mobile-nav .mobile-active .mobile-nav-icon'));
  assert.ok(pwaStyles.includes('env(safe-area-inset-bottom)'));
  assert.ok(styles.includes('.pb-ref-group-row'));
});


test('mobile profile spacing overrides the global section margins that caused oversized gaps', () => {
  const profileStyles = styles.slice(styles.lastIndexOf('/* FORSA mobile profile — compact section rhythm and official violet identity. */'));
  assert.ok(profileStyles.includes('.pb-mobile-overview>section{margin:0!important}'));
  assert.ok(profileStyles.includes('gap:12px'));
  assert.ok(profileStyles.includes('padding:4px 0 20px'));
});

test('mobile profile uses the official FORSA violet palette consistently in both themes', () => {
  const profileStyles = styles.slice(styles.lastIndexOf('/* FORSA mobile profile — compact section rhythm and official violet identity. */'));
  assert.ok(profileStyles.includes('--pb-ref-accent:var(--forsa-lightViolet,#9B65FF)'));
  assert.ok(profileStyles.includes('--pb-ref-accent:var(--forsa-violet,#713CFF)'));
  assert.ok(profileStyles.includes('--pb-ref-accent-strong:var(--forsa-primary,#3210E8)'));
  const glass = read('../app/liquid-glass.css');
  assert.match(glass, /html\[data-theme=dark\] \.forsa-glisse-tabbar\{/);
  assert.match(glass, /html\[data-theme=light\] \.forsa-glisse-tabbar\{/);
  assert.ok(!pwaUi.includes("'--lg-foreground'"), 'dock colours must follow the theme, not be fixed inline');
  assert.ok(!profileStyles.includes('--pb-dock-accent'));
  assert.doesNotMatch(profileStyles, /#76cfdd|#5b36cb|#08272d|#f4bb38|#3bd68c/i);
  assert.doesNotMatch(profile, /tone:'(?:cyan|amber|violet|green|muted)'/);
  assert.ok(profile.includes("tone:'brand'"));
});

test('mobile account includes all workspace destinations in the profile overview', () => {
  assert.ok(profile.includes('pb-ref-workspace'));
  for (const destination of ['dashboard','applications','calendar','notifications']) {
    assert.ok(profile.includes("['"+destination+"'"), 'missing workspace destination: '+destination);
  }
  for (const removed of ['settings','help','home','site','tools']) assert.ok(!profile.includes("['"+removed+"'"), 'removed workspace shortcut is still present: '+removed);
  assert.ok(profile.includes('go?.(id)'));
  assert.ok(profile.includes('forsa:profile-home'));
  assert.ok(profile.includes('history.pushState'));
});

test('mobile profile identifiers and email addresses cannot expand or clip their cards',()=>{
 assert.match(styles,/\.pb-mobile-overview\{[^}]*width:100%[^}]*min-width:0/s);
 assert.match(styles,/\.pb-mobile-overview>\.pb-ref-username-row\{[^}]*width:100%/s);
 assert.match(styles,/\.pb-mobile-overview \.pb-ref-username-row>b\{[^}]*min-width:0[^}]*overflow-wrap:anywhere/s);
 assert.match(styles,/\.pb-mobile-overview \.pb-ref-about-email span\{[^}]*min-width:0[^}]*word-break:break-word/s);
});
test('institution picker uses a cancellable search and stays visible above the mobile keyboard',()=>{
 assert.ok(profile.includes('createPortal('));
 assert.ok(profile.includes('new AbortController()'));
 assert.ok(profile.includes('controller.abort()'));
 assert.ok(profile.includes('window.visualViewport'));
 assert.ok(profile.includes('aria-expanded={open}'));
 assert.ok(profile.includes('role="listbox"'));
 assert.ok(styles.includes('.pb-institution-results{position:fixed!important'));
 assert.ok(styles.includes('html[data-theme] .pb-institution-results .pb-institution-result'));
 assert.ok(styles.includes('pb-result-recognition.officially_listed'));
});

test('institution lookup only queries while open and repositions after every query change',()=>{
 assert.ok(profile.includes("if(!open){setResults([]);setLoading(false);setFetchError('');return undefined}"));
 assert.ok(profile.includes('[open,query,filterCountry,filterType,filterOwnership,ar]'));
 assert.ok(profile.includes('[open,query,results.length,loading,fetchError,filterCountry,filterType,filterOwnership]'));
});

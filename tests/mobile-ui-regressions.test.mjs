import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const layout = read('../app/layout.jsx');
const profileStyles = read('../app/experience.css');
const heroStyles = read('../app/globals.css');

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

test('English mobile homepage hero matches the Arabic two-line layout and lower search placement',()=>{
  assert.ok(workspace.includes('englishHeroTitleParts'));
  assert.ok(workspace.includes('className="hero-title-line"'));
  const englishHero=heroStyles.slice(heroStyles.lastIndexOf('/* English mobile homepage hero mirrors the Arabic two-line composition'));
  assert.match(englishHero,/hero-banner--ltr \.hero-copy \.eyebrow[\s\S]*display:none!important/);
  assert.match(englishHero,/hero-banner--ltr \.hero-copy h1 \.hero-title-line[\s\S]*display:block!important/);
  assert.match(englishHero,/hero-banner--ltr \.hero-copy \.hero-search[\s\S]*margin:0!important/);
  assert.match(englishHero,/padding:30px 20px max\(58px,env\(safe-area-inset-bottom\)\)/);
});


test('customer mobile account owns the workspace tools and the header launcher is notifications', () => {
  assert.ok(workspace.includes('mobile-admin-home'));
  const headerStart=workspace.indexOf('<header className='),headerEnd=workspace.indexOf('</header>',headerStart);
  const header=workspace.slice(headerStart,headerEnd),actionsStart=header.indexOf('<div className="headerActions">'),bellIndex=header.indexOf('<NotificationBell');
  assert.ok(actionsStart>=0&&bellIndex>actionsStart);
  assert.equal((header.match(/<NotificationBell/g)||[]).length,1);
  assert.ok(header.indexOf('<AppearanceMenu')>actionsStart);
  assert.ok(header.indexOf('language-trigger')<bellIndex);
  assert.ok(workspace.includes('items={inbox.items}'));
  assert.ok(workspace.includes("mobileViewport&&shell&&adminArea&&page==='admin'"));
  assert.doesNotMatch(workspace, /mobile-workspace-home/);
  assert.doesNotMatch(workspace, /mobileViewport&&shell&&!adminArea&&page==='dashboard'/);
  assert.ok(workspace.includes('go={go}'));
  assert.ok(pwaStyles.includes('.workspace-shell .workspace-sidebar'));
  assert.ok(pwaStyles.includes('.workspace-shell .drawer-shade'));
});
test('mobile workspace layout is width-contained and profile editors use dock-safe sticky actions', () => {
  assert.ok(pwaStyles.includes('overflow-x:clip'));
  assert.ok(pwaStyles.includes('.workspace-shell>main'));
  assert.ok(pwaStyles.includes('var(--forsa-dock-height,0px) + 8px'));
  const profile = read('../app/profile-builder.jsx');
  assert.ok(profile.includes('<section className="pb-main">'));
  assert.doesNotMatch(profile, /<main className="pb-main">/);
});
test('mobile profile overview is a vertical profile and editor is a separate view', () => {
  const profile = read('../app/profile-builder.jsx');
  assert.ok(profile.includes('pb-mobile-overview'));
  assert.ok(profile.includes('pb-mobile-editor-mode'));
  assert.ok(profile.includes("const openEditor=(section='overview')"));
  assert.ok(profile.includes('Back to profile'));
  assert.ok(!profile.includes("key:'skills'"));
  assert.ok(profile.includes("t('Skills','المهارات')"));
  assert.ok(profile.includes("key:'experience-projects'"));
  assert.ok(profile.includes("key:'education-certifications'"));
  assert.ok(profile.includes("key:'languages'"));
  assert.ok(profile.includes("key:'social-links'"));
  assert.ok(profile.includes("key:'availability'"));
  assert.ok(profile.includes("key:'settings'"));
  for (const section of ['education','experience','projects','certifications','languages','links','preferences','privacy']) {
    assert.ok(profile.includes("['"+section+"'") || profile.includes("openEditor('"+section+"')") || profile.includes("section:'"+section+"'"));
  }
});


test('mobile glass dock uses five equal fixed slots with a contained selection lens',()=>{
  assert.ok(dock.includes('<nav'));
  assert.ok(dock.includes('className="mobile-nav"'));
  assert.ok(dock.includes('className="mobile-nav-item"'));
  assert.ok(dock.includes('className="mobile-nav-indicator"'));
  assert.ok(dock.includes('onDockClick(id)'));
  assert.ok(dock.includes('(rtl?[...items].reverse():items)'));
  assert.doesNotMatch(dock,/import \{TabBar\} from 'glisse'/);
  assert.match(pwaStyles,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(pwaStyles,/height:72px!important/);
  assert.match(pwaStyles,/\.mobile-nav-indicator[\s\S]*max-width:calc\(20% - 2px\)/);
});
test('mobile dock labels and icons remain inside each equal-width slot',()=>{
  assert.match(pwaStyles,/\.mobile-nav-item,[\s\S]*width:100%!important/);
  assert.match(pwaStyles,/\.mobile-nav-label[\s\S]*font-size:10px!important/);
  assert.match(pwaStyles,/\.mobile-nav-icon svg[\s\S]*width:25px!important/);
  assert.ok(pwaStyles.includes('env(safe-area-inset-bottom)'));
});
test('bookmark and carousel controls use fixed compact dimensions',()=>{
  assert.match(heroStyles,/\.home-layout \.save-opportunity-button,[\s\S]*width:42px!important/);
  assert.match(heroStyles,/\.home-layout \.rail-arrow,[\s\S]*width:46px!important/);
  assert.match(heroStyles,/\.home-layout \.actions>button,[\s\S]*min-height:44px!important/);
});
test('mobile public header utilities render as unboxed icons while retaining circular avatar',()=>{
  assert.match(heroStyles,/\.app>header\.public-header \.headerActions>button[\s\S]*border:0!important/);
  assert.match(heroStyles,/\.app>header\.public-header \.headerActions \.nav-avatar[\s\S]*border-radius:50%!important/);
});

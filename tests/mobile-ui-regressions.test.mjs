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
const navigationUi = read('../app/navigation-ui.jsx');
const notificationUi = read('../app/notification-ui.jsx');
const notificationStyles = read('../app/notifications.css');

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


test('mobile navigation uses the native Glisse Liquid Glass TabBar',()=>{
  assert.ok(dock.includes("import {TabBar} from 'glisse'"));
  assert.ok(dock.includes('<TabBar'));
  assert.ok(dock.includes('className="forsa-glisse-tabbar"'));
  assert.ok(dock.includes('onValueChange={open}'));
  assert.ok(dock.includes("value={activeId}"));
  assert.ok(dock.includes("value:'for-you'"));
  assert.ok(dock.includes("value:'saved'"));
  assert.ok(dock.includes("value:'profile'"));
  assert.ok(layout.includes("import 'glisse/styles.css'"));
  assert.ok(pwaStyles.includes('.forsa-glisse-tabbar'));
  assert.doesNotMatch(pwaStyles,/\.mobile-nav-indicator|\.mobile-nav-item/);
});
const glassStyles=readFileSync(new URL('../app/liquid-glass.css',import.meta.url),'utf8');
const glassUi=readFileSync(new URL('../app/glass-ui.jsx',import.meta.url),'utf8');
const homeSource=readFileSync(new URL('../app/home-client.jsx',import.meta.url),'utf8');
const experienceStyles=readFileSync(new URL('../app/experience.css',import.meta.url),'utf8');
test('actions share one Glisse button with finger-sized targets',()=>{
  assert.ok(glassUi.includes("import {Button,Switch} from 'glisse'"));
  assert.match(glassStyles,/--fx-control:44px/);
  assert.match(glassStyles,/fx-card-save\{--fx-control:42px/);
  assert.match(glassStyles,/rail-arrow\.rail-arrow\.rail-arrow\{--fx-control:48px/);
  assert.ok(!homeSource.includes('className="secondary"'));
});
test('global button colours never repaint Glisse controls',()=>{
  const rule=experienceStyles.split('\n').find(line=>line.startsWith('html[data-theme] button:not('));
  assert.ok(rule.includes(':not([class*="lg-"])'));
});
test('the Arabic dock reverses its tabs because Glisse positions its selection left to right',()=>{
  assert.ok(dock.includes('dir="ltr"'));
  assert.ok(dock.includes('items={rtl?[...items].reverse():items}'));
});
test('opportunity cards stay cheap: no live glass, memoised, shelves mounted on approach',()=>{
  const card=readFileSync(new URL('../app/opportunity-card.jsx',import.meta.url),'utf8');
  assert.ok(card.includes('memo(function OpportunityCard'));
  assert.ok(!card.includes("'glisse'")&&!card.includes('<Action'));
  assert.ok(glassUi.includes('new IntersectionObserver('));
  assert.ok(homeSource.includes('useDeferredValue(query)'));
});
test('long opportunity lists are paged and the clear button reaches the query',()=>{
  assert.match(homeSource,/list\.slice\(0,cardLimit\)/);
  assert.ok(homeSource.includes('onValueChange={Q}'));
});

test('menus and lists share one Glisse glass layer opened over the page',()=>{
  const menu=readFileSync(new URL('../app/glass-menu.jsx',import.meta.url),'utf8');
  assert.ok(menu.includes("import {Glass} from 'glisse'"));
  assert.ok(menu.includes('createPortal('));
  assert.ok(navigationUi.includes('<GlassMenu'));
  assert.ok(notificationUi.includes('<Glass className={\'notification-bell-panel'));
  for(const file of ['home-client','account-pages','profile-builder','admin-console','reports-center','notification-center','opportunity-editor','workspace-tools'])
    assert.doesNotMatch(readFileSync(new URL('../app/'+file+'.jsx',import.meta.url),'utf8'),/<select\b/,file+' must use GlassSelect');
});
test('hover never paints native button colours over Glisse controls',()=>{
  // iOS keeps :hover after a tap, which left a purple shape behind the pressed tab.
  assert.match(heroStyles,/@media\(hover:hover\)\{button:where\(:not\(\[class\*="lg-"\]\)\):hover/);
  assert.match(glassStyles,/\.forsa-glisse-tabbar\.lg-tab-bar\{[^}]*--lg-tab-dispersion:0/);
});

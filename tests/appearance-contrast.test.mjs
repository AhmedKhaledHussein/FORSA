import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const palettes={"light":{"bg":"#FFFFFF","surface":"#FFFFFF","surface2":"#F8F6FC","line":"#E4DDEE","fg":"#20182E","muted":"#665D73","accent":"#6035C5","primary":"#5630D5","soft":"#F1EBFF","header":"#FFFFFF","footer":"#181128","heroA":"#FAF8FF","heroB":"#F1ECFC","artA":"#FFFFFF","artB":"#F1E9FF","artLine":"#DCD0F3","artText":"#4C2E94","artShadow":"0 12px 28px #47258214","glow":"#CBB7F54D","searchShadow":"0 5px 18px #4227750D","featureA":"#F5F0FF","featureB":"#FFFFFF","featureText":"#211831","featureMuted":"#665D73"},"dark":{"bg":"#0A0910","surface":"#12111A","surface2":"#181622","line":"#2A2540","fg":"#F5F2FF","muted":"#A8A0BD","accent":"#B18CFF","primary":"#7C4DFF","soft":"#1E1830","header":"#0C0B13","footer":"#09080F","heroA":"#0A0910","heroB":"#0D0C14","artA":"#151320","artB":"#12111A","artLine":"#342B52","artText":"#F2EEFF","artShadow":"0 12px 28px #00000040","glow":"#7C4DFF12","searchShadow":"0 8px 24px #00000047","featureA":"#181622","featureB":"#12111A","featureText":"#F5F2FF","featureMuted":"#A8A0BD"}};
function lum(hex){const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
for(const [mode,p] of Object.entries(palettes))test(mode+' palette text contrast',()=>{for(const [fg,bg] of [[p.fg,p.bg],[p.fg,p.surface],[p.muted,p.surface],[p.muted,p.surface2],[p.accent,p.surface],[p.artText,p.artA],[p.featureMuted,p.featureA],['#FFFFFF',p.primary]])assert.ok(contrast(fg,bg)>=4.5,fg+' / '+bg+' = '+contrast(fg,bg))});
test('hero illustration and shadow use theme tokens',()=>{const css=readFileSync(new URL('../app/experience.css',import.meta.url),'utf8');assert.ok(css.includes('.visual-symbol{background:linear-gradient(145deg,var(--art-a),var(--art-b))'));assert.ok(css.includes('.hero-search{box-shadow:var(--search-shadow)'));});

test('dark mode and system fallback use the same near-black tokens',()=>{const css=readFileSync(new URL('../app/experience.css',import.meta.url),'utf8');const expected="--bg:#0A0910;--surface:#12111A;--surface-2:#181622;--line:#2A2540;--fg:#F5F2FF;--muted:#A8A0BD;--accent:#B18CFF;--primary:#7C4DFF;--soft:#1E1830;--header:#0C0B13;--footer:#09080F;--hero-a:#0A0910;--hero-b:#0D0C14;--art-a:#151320;--art-b:#12111A;--art-line:#342B52;--art-text:#F2EEFF;--art-shadow:0 12px 28px #00000040;--art-glow:#7C4DFF12;--search-shadow:0 8px 24px #00000047;--feature-a:#181622;--feature-b:#12111A;--feature-text:#F5F2FF;--feature-muted:#A8A0BD;--on-primary:#fff";assert.ok(css.includes('html[data-theme=dark]{'+expected+';color-scheme:dark}'));assert.ok(css.includes('@media(prefers-color-scheme:dark){html:not([data-theme]){'+expected+';color-scheme:dark}}'));assert.ok(css.includes('html[data-theme=dark] .home-intro{background:radial-gradient(ellipse at 24% 44%,#7C4DFF0D,transparent 42%)'));});

test('purple appearance is removed and existing saved values fall back to dark',()=>{const nav=readFileSync(new URL('../app/navigation-ui.jsx',import.meta.url),'utf8');const home=readFileSync(new URL('../app/home-client.jsx',import.meta.url),'utf8');const layout=readFileSync(new URL('../app/layout.jsx',import.meta.url),'utf8');const cssFiles=['../app/experience.css','../app/admin-reference.css','../app/admin-pages.css','../app/typography.css'];assert.ok(nav.includes("export const modes=['system','light','dark'];"));assert.ok(!nav.includes("purple:['Purple'"));assert.ok(!home.includes('option value="purple"'));assert.ok(layout.includes("if(a==='purple')a='dark'"));for(const file of cssFiles)assert.doesNotMatch(readFileSync(new URL(file,import.meta.url),'utf8'),/data-theme=purple/);const sql=readFileSync(new URL('../supabase/migrations/20261212035429_remove_purple_appearance_mode.sql',import.meta.url),'utf8');assert.ok(sql.includes("where appearance = 'purple'"));assert.ok(sql.includes("check (appearance in ('system', 'light', 'dark'))"));});
test('homepage hero is full-bleed and switches to the original portrait artwork on mobile',()=>{
 const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
 const home=readFileSync(new URL('../app/home-client.jsx',import.meta.url),'utf8');
 const workspace=readFileSync(new URL('../app/workspace-tools.jsx',import.meta.url),'utf8');
 assert.match(css,/\.home-layout \.hero-new\.hero-banner\{[^}]*width:100%[^}]*border:0[^}]*border-radius:0/);
 for(const theme of ['is-dark','is-light'])assert.ok(home.includes('<picture className="hero-banner-media '+theme+'"'));
 assert.ok(home.includes('src="/hero/forsa-home-hero-light.webp"')&&home.includes('srcSet="/hero/forsa-home-hero-light-mobile.webp"'));
 assert.ok(home.includes('src="/hero/forsa-home-hero.webp"'));
 assert.ok(home.includes('srcSet="/hero/forsa-home-hero-mobile.webp"'));
 assert.ok(home.includes('fetchPriority="high"'));
 assert.ok(css.includes('aspect-ratio:2032 / 774'));
 assert.ok(css.includes('aspect-ratio:1122 / 1402'));
 assert.ok(css.includes('.home-layout .home-ordered>[data-section="countries"]{display:none!important}'));
 assert.ok(home.includes('data-section="countries"'));
 assert.ok(home.includes('data-section="matching"')&&home.includes('data-section="career"'));
 for(const key of ['steps','destinations','numbers','community','faq'])assert.ok(!home.includes('data-section="'+key+'"'));
 const keys=workspace.match(/export const sectionKeys=\[([^\]]+)\]/)?.[1]?.split(',').map(x=>x.replaceAll("'","").trim())||[];
 assert.equal(keys.indexOf('courses'),keys.indexOf('latest')+1);
 for(const key of ['steps','destinations','numbers','community','faq'])assert.ok(!keys.includes(key));
});



test('global buttons use semantic theme tokens instead of a fixed purple palette',()=>{const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');assert.match(css,/button,a\.button\{[^}]*background:var\(--primary/);assert.match(css,/button,a\.button\{[^}]*color:var\(--on-primary/);});
test('profile navigation tabs have readable icon and label contrast in both themes',()=>{const css=readFileSync(new URL('../app/experience.css',import.meta.url),'utf8');assert.match(css,/html\[data-theme\] \.profile-builder \.pb-nav-item\{[^}]*background:var\(--surface-2\)!important;[^}]*color:var\(--fg\)!important/s);assert.match(css,/html\[data-theme\] \.profile-builder \.pb-nav-item\.active\{[^}]*background:var\(--primary\)!important;[^}]*color:var\(--on-primary\)!important/s);assert.match(css,/\.pb-nav-item\.active \.pb-nav-icon\{[^}]*color:var\(--on-primary\)!important/s);});
test('profile avatar add control uses a visible theme-aware SVG stroke',()=>{const css=readFileSync(new URL('../app/experience.css',import.meta.url),'utf8');assert.match(css,/html\[data-theme\] \.pb-avatar-edit\{[^}]*color:var\(--on-primary\)!important/s);assert.match(css,/html\[data-theme\] \.pb-avatar-edit svg\{[^}]*stroke:var\(--on-primary\)!important/s);});
test('unknown shared icon names never silently render an unrelated grid icon',()=>{const icons=readFileSync(new URL('../app/admin-icon.jsx',import.meta.url),'utf8');assert.match(icons,/if\(!Object\.prototype\.hasOwnProperty\.call\(shapes,name\)\)return null/);});

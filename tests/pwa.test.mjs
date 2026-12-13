import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {safeDestination,base64UrlBytes} from '../lib/pwa.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('manifest has stable root scope, standalone and maskable icons',()=>{const m=JSON.parse(read('public/manifest.webmanifest'));assert.equal(m.id,'/');assert.equal(m.scope,'/');assert.equal(m.start_url,'/');assert.equal(m.display,'standalone');for(const size of ['192x192','512x512'])for(const purpose of ['any','maskable'])assert.ok(m.icons.some(i=>i.sizes===size&&i.purpose===purpose));});
test('worker only caches explicitly permitted static assets; navigation is network-first',()=>{const s=read('scripts/service-worker.template.js');assert.ok(s.includes("request.mode==='navigate'"));assert.ok(s.includes('fetch(request).catch(async()=>await caches.match(FALLBACK)'));assert.ok(s.includes("request.method!=='GET'"));assert.ok(s.includes("url.origin!==self.location.origin"));assert.ok(s.includes("request.headers.has('authorization')"));assert.ok(s.includes("private|no-store"));assert.ok(s.includes("name.startsWith('forsa-static-')"));});
test('safe notification destinations reject external URLs and backslashes',()=>{for(const path of ['https://example.com','//example.com','/\\example.com','javascript:alert(1)'])assert.equal(safeDestination(path),'/workspace/notifications');assert.equal(safeDestination('/workspace/saved'),'/workspace/saved');assert.deepEqual(Array.from(base64UrlBytes('AQID')),[1,2,3]);});
test('PWA updates are mandatory, byte-measured, verified and held for at least six seconds',()=>{
 const ui=read('app/pwa-ui.jsx'),worker=read('scripts/service-worker.template.js');
 assert.ok(ui.includes('await prompt.prompt()'));
 assert.ok(ui.includes("choice.outcome==='accepted'"));
 assert.ok(!ui.includes('window.confirm'));
 assert.ok(ui.includes('MIN_UPDATE_SCREEN_MS = 6000'));
 assert.ok(ui.includes('DOWNLOAD_UPDATE'));
 assert.ok(ui.includes('UPDATE_PROGRESS'));
 assert.ok(ui.includes('UPDATE_DOWNLOAD_COMPLETE'));
 assert.ok(ui.includes('createPortal'));
 assert.ok(ui.includes('aria-modal="true"'));
 assert.ok(worker.includes('/update-manifest.json'));
 assert.ok(worker.includes('UPDATE_DOWNLOAD_FAILED'));
 assert.ok(worker.includes('UPDATE_ACTIVATION_FAILED'));
 assert.ok(worker.includes('GET_VERSION'));
 assert.ok(worker.includes('verifyUpdateCache'));
 assert.ok(ui.includes('Update now'));
 assert.ok(!ui.includes('Later'));
 assert.ok(ui.includes("appinstalled"));
 assert.ok(ui.includes('forsa-install-dismissed-until'));
 assert.ok(ui.includes('detectInstalled()'));
});
test('release version is synchronized across npm and the generated update manifest pipeline',()=>{
 const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'));
 assert.equal(pkg.version,lock.version);
 assert.equal(pkg.version,lock.packages[''].version);
 assert.ok(pkg.scripts.build.includes('generate-pwa-release-manifest.mjs'));
 const script=read('scripts/generate-pwa-release-manifest.mjs');
 assert.ok(script.includes("const staticRoot='.next/static'"));
 assert.ok(script.includes('totalBytes'));
 assert.ok(script.includes('assetCount'));
 assert.ok(script.includes("public/update-manifest.json"));
});
test('notification bell is always inside the shared header actions cluster',()=>{
 const home=read('app/home-client.jsx');
 const start=home.indexOf('<header className='),end=home.indexOf('</header>',start);
 const header=home.slice(start,end),actions=header.indexOf('<div className="headerActions">');
 assert.ok(actions>=0);
 assert.equal((header.match(/<NotificationBell/g)||[]).length,1);
 assert.ok(header.indexOf('<AppearanceMenu')>actions);
 assert.ok(header.indexOf('language-trigger')>actions);
 assert.ok(header.indexOf('<NotificationBell')>header.indexOf('language-trigger'));
 assert.ok(header.indexOf('<NotificationBell')<header.indexOf('<AccountMenu'));
 assert.ok(!header.slice(0,actions).includes('<NotificationBell'));
});
test('profile displays the installed app version from generated release metadata',()=>{
 const profile=read('app/profile-builder.jsx');
 assert.ok(profile.includes("fetch('/app-version.json'"));
 assert.ok(profile.includes('FORSA v{appVersion}'));
 assert.ok(!profile.includes('FORSA v0.1.1'));
});

test('mobile layout reserves measured dock and safe areas',()=>{const css=read('app/pwa.css');assert.ok(css.includes('var(--forsa-dock-height,0px)'));assert.ok(css.includes('env(safe-area-inset-bottom)'));assert.ok(css.includes('100dvh'));assert.ok(read('app/home-client.jsx').includes('<MobileDock'));});

test('service worker rejects redirected, private or wrong MIME static assets',()=>{const s=read('scripts/service-worker.template.js');assert.ok(s.includes('response.redirected'));assert.ok(s.includes("redirect:'error'"));assert.ok(s.includes("type.includes('image/svg+xml')"));assert.ok(s.includes('Offline fallback not verified'));assert.ok(!s.includes('cache.addAll('));});

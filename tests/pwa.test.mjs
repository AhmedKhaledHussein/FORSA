import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {safeDestination,base64UrlBytes,normalizeAppVersion} from '../lib/pwa.mjs';
import {nextReleaseVersion} from '../lib/release-version.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('manifest has stable root scope, standalone and maskable icons',()=>{
 const m=JSON.parse(read('public/manifest.webmanifest'));
 assert.equal(m.id,'/');assert.equal(m.scope,'/');assert.equal(m.start_url,'/');assert.equal(m.display,'standalone');
 for(const size of ['192x192','512x512'])for(const purpose of ['any','maskable'])assert.ok(m.icons.some(i=>i.sizes===size&&i.purpose===purpose));
});
test('worker only caches explicitly permitted static assets; navigation is network-first',()=>{
 const s=read('scripts/service-worker.template.js');
 assert.ok(s.includes("request.mode==='navigate'"));
 assert.ok(s.includes("request.method!=='GET'"));
 assert.ok(s.includes("url.origin!==self.location.origin"));
 assert.ok(s.includes("request.headers.has('authorization')"));
 assert.ok(s.includes("private|no-store"));
 assert.ok(s.includes("name.startsWith('forsa-static-')"));
});
test('safe notification destinations reject external URLs and backslashes',()=>{
 for(const path of ['https://example.com','//example.com','/\\\\example.com','javascript:alert(1)'])assert.equal(safeDestination(path),'/workspace/notifications');
 assert.equal(safeDestination('/workspace/saved'),'/workspace/saved');
 assert.deepEqual(Array.from(base64UrlBytes('AQID')),[1,2,3]);
});
test('installed app uses the versioned update protocol while normal web refreshes silently',()=>{
 const ui=read('app/pwa-ui.jsx'),home=read('app/home-client.jsx');
 assert.ok(ui.includes('UPDATE_PROTOCOL_VERSION=2'));
 assert.ok(ui.includes('!Number.isFinite(protocol)'));
 assert.ok(ui.includes('requiredCapabilities.every'));
 assert.ok(ui.includes('if(!alive||!worker||!detectInstalled())return'));
 assert.ok(ui.includes('const showUpdate=!!pwa.installed&&!!pwa.waiting'));
 assert.ok(ui.includes("fetch('/app-version.json'"));
 assert.ok(ui.includes('release.build===RELEASE_BUILD'));
 assert.ok(ui.includes('location.reload()'));
 assert.ok(ui.includes('hasFocusedEditor()'));
 assert.ok(home.includes('<PwaNotices pwa={pwa} t={t}/>'));
});
test('update protocol has acknowledgements, request IDs, bounded waits and integrity checks',()=>{
 const ui=read('app/pwa-ui.jsx'),worker=read('scripts/service-worker.template.js');
 assert.ok(ui.includes('ACK_TIMEOUT_MS=12000'));
 assert.ok(ui.includes('IDLE_TIMEOUT_MS=100000'));
 assert.ok(ui.includes('HARD_TIMEOUT_MS=20*60*1000'));
 assert.ok(ui.includes("worker.postMessage({type:'DOWNLOAD_UPDATE',requestId},[channel.port2])"));
 assert.ok(ui.includes('UPDATE_DOWNLOAD_FAILED'));
 assert.ok(ui.includes('UPDATE_ACTIVATION_FAILED'));
 assert.ok(worker.includes('PROTOCOL_VERSION=2'));
 assert.ok(worker.includes('UPDATE_ACK'));
 assert.ok(worker.includes('UPDATE_PROGRESS'));
 assert.ok(worker.includes('UPDATE_DOWNLOAD_COMPLETE'));
 assert.ok(worker.includes('UPDATE_DOWNLOAD_FAILED'));
 assert.ok(worker.includes('CANCEL_UPDATE'));
 assert.ok(worker.includes("crypto.subtle.digest('SHA-256'"));
 assert.ok(worker.includes('verifyUpdateCache'));
 assert.ok(worker.includes('UPDATE_ACTIVATION_READY'));
});
test('release manifest records exact bytes and SHA-256 for every production asset',()=>{
 const script=read('scripts/generate-pwa-release-manifest.mjs');
 assert.ok(script.includes("schemaVersion:2"));
 assert.ok(script.includes("createHash('sha256')"));
 assert.ok(script.includes('assetCount'));
 assert.ok(script.includes('totalBytes'));
 assert.ok(script.includes("public/update-manifest.json"));
});
test('release version is synchronized across npm and the lockfile',()=>{
 const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'));
 assert.equal(pkg.version,lock.version);assert.equal(pkg.version,lock.packages[''].version);
 assert.ok(pkg.scripts.build.includes('generate-pwa-release-manifest.mjs'));
});
test('notification bell is always inside the shared header actions cluster',()=>{
 const home=read('app/home-client.jsx');
 const start=home.indexOf('<header className='),end=home.indexOf('</header>',start);
 const header=home.slice(start,end),actions=header.indexOf('<div className="headerActions">');
 assert.ok(actions>=0);assert.equal((header.match(/<NotificationBell/g)||[]).length,1);
 assert.ok(header.indexOf('<AppearanceMenu')>actions);assert.ok(header.indexOf('language-trigger')>actions);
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
test('mobile layout reserves measured dock and safe areas',()=>{
 const css=read('app/pwa.css');
 assert.ok(css.includes('var(--forsa-dock-height,0px)'));assert.ok(css.includes('env(safe-area-inset-bottom)'));assert.ok(css.includes('100dvh'));
 assert.ok(read('app/home-client.jsx').includes('<MobileDock'));
});
test('service worker rejects redirected, private or wrong MIME static assets',()=>{
 const s=read('scripts/service-worker.template.js');
 assert.ok(s.includes('response.redirected'));assert.ok(s.includes("redirect:'error'"));
 assert.ok(s.includes("type.includes('image/svg+xml')"));assert.ok(s.includes('Offline fallback not verified'));
 assert.ok(!s.includes('cache.addAll('));
});

test('profile mobile dock keeps the shared glass indicator without a purple icon capsule',()=>{
 const css=read('app/experience.css'),pwa=read('app/pwa.css'),ui=read('app/pwa-ui.jsx');
 assert.ok(!css.includes('.app:has(.pb-mobile-overview) .mobile-nav .mobile-active .mobile-nav-icon'));
 assert.ok(ui.includes("import {TabBar} from 'glisse'"));
 assert.ok(ui.includes('<TabBar'));
 assert.ok(ui.includes('className="forsa-glisse-tabbar"'));
 assert.ok(ui.includes('onValueChange={open}'));
 assert.ok(pwa.includes('.forsa-glisse-tabbar'));
});
test('release display version is semantic while the unique build ID stays separate',()=>{
 const generator=read('scripts/generate-pwa-assets.mjs'),worker=read('scripts/service-worker.template.js'),config=read('next.config.mjs'),profile=read('app/profile-builder.jsx'),ui=read('app/pwa-ui.jsx');
 assert.ok(generator.includes('nextReleaseVersion({base:releasePackage.version'));
 assert.ok(!generator.includes("releasePackage.version+'+'"));
 assert.ok(generator.includes("replaceAll('__APP_VERSION__',releaseVersion)"));
 assert.ok(generator.includes('version:releaseVersion,build:version'));
 assert.ok(generator.includes('JSON.stringify(releaseVersion)'));
 assert.ok(generator.includes('JSON.stringify(version)'));
 assert.ok(worker.includes("const APP_VERSION='__APP_VERSION__'"));
 assert.ok(config.includes("source:'/app-version.json'"));
 assert.ok(config.includes("source:'/update-manifest.json'"));
 assert.ok((config.match(/no-store, max-age=0, must-revalidate/g)||[]).length>=2);
 assert.ok(profile.includes("event.data?.type==='VERSION_INFO'"));
 assert.ok(profile.includes('normalizeAppVersion(installedVersion||payload.version||'));
 assert.ok(ui.includes('normalizeAppVersion(currentInfo?.version||savedCurrent||RELEASE_VERSION)'));
 assert.ok(ui.includes("normalizeAppVersion(newInfo.version||'—')"));
});
test('every production release gets a new visible version without anyone editing it',()=>{
 assert.equal(nextReleaseVersion({base:'0.2.0',live:'0.1.4'}),'0.2.0');
 assert.equal(nextReleaseVersion({base:'0.2.0',live:'0.2.0'}),'0.2.1');
 assert.equal(nextReleaseVersion({base:'0.2.0',live:'0.2.9'}),'0.2.10');
 assert.equal(nextReleaseVersion({base:'0.2.0',live:'0.2.9',sameBuild:true}),'0.2.9');
 assert.equal(nextReleaseVersion({base:'0.3.0',live:'0.2.9'}),'0.3.0');
 assert.equal(nextReleaseVersion({base:'0.2.0',live:undefined}),'0.2.0');
});
test('installed apps look for releases while open and the update screen is styled',()=>{
 const ui=read('app/pwa-ui.jsx'),css=read('app/pwa.css');
 assert.ok(ui.includes('window.setInterval(checkInstalled,INSTALLED_CHECK_MS)'));
 for(const part of ['.forsa-update-screen{position:fixed','.forsa-update-card{','.forsa-update-track{','.forsa-update-phases{','.forsa-updated{'])assert.ok(css.includes(part),part);
 const notes=JSON.parse(read('release-notes.json'));assert.ok(notes.ar.length&&notes.ar.length===notes.en.length);
});
test('legacy build metadata is never shown as part of the public app version',()=>{
 assert.equal(normalizeAppVersion('0.1.3+d7e9a41c'),'0.1.3');
 assert.equal(normalizeAppVersion('v0.1.3+d7e9a41c'),'0.1.3');
 assert.equal(normalizeAppVersion('1.2.3-beta.2+abcdef12'),'1.2.3-beta.2');
 assert.equal(normalizeAppVersion('0.1.4'),'0.1.4');
 assert.equal(normalizeAppVersion('generated-at-build'),'—');
});

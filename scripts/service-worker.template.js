const CACHE='forsa-static-__BUILD_VERSION__';
const BUILD='__BUILD_VERSION__';
const APP_VERSION='__APP_VERSION__';
const FALLBACK='/offline.html';
const UPDATE_MANIFEST='/update-manifest.json';
const UPDATE_SOURCE='FORSA_UPDATE';
const DEV_HOST=['localhost','127.0.0.1','[::1]'].includes(self.location.hostname)||self.location.hostname.endsWith('.localhost');
const PRELOAD=[FALLBACK,'/brand/symbol.svg','/brand/symbol-light.svg','/pwa/icon-dark-192.png','/pwa/notification-badge.png','/pwa/notification-icon.png'];
let activeUpdatePromise=null;
function validStaticResponse(path,response){
 if(!response.ok||response.redirected||response.type!=='basic'||/private|no-store/i.test(response.headers.get('Cache-Control')||''))return false;
 const type=(response.headers.get('Content-Type')||'').toLowerCase();
 if(path===FALLBACK)return type.includes('text/html');
 if(path.endsWith('.svg'))return type.includes('image/svg+xml');
 if(/\.(?:png|webp|avif|jpg|jpeg|gif|ico)$/i.test(path))return type.startsWith('image/');
 if(/\.(?:js|mjs)$/i.test(path))return /javascript|ecmascript/.test(type);
 if(path.endsWith('.css'))return type.includes('text/css');
 if(/\.(?:woff2?|ttf|otf)$/i.test(path))return /font|woff|octet-stream/.test(type);
 return false;
}
function notify(client,type,payload={}){try{client?.postMessage({source:UPDATE_SOURCE,type,...payload})}catch{}}
function safeUpdateAsset(value){
 try{const url=new URL(value,self.location.origin);if(url.origin!==self.location.origin||!url.pathname.startsWith('/_next/static/')||url.search||url.hash)throw new Error('Unsafe update asset URL');return url}
 catch{throw new Error('Invalid update asset URL')}
}
async function getUpdateManifest(){
 const response=await fetch(UPDATE_MANIFEST,{cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(!response.ok||response.redirected)throw new Error('Update manifest is unavailable');
 const manifest=await response.json();
 if(manifest.version!==APP_VERSION||manifest.build!==BUILD)throw new Error('Update manifest does not match this release');
 if(!Array.isArray(manifest.assets)||!manifest.assets.length)throw new Error('Update manifest contains no assets');
 return manifest;
}
async function verifyUpdateCache(manifest){
 const cache=await caches.open(CACHE);
 for(const asset of manifest.assets){const url=safeUpdateAsset(asset.url);const cached=await cache.match(new Request(url.href,{credentials:'same-origin'}));if(!cached||!cached.ok)throw new Error('A required update file is missing')}
}
async function cacheUpdateAsset(cache,asset,client,progress){
 const url=safeUpdateAsset(asset.url),request=new Request(url.href,{cache:'reload',credentials:'same-origin',redirect:'error'});
 if(await cache.match(request)){progress(Number(asset.size)||0);return}
 const response=await fetch(request);
 if(!validStaticResponse(url.pathname,response))throw new Error('A downloaded update file failed validation');
 let received=0;const copy=response.clone(),reader=copy.body?.getReader();
 if(reader){while(true){const chunk=await reader.read();if(chunk.done)break;received+=chunk.value?.byteLength||0;progress(chunk.value?.byteLength||0)}}
 else{received=(await copy.arrayBuffer()).byteLength;progress(received)}
 if(Number(asset.size)>0&&received!==Number(asset.size))throw new Error('A downloaded update file has an unexpected size');
 await cache.put(request,response);
}
async function downloadUpdate(client){
 if(activeUpdatePromise)return activeUpdatePromise;
 activeUpdatePromise=(async()=>{
  const manifest=await getUpdateManifest(),totalBytes=Number(manifest.totalBytes)||manifest.assets.reduce((sum,asset)=>sum+Number(asset.size||0),0);
  if(!Number.isSafeInteger(totalBytes)||totalBytes<=0)throw new Error('Update size is unavailable');
  notify(client,'UPDATE_DOWNLOAD_STARTED',{version:APP_VERSION,build:BUILD,totalBytes,downloadedBytes:0});
  const cache=await caches.open(CACHE);let downloadedBytes=0;
  const progress=amount=>{downloadedBytes+=amount;notify(client,'UPDATE_PROGRESS',{totalBytes,downloadedBytes,version:APP_VERSION})};
  for(const asset of manifest.assets)await cacheUpdateAsset(cache,asset,client,progress);
  await verifyUpdateCache(manifest);
  notify(client,'UPDATE_DOWNLOAD_COMPLETE',{totalBytes,downloadedBytes:totalBytes,version:APP_VERSION,build:BUILD});
 }).catch(error=>{notify(client,'UPDATE_DOWNLOAD_FAILED',{message:error?.message||'Update download failed'});throw error}).finally(()=>{activeUpdatePromise=null});
 return activeUpdatePromise;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 if(DEV_HOST){await self.skipWaiting();return}
 const cache=await caches.open(CACHE);
 for(const path of PRELOAD){
  const request=new Request(path,{cache:'reload',credentials:'same-origin',redirect:'error'}),response=await fetch(request);
  if(!validStaticResponse(path,response))throw new Error('Unexpected static asset response: '+path);
  if(path===FALLBACK&&!(await response.clone().text()).includes("You're offline"))throw new Error('Offline fallback not verified');
  await cache.put(request,response);
 }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('forsa-static-')&&(DEV_HOST||name!==CACHE))await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 const data=event.data||{},client=event.source;
 if(data.type==='GET_VERSION'){const info={source:UPDATE_SOURCE,type:'VERSION_INFO',version:APP_VERSION,build:BUILD};if(event.ports?.[0])event.ports[0].postMessage(info);else notify(client,'VERSION_INFO',{version:APP_VERSION,build:BUILD});return}
 if(data.type==='DOWNLOAD_UPDATE')event.waitUntil(downloadUpdate(client).catch(()=>{}));
 if(data.type==='ACTIVATE_UPDATE')event.waitUntil((async()=>{const manifest=await getUpdateManifest();await verifyUpdateCache(manifest);await self.skipWaiting()})().catch(error=>notify(client,'UPDATE_ACTIVATION_FAILED',{message:error?.message||'Update activation failed'})));
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(DEV_HOST||request.method!=='GET'||url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){event.respondWith(fetch(request).catch(async()=>await caches.match(FALLBACK)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})));return}
 if(!(/^\/(?:brand|pwa)\/[a-z0-9._-]+$/i.test(url.pathname)||url.pathname.startsWith('/_next/static/'))||url.search||request.headers.has('authorization')||request.headers.has('RSC'))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(request);if(cached)return cached;const response=await fetch(request);if(validStaticResponse(url.pathname,response))await cache.put(request,response.clone());return response})());
});
function destination(value){try{if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return new URL('/workspace/notifications',self.location.origin).href;const u=new URL(value,self.location.origin);return u.origin===self.location.origin?u.href:new URL('/workspace/notifications',self.location.origin).href}catch{return new URL('/workspace/notifications',self.location.origin).href}}
self.addEventListener('push',event=>{let data={};try{data=event.data?.json()||{}}catch{};const ar=data.language==='ar';const title=typeof data.title==='string'&&data.title.trim()?data.title.trim().slice(0,100):(ar?'تنبيه جديد':'New notification');const body=typeof data.body==='string'?data.body.trim().slice(0,500):'';event.waitUntil(self.registration.showNotification(title,{body,icon:'/pwa/notification-icon.png',badge:'/pwa/notification-badge.png',tag:typeof data.id==='string'?data.id.slice(0,80):'forsa-update',data:{url:destination(data.url),id:data.id||null},dir:ar?'rtl':'ltr',lang:ar?'ar':'en'}))});
self.addEventListener('notificationclick',event=>{event.notification.close();const target=destination(event.notification.data?.url||'/workspace/notifications');event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows)if(client.url===target&&'focus' in client)return client.focus();for(const client of windows)if(new URL(client.url).origin===self.location.origin&&'navigate' in client){const next=await client.navigate(target);if(next)return next.focus()}return self.clients.openWindow(target)})())});

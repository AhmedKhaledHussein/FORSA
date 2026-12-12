const CACHE='forsa-static-__BUILD_VERSION__';
const FALLBACK='/offline.html';
// Local development: Next.js reuses static chunk URLs while their contents change, so never cache there.
const DEV_HOST=__DEV_MODE__&&(['localhost','127.0.0.1','[::1]'].includes(self.location.hostname)||self.location.hostname.endsWith('.localhost'));
const PRELOAD=[FALLBACK,'/brand/symbol.svg','/brand/symbol-light.svg','/pwa/icon-dark-192.png','/pwa/notification-badge.png','/pwa/notification-icon.png'];
function validStaticResponse(path,response){
 if(!response.ok||response.redirected||response.type!=='basic'||/private|no-store/i.test(response.headers.get('Cache-Control')||''))return false;
 const type=(response.headers.get('Content-Type')||'').toLowerCase();
 if(path===FALLBACK)return type.includes('text/html');
 if(path.endsWith('.svg'))return type.includes('image/svg+xml');
 if(/\.(?:png|webp|avif|jpg|jpeg|gif|ico)$/i.test(path))return type.startsWith('image/');
 if(/\.(?:js|mjs)$/i.test(path))return /javascript|ecmascript/.test(type);
 if(path.endsWith('.css'))return type.includes('text/css');
 if(/\.(?:woff2?|ttf)$/i.test(path))return /font|woff|octet-stream/.test(type);
 return false;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 if(DEV_HOST){await self.skipWaiting();return}
 const cache=await caches.open(CACHE);
 for(const path of PRELOAD){
  const request=new Request(path,{cache:'reload',credentials:'same-origin',redirect:'error'});
  const response=await fetch(request);
  if(!validStaticResponse(path,response))throw new Error('Unexpected static asset response: '+path);
  if(path===FALLBACK&&!(await response.clone().text()).includes("You're offline"))throw new Error('Offline fallback not verified');
  await cache.put(request,response);
 }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('forsa-static-')&&(DEV_HOST||name!==CACHE))await caches.delete(name);await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(DEV_HOST||request.method!=='GET'||url.origin!==self.location.origin)return;
 // Never cache API, personalized pages, auth, RSC responses, CVs or sessions.
 if(request.mode==='navigate'){event.respondWith(fetch(request).catch(async()=>await caches.match(FALLBACK)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})));return}
 if(!(/^\/(?:brand|pwa)\/[a-z0-9._-]+$/i.test(url.pathname)||url.pathname.startsWith('/_next/static/'))||url.search||request.headers.has('authorization')||request.headers.has('RSC'))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(request);if(cached)return cached;const response=await fetch(request);if(validStaticResponse(url.pathname,response))await cache.put(request,response.clone());return response})());
});
function destination(value){try{if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return new URL('/workspace/notifications',self.location.origin).href;const u=new URL(value,self.location.origin);return u.origin===self.location.origin?u.href:new URL('/workspace/notifications',self.location.origin).href}catch{return new URL('/workspace/notifications',self.location.origin).href}}
self.addEventListener('push',event=>{let data={};try{data=event.data?.json()||{}}catch{};const ar=data.language==='ar';const title=typeof data.title==='string'&&data.title.trim()?data.title.trim().slice(0,100):(ar?'تنبيه جديد':'New notification');const body=typeof data.body==='string'?data.body.trim().slice(0,500):'';event.waitUntil(self.registration.showNotification(title,{body,icon:'/pwa/notification-icon.png',badge:'/pwa/notification-badge.png',tag:typeof data.id==='string'?data.id.slice(0,80):'forsa-update',data:{url:destination(data.url),id:data.id||null},dir:ar?'rtl':'ltr',lang:ar?'ar':'en'}))});
self.addEventListener('notificationclick',event=>{event.notification.close();const target=destination(event.notification.data?.url||'/workspace/notifications');event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows)if(client.url===target&&'focus' in client)return client.focus();for(const client of windows)if(new URL(client.url).origin===self.location.origin&&'navigate' in client){const next=await client.navigate(target);if(next)return next.focus()}return self.clients.openWindow(target)})())});

const CACHE='forsa-static-__BUILD_VERSION__';
const FALLBACK='/offline.html';
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([FALLBACK,'/brand/symbol.svg','/brand/symbol-light.svg','/pwa/icon-dark-192.png','/pwa/notification-badge.png','/pwa/notification-icon.png']))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('forsa-static-')&&name!==CACHE)await caches.delete(name);await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 // Never cache API, personalized pages, auth, RSC responses, CVs or sessions.
 if(request.mode==='navigate'){event.respondWith(fetch(request).catch(async()=>await caches.match(FALLBACK)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})));return}
 if(!(/^\/(?:brand|pwa)\/[a-z0-9._-]+$/i.test(url.pathname)||url.pathname.startsWith('/_next/static/'))||url.search||request.headers.has('authorization')||request.headers.has('RSC'))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(request);if(cached)return cached;const response=await fetch(request);if(response.ok&&response.type==='basic'&&!/private|no-store/i.test(response.headers.get('Cache-Control')||''))await cache.put(request,response.clone());return response})());
});
function destination(value){try{if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return new URL('/workspace/notifications',self.location.origin).href;const u=new URL(value,self.location.origin);return u.origin===self.location.origin?u.href:new URL('/workspace/notifications',self.location.origin).href}catch{return new URL('/workspace/notifications',self.location.origin).href}}
self.addEventListener('push',event=>{let data={};try{data=event.data?.json()||{}}catch{};const ar=data.language==='ar';event.waitUntil(self.registration.showNotification('FORSA | فرصة',{body:ar?'لديك تنبيه جديد. افتح فرصة للاطلاع عليه.':'You have a new update. Open FORSA to view it.',icon:'/pwa/notification-icon.png',badge:'/pwa/notification-badge.png',tag:typeof data.id==='string'?data.id.slice(0,80):'forsa-update',data:{url:destination(data.url),id:data.id||null},dir:ar?'rtl':'ltr',lang:ar?'ar':'en'}))});
self.addEventListener('notificationclick',event=>{event.notification.close();const target=destination(event.notification.data?.url||'/workspace/notifications');event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows)if(client.url===target&&'focus' in client)return client.focus();for(const client of windows)if(new URL(client.url).origin===self.location.origin&&'navigate' in client){const next=await client.navigate(target);if(next)return next.focus()}return self.clients.openWindow(target)})())});

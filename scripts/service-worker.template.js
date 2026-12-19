const CACHE='forsa-static-__BUILD_VERSION__';
const BUILD='__BUILD_VERSION__';
const APP_VERSION='__APP_VERSION__';
const PROTOCOL_VERSION=2;
const PROTOCOL_CAPABILITIES=['sha256-manifest','message-channel-progress','bounded-download','verified-activation'];
const FALLBACK='/offline.html';
const UPDATE_MANIFEST='/update-manifest.json';
const UPDATE_SOURCE='FORSA_UPDATE';
// Local development: Next.js reuses static chunk URLs while their contents change, so never cache there.
const DEV_HOST=__DEV_MODE__&&(['localhost','127.0.0.1','[::1]'].includes(self.location.hostname)||self.location.hostname.endsWith('.localhost'));
const PRELOAD=[FALLBACK,'/brand/symbol.svg','/brand/symbol-light.svg','/pwa/icon-dark-192.png','/pwa/notification-badge.png','/pwa/notification-icon.png'];
let activeUpdatePromise=null;
let activeUpdateRequestId=null;
let activeUpdateAbortController=null;
let activeUpdateCancelled=false;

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
function send(port,client,type,requestId,payload={}){
 const message={source:UPDATE_SOURCE,type,requestId,...payload};
 try{if(port)port.postMessage(message);else client?.postMessage(message)}catch{}
}
function safeUpdateAsset(value){
 try{
  const url=new URL(value,self.location.origin);
  if(url.origin!==self.location.origin||!url.pathname.startsWith('/_next/static/')||url.search||url.hash||url.username||url.password)throw new Error('Unsafe update asset URL');
  return url;
 }catch{throw new Error('Invalid update asset URL')}
}
function bytesToHex(buffer){return Array.from(new Uint8Array(buffer),byte=>byte.toString(16).padStart(2,'0')).join('')}
async function digestHex(buffer){return bytesToHex(await crypto.subtle.digest('SHA-256',buffer))}
async function fetchManifest(){
 const controller=new AbortController();activeUpdateAbortController=controller;
 const timer=setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch(UPDATE_MANIFEST,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:controller.signal});
  if(!response.ok||response.redirected)throw new Error('Update manifest is unavailable');
  const manifest=await response.json();
  if(manifest.schemaVersion!==2||manifest.version!==APP_VERSION||manifest.build!==BUILD)throw new Error('Update manifest does not match this release');
  if(!Array.isArray(manifest.assets)||!manifest.assets.length||manifest.assetCount!==manifest.assets.length)throw new Error('Update manifest contains no valid assets');
  let total=0;const seen=new Set();
  for(const asset of manifest.assets){
   safeUpdateAsset(asset.url);
   if(!Number.isSafeInteger(asset.size)||asset.size<=0||!/^[a-f0-9]{64}$/i.test(asset.sha256||''))throw new Error('Update manifest contains an invalid asset record');
   if(seen.has(asset.url))throw new Error('Update manifest contains duplicate assets');
   seen.add(asset.url);total+=asset.size;
  }
  if(!Number.isSafeInteger(total)||total!==manifest.totalBytes)throw new Error('Update manifest total size is inconsistent');
  return manifest;
 }finally{clearTimeout(timer);if(activeUpdateAbortController===controller)activeUpdateAbortController=null}
}
async function verifyResponse(response,asset){
 if(!response||!response.ok)return false;
 try{
  const buffer=await response.arrayBuffer();
  if(buffer.byteLength!==asset.size)return false;
  return await digestHex(buffer)===asset.sha256;
 }catch{return false}
}
async function verifyUpdateCache(manifest){
 const cache=await caches.open(CACHE);
 for(const asset of manifest.assets){
  const url=safeUpdateAsset(asset.url);
  const cached=await cache.match(new Request(url.href,{credentials:'same-origin'}));
  if(!await verifyResponse(cached,asset))throw new Error('A required update file is missing or failed integrity verification');
 }
}
async function cacheUpdateAsset(cache,asset,client,port,requestId,progress){
 const url=safeUpdateAsset(asset.url);
 const request=new Request(url.href,{cache:'reload',credentials:'same-origin',redirect:'error'});
 const cached=await cache.match(request);
 if(cached&&await verifyResponse(cached.clone(),asset)){progress(asset.size);return}
 if(cached)await cache.delete(request);
 if(activeUpdateCancelled)throw new Error('Update download was cancelled');
 const controller=new AbortController();activeUpdateAbortController=controller;
 let timeout=setTimeout(()=>controller.abort(),90000);
 const refreshTimeout=()=>{clearTimeout(timeout);timeout=setTimeout(()=>controller.abort(),90000)};
 try{
  const response=await fetch(request,{signal:controller.signal});
  if(!validStaticResponse(url.pathname,response))throw new Error('A downloaded update file failed MIME or HTTP validation');
  const copy=response.clone(),reader=copy.body?.getReader(),chunks=[];let received=0;
  if(reader){
   while(true){
    const part=await reader.read();if(part.done)break;
    if(activeUpdateCancelled)throw new Error('Update download was cancelled');
    const chunk=part.value||new Uint8Array(0);chunks.push(chunk);received+=chunk.byteLength;progress(chunk.byteLength);refreshTimeout();
   }
  }else{
   const buffer=new Uint8Array(await copy.arrayBuffer());chunks.push(buffer);received=buffer.byteLength;progress(received);
  }
  const body=new Uint8Array(received);let offset=0;
  for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength}
  if(received!==asset.size)throw new Error('A downloaded update file has an unexpected size');
  if(await digestHex(body.buffer)!==asset.sha256)throw new Error('A downloaded update file failed SHA-256 verification');
  if(activeUpdateCancelled)throw new Error('Update download was cancelled');
  await cache.put(request,response);
 }finally{
  clearTimeout(timeout);
  if(activeUpdateAbortController===controller)activeUpdateAbortController=null;
 }
}
async function downloadUpdate(client,port,requestId){
 if(activeUpdatePromise){send(port,client,'UPDATE_BUSY',requestId);return}
 activeUpdateRequestId=requestId;activeUpdateCancelled=false;
 const task=(async()=>{
  const manifest=await fetchManifest(),totalBytes=manifest.totalBytes;
  send(port,client,'UPDATE_DOWNLOAD_STARTED',requestId,{version:APP_VERSION,build:BUILD,totalBytes,downloadedBytes:0,assetCount:manifest.assets.length});
  const cache=await caches.open(CACHE);let downloadedBytes=0;
  const progress=(amount,index,asset)=>{downloadedBytes+=amount;send(port,client,'UPDATE_PROGRESS',requestId,{totalBytes,downloadedBytes,assetIndex:index+1,assetCount:manifest.assets.length,currentAsset:asset.url})};
  for(let index=0;index<manifest.assets.length;index++){
   if(activeUpdateCancelled)throw new Error('Update download was cancelled');
   await cacheUpdateAsset(cache,manifest.assets[index],client,port,requestId,amount=>progress(amount,index,manifest.assets[index]));
  }
  await verifyUpdateCache(manifest);
  if(activeUpdateCancelled)throw new Error('Update download was cancelled');
  send(port,client,'UPDATE_DOWNLOAD_COMPLETE',requestId,{totalBytes,downloadedBytes:totalBytes,version:APP_VERSION,build:BUILD,assetCount:manifest.assets.length});
 })();
 activeUpdatePromise=task;
 try{await task}
 catch(error){send(port,client,'UPDATE_DOWNLOAD_FAILED',requestId,{message:error?.message||'Update download failed'})}
 finally{
  activeUpdatePromise=null;activeUpdateRequestId=null;activeUpdateAbortController=null;activeUpdateCancelled=false;
  try{port?.close()}catch{}
 }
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
 const names=(await caches.keys()).filter(name=>name.startsWith('forsa-static-'));
 const keep=new Set(names.slice(-3));
 for(const name of names)if(DEV_HOST||!keep.has(name))await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 const data=event.data||{},client=event.source,port=event.ports?.[0]||null;
 if(data.type==='GET_VERSION'){
  const info={source:UPDATE_SOURCE,type:'VERSION_INFO',version:APP_VERSION,build:BUILD,protocolVersion:PROTOCOL_VERSION,capabilities:PROTOCOL_CAPABILITIES};
  try{if(port)port.postMessage(info);else client?.postMessage(info)}catch{}
  return;
 }
 if(data.type==='DOWNLOAD_UPDATE'){
  const requestId=typeof data.requestId==='string'?data.requestId:'';
  send(port,client,'UPDATE_ACK',requestId,{protocolVersion:PROTOCOL_VERSION});
  event.waitUntil(downloadUpdate(client,port,requestId));
  return;
 }
 if(data.type==='CANCEL_UPDATE'){
  const requestId=typeof data.requestId==='string'?data.requestId:'';
  if(requestId===activeUpdateRequestId){activeUpdateCancelled=true;activeUpdateAbortController?.abort()}
  send(port,client,'UPDATE_CANCEL_ACCEPTED',requestId);
  return;
 }
 if(data.type==='ACTIVATE_UPDATE'){
  const requestId=typeof data.requestId==='string'?data.requestId:'';
  event.waitUntil((async()=>{
   send(port,client,'UPDATE_ACTIVATION_STARTED',requestId);
   const manifest=await fetchManifest();await verifyUpdateCache(manifest);
   send(port,client,'UPDATE_ACTIVATION_READY',requestId);
   await self.skipWaiting();
   send(port,client,'UPDATE_ACTIVATION_ACCEPTED',requestId);
  })().catch(error=>send(port,client,'UPDATE_ACTIVATION_FAILED',requestId,{message:error?.message||'Update activation failed'})));
 }
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(DEV_HOST||request.method!=='GET'||url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){event.respondWith(fetch(request).catch(async()=>await caches.match(FALLBACK)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})));return}
 if(!(/^\/(?:brand|pwa)\/[a-z0-9._-]+$/i.test(url.pathname)||url.pathname.startsWith('/_next/static/'))||url.search||request.headers.has('authorization')||request.headers.has('RSC'))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),cached=await cache.match(request);
  if(cached)return cached;
  const names=(await caches.keys()).filter(name=>name.startsWith('forsa-static-')&&name!==CACHE).reverse();
  for(const name of names){const previous=await caches.open(name),match=await previous.match(request);if(match)return match}
  const response=await fetch(request);
  if(validStaticResponse(url.pathname,response))await cache.put(request,response.clone());
  return response;
 })());
});
function destination(value){try{if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return new URL('/workspace/notifications',self.location.origin).href;const u=new URL(value,self.location.origin);return u.origin===self.location.origin?u.href:new URL('/workspace/notifications',self.location.origin).href}catch{return new URL('/workspace/notifications',self.location.origin).href}}
self.addEventListener('push',event=>{let data={};try{data=event.data?.json()||{}}catch{};const ar=data.language==='ar';const title=typeof data.title==='string'&&data.title.trim()?data.title.trim().slice(0,100):(ar?'تنبيه جديد':'New notification');const body=typeof data.body==='string'?data.body.trim().slice(0,500):'';event.waitUntil(self.registration.showNotification(title,{body,icon:'/pwa/notification-icon.png',badge:'/pwa/notification-badge.png',tag:typeof data.id==='string'?data.id.slice(0,80):'forsa-update',data:{url:destination(data.url),id:data.id||null},dir:ar?'rtl':'ltr',lang:ar?'ar':'en'}))});
self.addEventListener('notificationclick',event=>{event.notification.close();const target=destination(event.notification.data?.url||'/workspace/notifications');event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows)if(client.url===target&&'focus' in client)return client.focus();for(const client of windows)if(new URL(client.url).origin===self.location.origin&&'navigate' in client){const next=await client.navigate(target);if(next)return next.focus()}return self.clients.openWindow(target)})())});

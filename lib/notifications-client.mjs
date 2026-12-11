import {base64UrlBytes,detectInstalled,safeDestination} from './pwa.mjs';
export async function notificationRequest(db,action,values={}){
 if(!db)throw Error('Database configuration required');
 const result=await db.functions.invoke('forsa-notifications',{body:{...values,action}});
 if(result.error){let detail;try{detail=await result.error.context?.json()}catch{}throw Error(typeof detail?.error==='string'?detail.error:'Notification service unavailable')}
 if(result.data?.error)throw Error(result.data.error);return result.data;
}
export function deviceId(){try{let value=localStorage.getItem('forsa-device-id');if(!/^[0-9a-f-]{36}$/i.test(value||'')){value=crypto.randomUUID();localStorage.setItem('forsa-device-id',value)}return value}catch{throw Error('Device storage unavailable')}}
export function platform(){const ua=navigator.userAgent||'';if(/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'ios';if(/Android/i.test(ua))return 'android';if(/Windows|Macintosh|Linux|CrOS/i.test(ua))return 'desktop';return 'other'}
export function supportsPush(){return typeof window!=='undefined'&&window.isSecureContext&&'Notification' in window&&'PushManager' in window&&'serviceWorker' in navigator}
export function shouldShowNotificationOnboarding({installed,supported,permission,configured,deviceRegistered,pushEnabled,dismissed}){return !!(installed&&supported&&configured&&permission!=='denied'&&!dismissed&&!(permission==='granted'&&deviceRegistered&&pushEnabled))}
async function currentSubscription(){if(!supportsPush())return null;const reg=await navigator.serviceWorker.getRegistration('/');return reg?.pushManager.getSubscription()||null}
function owner(){try{return localStorage.getItem('forsa-push-owner')}catch{return null}}
function forgetOwner(){try{localStorage.removeItem('forsa-push-owner')}catch{}}
export async function enableDevice(db,user,publicKey){
 if(!supportsPush())throw Error('Web Push is not supported in this browser');
 if(platform()==='ios'&&!detectInstalled())throw Error('Install FORSA on your Home Screen before enabling notifications');
 if(!publicKey)throw Error('Web Push credentials are not configured');
 // Permission is requested only as a result of the explicit Enable button.
 const permission=await Notification.requestPermission();
 if(permission!=='granted')throw Error(permission==='denied'?'Notifications are blocked in browser settings':'Notification permission was not granted');
 const id=deviceId(),reg=await navigator.serviceWorker.ready;
 if(!reg?.active)throw Error('App service worker is not ready. Refresh and try again.');
 let sub=await reg.pushManager.getSubscription();
 if(sub&&owner()!==user.id){await sub.unsubscribe();sub=null}
 if(sub){const key=sub.options?.applicationServerKey;const expected=base64UrlBytes(publicKey);if(!key||key.byteLength!==expected.byteLength||!new Uint8Array(key).every((v,i)=>v===expected[i])){await sub.unsubscribe();sub=null}}
 let newlyCreated=false;
 if(!sub){sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64UrlBytes(publicKey)});newlyCreated=true}
 try{const state=await notificationRequest(db,'subscribe',{device_id:id,platform:platform(),standalone:detectInstalled(),subscription:sub.toJSON()});localStorage.setItem('forsa-push-owner',user.id);return state}catch(e){if(newlyCreated)await sub.unsubscribe().catch(()=>{});throw e}
}
export async function revokeDevice(db,user,id){
 const current=deviceId();
 // Server-side revoke first; browser unsubscribe is independent and never transfers ownership.
 const state=await notificationRequest(db,'revoke',id?{id}:{device_id:current});
 const local=id?state.devices.find(d=>d.id===id)?.device_id===current:true;
 if(local){const sub=await currentSubscription();if(sub)await sub.unsubscribe();forgetOwner()}
 return state;
}
export async function releaseOnLogout(db,user){
 // Do not prevent logout on network failure. Locally unsubscribe as a second line of defense.
 if(!user)return;try{const id=localStorage.getItem('forsa-device-id');if(id)await Promise.race([notificationRequest(db,'revoke',{device_id:id}),new Promise(resolve=>setTimeout(resolve,2500))])}catch{}
 try{const sub=await currentSubscription();if(sub)await sub.unsubscribe()}catch{}forgetOwner();
}
export async function checkPushOwnership(uid){
 try{const sub=await currentSubscription();if(sub&&owner()!==uid){await sub.unsubscribe();forgetOwner()}}catch{}
}
export {safeDestination};

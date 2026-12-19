'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from './navigation-ui';
import {TabBar} from 'glisse';
import {detectInstalled,normalizeAppVersion} from '../lib/pwa.mjs';
import {RELEASE_BUILD,RELEASE_VERSION} from '../lib/release.mjs';

const MIN_UPDATE_SCREEN_MS=6000;
const UPDATE_PROTOCOL_VERSION=2;
const UPDATE_SOURCE='FORSA_UPDATE';
const ACK_TIMEOUT_MS=12000;
const IDLE_TIMEOUT_MS=100000;
const HARD_TIMEOUT_MS=20*60*1000;
const ACTIVATION_TIMEOUT_MS=20000;

function requestWorkerVersion(worker,timeout=3000){
 return new Promise(resolve=>{
  if(!worker||typeof MessageChannel==='undefined'){resolve(null);return}
  const channel=new MessageChannel();
  let settled=false;
  const finish=value=>{if(settled)return;settled=true;window.clearTimeout(timer);channel.port1.close();resolve(value)};
  const timer=window.setTimeout(()=>finish(null),timeout);
  channel.port1.onmessage=event=>finish(event.data?.type==='VERSION_INFO'?event.data:null);
  try{worker.postMessage({type:'GET_VERSION'},[channel.port2])}
  catch{finish(null)}
 });
}
function formatUpdateBytes(value){
 const bytes=Math.max(0,Number(value)||0);
 if(bytes>=1048576)return (bytes/1048576).toFixed(2)+' MB';
 if(bytes>=1024)return (bytes/1024).toFixed(1)+' KB';
 return Math.round(bytes)+' B';
}
function hasFocusedEditor(){
 const active=document.activeElement;
 if(!active||active===document.body)return false;
 if(active.isContentEditable)return true;
 if(active.tagName==='TEXTAREA'||active.tagName==='SELECT')return true;
 if(active.tagName==='INPUT')return !['hidden','button','submit','reset','checkbox','radio','image'].includes((active.type||'text').toLowerCase());
 return false;
}
function validReleaseManifest(manifest,workerInfo){
 if(!manifest||manifest.schemaVersion!==2||manifest.version!==workerInfo.version||manifest.build!==workerInfo.build)return false;
 if(!Array.isArray(manifest.assets)||!manifest.assets.length||manifest.assetCount!==manifest.assets.length)return false;
 let total=0;
 const seen=new Set();
 for(const asset of manifest.assets){
  if(!asset||typeof asset.url!=='string'||!asset.url.startsWith('/_next/static/')||!Number.isSafeInteger(asset.size)||asset.size<=0||! /^[a-f0-9]{64}$/i.test(asset.sha256||''))return false;
  if(seen.has(asset.url))return false;
  seen.add(asset.url);total+=asset.size;
 }
 return Number.isSafeInteger(total)&&total===manifest.totalBytes;
}

export function usePwa(){
 const [prompt,P]=useState(null),[installed,I]=useState(false),[ios,J]=useState(false),[mobile,M]=useState(false),[offline,O]=useState(false),[waiting,W]=useState(null),[dismissed,D]=useState(true),[help,H]=useState(false),[message,S]=useState(''),[keyboard,K]=useState(false),[updating,U]=useState(false);
 const [updateInfo,setUpdateInfo]=useState({currentVersion:RELEASE_VERSION,newVersion:'—',totalBytes:0,downloadedBytes:0,phase:'ready',assetIndex:0,assetCount:0});
 const [updateError,setUpdateError]=useState(false),[updateReady,setUpdateReady]=useState(false);
 const reload=useRef(false),registration=useRef(null),updateStartedAt=useRef(0),updateWorker=useRef(null),updateVersion=useRef(''),updateBuild=useRef(''),updatePort=useRef(null),updateTimers=useRef({ack:null,idle:null,hard:null,activation:null}),standaloneRef=useRef(false),webCheckBusy=useRef(false);
 function clearUpdateTimers(){
  for(const key of Object.keys(updateTimers.current)){if(updateTimers.current[key])window.clearTimeout(updateTimers.current[key]);updateTimers.current[key]=null}
 }
 function closeUpdatePort(){try{updatePort.current?.close()}catch{}updatePort.current=null}
 useEffect(()=>{
  let alive=true,updateFound,webInterval,startupIdleId=null,startupIdleUsesTimeout=false;
  const mq=matchMedia('(max-width: 767px)'),standalone=matchMedia('(display-mode: standalone)');
  const sync=()=>{const appMode=detectInstalled();standaloneRef.current=appMode;I(appMode);M(mq.matches);O(!navigator.onLine);const vv=window.visualViewport;K(!!vv&&window.innerHeight-vv.height>140)};
  const install=e=>{e.preventDefault();P(e)};
  const done=()=>{I(true);P(null);H(false)};
  const controller=()=>{
   if(reload.current){
    try{if(updateVersion.current)localStorage.setItem('forsa-installed-version',updateVersion.current);if(updateBuild.current)localStorage.setItem('forsa-installed-build',updateBuild.current)}catch{}
    clearUpdateTimers();closeUpdatePort();location.reload();return;
   }
   if(detectInstalled())requestWorkerVersion(navigator.serviceWorker?.controller).then(info=>{if(alive&&info?.version){try{localStorage.setItem('forsa-installed-version',info.version);localStorage.setItem('forsa-installed-build',info.build||'')}catch{}}});
  };
  const inspectWaiting=async worker=>{
   if(!alive||!worker||!detectInstalled())return;
   const [currentInfo,newInfo,manifest]=await Promise.all([
    requestWorkerVersion(navigator.serviceWorker?.controller),
    requestWorkerVersion(worker),
    fetch('/update-manifest.json',{cache:'no-store',credentials:'same-origin'}).then(response=>response.ok?response.json():null).catch(()=>null)
   ]);
   if(!alive||!detectInstalled())return;
   const protocol=Number(newInfo?.protocolVersion),requiredCapabilities=['sha256-manifest','message-channel-progress','bounded-download','verified-activation'];
   if(!newInfo||!Number.isFinite(protocol)||protocol<UPDATE_PROTOCOL_VERSION||!Array.isArray(newInfo.capabilities)||!requiredCapabilities.every(capability=>newInfo.capabilities.includes(capability))){
    try{await registration.current?.update()}catch{}
    return;
   }
   if(currentInfo?.build&&currentInfo.build===newInfo.build){W(null);return}
   let savedCurrent='',savedBuild='';
   try{savedCurrent=localStorage.getItem('forsa-installed-version')||'';savedBuild=localStorage.getItem('forsa-installed-build')||''}catch{}
   const currentVersion=normalizeAppVersion(currentInfo?.version||savedCurrent||RELEASE_VERSION);
   const newVersion=normalizeAppVersion(newInfo.version||'—');
   const manifestValid=validReleaseManifest(manifest,newInfo);
   updateVersion.current=newVersion;updateBuild.current=newInfo.build||'';
   updateWorker.current=worker;W(worker);
   setUpdateInfo({currentVersion,newVersion,totalBytes:manifestValid?manifest.totalBytes:0,downloadedBytes:0,phase:'ready',assetIndex:0,assetCount:manifestValid?manifest.assets.length:0});
   setUpdateError(!manifestValid);setUpdateReady(false);
   if(savedBuild&&currentInfo?.build&&savedBuild!==currentInfo.build){try{localStorage.setItem('forsa-installed-build',currentInfo.build)}catch{}}
  };
  const tracked=new WeakSet();
  const watch=worker=>{
   if(!worker||tracked.has(worker))return;
   tracked.add(worker);
   worker.addEventListener('statechange',()=>{
    if(alive&&worker.state==='installed'&&navigator.serviceWorker.controller&&detectInstalled())inspectWaiting(registration.current?.waiting||worker);
   });
  };
  const checkWebRelease=async()=>{
   if(!alive||detectInstalled()||document.visibilityState!=='visible'||webCheckBusy.current)return;
   webCheckBusy.current=true;
   try{
    const response=await fetch('/app-version.json',{cache:'no-store',credentials:'same-origin'});
    if(!response.ok)return;
    const release=await response.json();
    if(!release?.build||release.build===RELEASE_BUILD||hasFocusedEditor())return;
    let lastAttempt=0;
    try{lastAttempt=Number(sessionStorage.getItem('forsa-web-refresh-'+release.build)||0)}catch{}
    if(Date.now()-lastAttempt<15000)return;
    try{sessionStorage.setItem('forsa-web-refresh-'+release.build,String(Date.now()))}catch{}
    location.reload();
   }catch{}finally{webCheckBusy.current=false}
  };
  sync();J(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
  try{D(Date.now()<Number(localStorage.getItem('forsa-install-dismissed-until')||0))}catch{D(false)}
  for(const name of ['online','offline','resize'])window.addEventListener(name,sync);
  window.visualViewport?.addEventListener('resize',sync);mq.addEventListener('change',sync);standalone.addEventListener('change',sync);
  window.addEventListener('beforeinstallprompt',install);window.addEventListener('appinstalled',done);
  const startBackgroundChecks=()=>{
   if(!alive)return;
   if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.addEventListener('controllerchange',controller);
    navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(reg=>{
     if(!alive)return;registration.current=reg;
     if(reg.active&&detectInstalled())requestWorkerVersion(reg.active).then(info=>{if(alive&&info?.version){try{localStorage.setItem('forsa-installed-version',info.version);localStorage.setItem('forsa-installed-build',info.build||'')}catch{}}});
     if(reg.waiting&&navigator.serviceWorker.controller&&detectInstalled())inspectWaiting(reg.waiting);
     updateFound=()=>watch(reg.installing);reg.addEventListener('updatefound',updateFound);watch(reg.installing);
     reg.update().catch(()=>{});
    }).catch(()=>{if(alive)S('registration-error')});
   }
   checkWebRelease();
  };
  if('requestIdleCallback' in window){startupIdleId=window.requestIdleCallback(startBackgroundChecks,{timeout:2200})}
  else{startupIdleUsesTimeout=true;startupIdleId=window.setTimeout(startBackgroundChecks,1400)}
  const visibility=()=>{if(document.visibilityState==='visible'){sync();registration.current?.update().catch(()=>{});checkWebRelease()}};
  document.addEventListener('visibilitychange',visibility);
  webInterval=window.setInterval(checkWebRelease,180000);
  return()=>{
   alive=false;if(startupIdleId!==null){if(startupIdleUsesTimeout)window.clearTimeout(startupIdleId);else window.cancelIdleCallback?.(startupIdleId)}clearUpdateTimers();closeUpdatePort();if(webInterval)window.clearInterval(webInterval);
   for(const name of ['online','offline','resize'])window.removeEventListener(name,sync);
   window.visualViewport?.removeEventListener('resize',sync);mq.removeEventListener('change',sync);standalone.removeEventListener('change',sync);
   window.removeEventListener('beforeinstallprompt',install);window.removeEventListener('appinstalled',done);
   navigator.serviceWorker?.removeEventListener('controllerchange',controller);
   if(updateFound)registration.current?.removeEventListener('updatefound',updateFound);
   document.removeEventListener('visibilitychange',visibility);
  };
 },[]);
 useEffect(()=>{
  if(!updateReady||!updating)return;
  const delay=Math.max(0,MIN_UPDATE_SCREEN_MS-(performance.now()-updateStartedAt.current));
  const timer=window.setTimeout(()=>{
   const worker=updateWorker.current;
   if(!worker||typeof MessageChannel==='undefined'){setUpdateError(true);U(false);return}
   const requestId='activate-'+Date.now().toString(36);
   const channel=new MessageChannel();
   updatePort.current=channel.port1;reload.current=true;
   channel.port1.onmessage=event=>{
    const data=event.data||{};if(data.requestId!==requestId)return;
    if(data.type==='UPDATE_ACTIVATION_READY'||data.type==='UPDATE_ACTIVATION_ACCEPTED')setUpdateInfo(old=>({...old,phase:'installing'}));
    else if(data.type==='UPDATE_ACTIVATION_FAILED'){
     reload.current=false;clearUpdateTimers();closeUpdatePort();setUpdateError(true);U(false);setUpdateReady(false);
    }
   };
   updateTimers.current.activation=window.setTimeout(()=>{
    reload.current=false;clearUpdateTimers();closeUpdatePort();setUpdateError(true);U(false);setUpdateReady(false);
   },ACTIVATION_TIMEOUT_MS);
   setUpdateInfo(old=>({...old,phase:'installing'}));
   try{worker.postMessage({type:'ACTIVATE_UPDATE',requestId},[channel.port2])}
   catch{reload.current=false;clearUpdateTimers();closeUpdatePort();setUpdateError(true);U(false);setUpdateReady(false)}
  },delay);
  return()=>window.clearTimeout(timer);
 },[updateReady,updating]);
 async function install(){
  S('');if(!prompt){H(true);return}
  try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')S('accepted');else S('dismissed')}
  catch{H(true)}finally{P(null)}
 }
 function dismiss(){D(true);try{localStorage.setItem('forsa-install-dismissed-until',String(Date.now()+7*86400000))}catch{}}
 function update(){
  const worker=updateWorker.current||waiting||registration.current?.waiting;
  if(!worker||!detectInstalled())return;
  if(!navigator.onLine||typeof MessageChannel==='undefined'){setUpdateError(true);U(false);return}
  clearUpdateTimers();closeUpdatePort();
  const requestId='download-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  const channel=new MessageChannel();
  updatePort.current=channel.port1;updateStartedAt.current=performance.now();reload.current=false;
  setUpdateError(false);setUpdateReady(false);setUpdateInfo(old=>({...old,downloadedBytes:0,phase:'downloading',assetIndex:0}));U(true);
  const fail=(cancel=true)=>{
   if(cancel){try{worker.postMessage({type:'CANCEL_UPDATE',requestId})}catch{}}
   clearUpdateTimers();closeUpdatePort();reload.current=false;setUpdateReady(false);setUpdateError(true);U(false);
  };
  const resetIdle=()=>{
   if(updateTimers.current.idle)window.clearTimeout(updateTimers.current.idle);
   updateTimers.current.idle=window.setTimeout(()=>fail(true),IDLE_TIMEOUT_MS);
  };
  channel.port1.onmessage=event=>{
   const data=event.data||{};if(data.requestId!==requestId)return;
   if(data.type==='UPDATE_ACK'){if(updateTimers.current.ack)window.clearTimeout(updateTimers.current.ack);updateTimers.current.ack=null;resetIdle();return}
   if(data.type==='UPDATE_DOWNLOAD_STARTED'){
    setUpdateInfo(old=>({...old,totalBytes:Number(data.totalBytes)||old.totalBytes,downloadedBytes:Number(data.downloadedBytes)||0,assetCount:Number(data.assetCount)||old.assetCount,phase:'downloading'}));resetIdle();return;
   }
   if(data.type==='UPDATE_PROGRESS'){
    setUpdateInfo(old=>({...old,totalBytes:Number(data.totalBytes)||old.totalBytes,downloadedBytes:Math.max(0,Number(data.downloadedBytes)||0),assetIndex:Number(data.assetIndex)||old.assetIndex,assetCount:Number(data.assetCount)||old.assetCount,phase:'downloading'}));resetIdle();return;
   }
   if(data.type==='UPDATE_DOWNLOAD_COMPLETE'){
    clearUpdateTimers();closeUpdatePort();
    setUpdateInfo(old=>({...old,totalBytes:Number(data.totalBytes)||old.totalBytes,downloadedBytes:Number(data.downloadedBytes)||Number(data.totalBytes)||old.totalBytes,phase:'verifying',assetIndex:old.assetCount||old.assetIndex}));
    setUpdateReady(true);return;
   }
   if(data.type==='UPDATE_DOWNLOAD_FAILED'||data.type==='UPDATE_BUSY'){fail(false)}
  };
  updateTimers.current.ack=window.setTimeout(()=>fail(true),ACK_TIMEOUT_MS);
  updateTimers.current.hard=window.setTimeout(()=>fail(true),HARD_TIMEOUT_MS);
  try{worker.postMessage({type:'DOWNLOAD_UPDATE',requestId},[channel.port2])}
  catch{fail(false)}
 }
 return {installed,ios,mobile,offline,waiting,dismissed,help,message,keyboard,updating,updateInfo,updateError,canPrompt:!!prompt,install,dismiss,update,closeHelp:()=>H(false)};
}

export function InstallButton({pwa,t,desktop=false}){
 if(pwa.installed||desktop&&!pwa.canPrompt)return null;
 return <button className={'ghost install-trigger '+(desktop?'desktop-install':'')} onClick={pwa.install}><Icon name="download" size={18}/><span>{t('Install app','تثبيت التطبيق')}</span></button>;
}
export function PwaNotices({pwa,t}){
 const actionRef=useRef(null),dialogRef=useRef(null);
 const showUpdate=!!pwa.installed&&!!pwa.waiting;
 useEffect(()=>{
  if(!showUpdate)return;
  const app=document.querySelector('.app'),previousInert=app?.inert||false,previousAriaHidden=app?.getAttribute('aria-hidden'),previousOverflow=document.body.style.overflow;
  if(app){app.inert=true;app.setAttribute('aria-hidden','true')}document.body.style.overflow='hidden';
  const trap=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation()}if(event.key==='Tab'){event.preventDefault();(pwa.updating?dialogRef.current:actionRef.current)?.focus()}};
  document.addEventListener('keydown',trap,true);requestAnimationFrame(()=>{(pwa.updating?dialogRef.current:actionRef.current)?.focus()});
  return()=>{document.removeEventListener('keydown',trap,true);if(app){app.inert=previousInert;if(previousAriaHidden===null)app.removeAttribute('aria-hidden');else app.setAttribute('aria-hidden',previousAriaHidden)}document.body.style.overflow=previousOverflow};
 },[showUpdate,pwa.updating]);
 const totalBytes=Number(pwa.updateInfo?.totalBytes)||0,downloadedBytes=Number(pwa.updateInfo?.downloadedBytes)||0;
 const percent=totalBytes>0?Math.max(0,Math.min(100,Math.floor(downloadedBytes/totalBytes*100))):0;
 const updateModal=showUpdate?(pwa.updating?(
  <div className="forsa-update-screen" dir={t('ltr','rtl')}><section className="forsa-update-card" role="dialog" aria-modal="true" aria-labelledby="forsa-update-title" tabIndex={-1} ref={dialogRef}>
   <img src="/brand/symbol.svg" alt="FORSA"/><span className="forsa-update-kicker">FORSA</span>
   <h2 id="forsa-update-title">{t('Updating FORSA','جاري تحديث فرصة')}</h2>
   <p>{t('Keep FORSA open while the new version is downloaded and verified.','اترك فرصة مفتوحة أثناء تنزيل الإصدار الجديد والتحقق من ملفاته.')}</p>
   <div className="forsa-update-version-line"><span>v{pwa.updateInfo.currentVersion}</span><i aria-hidden="true">→</i><strong>v{pwa.updateInfo.newVersion}</strong></div>
   <div className="forsa-update-size-row"><span>{formatUpdateBytes(downloadedBytes)} / {formatUpdateBytes(totalBytes)}</span><strong>{percent}%</strong></div>
   <div className="forsa-update-track" role="progressbar" aria-label={t('Update download progress','نسبة تحميل التحديث')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} style={{'--update-progress':percent+'%'}}><span/></div>
   <strong className="forsa-update-phase">{pwa.updateInfo.phase==='downloading'?t('Downloading update files','جارٍ تنزيل ملفات التحديث'):pwa.updateInfo.phase==='verifying'?t('Verifying downloaded files','جارٍ التحقق من الملفات'):t('Installing the new version','جارٍ تثبيت الإصدار الجديد')}</strong>
   <small>{t('Update size','حجم التحديث')}: {totalBytes?formatUpdateBytes(totalBytes):t('Calculating','جارٍ الحساب')}</small>
  </section></div>
 ):( 
  <div className="forsa-update-screen" dir={t('ltr','rtl')}><section className="forsa-update-card" role="dialog" aria-modal="true" aria-labelledby="forsa-update-title" tabIndex={-1}>
   <img src="/brand/symbol.svg" alt="FORSA"/><span className="forsa-update-kicker">FORSA</span>
   <h2 id="forsa-update-title">{t('A required update is available','يتوفر تحديث إلزامي')}</h2>
   <p>{t('Install the latest version to continue using FORSA.','يجب تثبيت أحدث إصدار لمتابعة استخدام فرصة.')}</p>
   <div className="forsa-update-version-grid">
    <div><small>{t('Current version','الإصدار الحالي')}</small><strong>v{pwa.updateInfo.currentVersion}</strong></div>
    <div><small>{t('New version','الإصدار الجديد')}</small><strong>v{pwa.updateInfo.newVersion}</strong></div>
    <div><small>{t('Update size','حجم التحديث')}</small><strong>{totalBytes?formatUpdateBytes(totalBytes):t('Calculating','جارٍ الحساب')}</strong></div>
   </div>
   {pwa.updateError&&<p className="forsa-update-error" role="alert">{t('The update could not be completed. Check your connection and try again.','تعذر إكمال التحديث. تحقق من اتصال الإنترنت وحاول مرة أخرى.')}</p>}
   <button ref={actionRef} type="button" className="forsa-update-action" onClick={pwa.update}>{pwa.updateError?t('Retry update','إعادة المحاولة'):t('Update now','تحديث الآن')}</button>
  </section></div>
 )):null;
 return <>{pwa.offline&&<div className="connection-notice" role="status">{t('Offline — online actions are unavailable.','غير متصل — العمليات التي تحتاج للإنترنت غير متاحة.')}</div>}{typeof document!=='undefined'&&updateModal&&createPortal(updateModal,document.body)}{pwa.message==='registration-error'&&<div className="connection-notice" role="status">{t('App installation service unavailable on this page.','خدمة تثبيت التطبيق غير متاحة في هذه الصفحة.')}</div>}{pwa.help&&<div className="pwa-modal-backdrop" onClick={pwa.closeHelp}><section role="dialog" aria-modal="true" aria-label={t('Install FORSA','تثبيت فرصة')} className="pwa-install-dialog" onClick={e=>e.stopPropagation()}><button className="ghost pwa-close" aria-label={t('Close','إغلاق')} onClick={pwa.closeHelp}>×</button><img src="/pwa/icon-dark-192.png" alt="FORSA"/><h2>{t('Install FORSA','تثبيت تطبيق فرصة')}</h2><p>{pwa.ios?t('Open the Share menu, choose Add to Home Screen, then Add. If unavailable, open this site in Safari.','افتح قائمة المشاركة، اختر إضافة إلى الشاشة الرئيسية ثم إضافة. إن لم يظهر الخيار، افتح الموقع في Safari.'):t('Use your browser menu to install this website as an app or add it to your home screen, if supported.','استخدم قائمة المتصفح لتثبيت الموقع كتطبيق أو إضافته إلى الشاشة الرئيسية، إذا كان الخيار مدعومًا.')}</p><button onClick={pwa.closeHelp}>{t('Close','إغلاق')}</button></section></div>}</>;
}

function MobileDockGlyph({name,active}) {
 if(name==='home'&&active)return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.25 10.55 12 3.35l8.75 7.2v8.4a1.35 1.35 0 0 1-1.35 1.35H4.6a1.35 1.35 0 0 1-1.35-1.35z" fill="currentColor"/><path d="M9.2 20.3v-6.4h5.6v6.4" fill="none" stroke="var(--mobile-glass-cutout)" strokeWidth="1.8" strokeLinejoin="round"/></svg>;
 if(name==='bookmark'&&active)return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5h12v17L12 16l-6 4.5z" fill="currentColor" fillOpacity=".18"/></svg>;
 return <Icon name={name} size={26}/>;
}
export function MobileDock({pwa,t,user,page,adminArea,authArea,hidden,go,browse,signIn}){
 const ref=useRef(null),navRef=useRef(null),indicatorRef=useRef(null),frameRef=useRef(0),settleTimerRef=useRef(0),dragSettleTimerRef=useRef(0);
 const lastActiveIdRef=useRef(undefined),lastIndicatorXRef=useRef(null);
 const [indicator,setIndicator]=useState({x:0,width:0,ready:false,moving:false,settling:false});
 const [dragNearId,setDragNearId]=useState(null);
 const [compact,setCompact]=useState(false);
 const [rtl,setRtl]=useState(false);
 useEffect(()=>{setRtl(document.documentElement.dir==='rtl')},[]);
 const dragRef=useRef({pointerId:null,startX:0,startY:0,lastId:null,moved:false,dragging:false,suppressClick:false,width:0});
 useEffect(()=>()=>{if(dragSettleTimerRef.current)window.clearTimeout(dragSettleTimerRef.current)},[]);
 const banner=pwa.mobile&&!pwa.installed&&!pwa.dismissed&&(pwa.canPrompt||pwa.ios)&&!authArea&&!adminArea&&!pwa.help;
 const visible=!authArea&&!hidden&&!pwa.keyboard&&!pwa.help&&(banner||!adminArea);
 const items=[['home','home',t('Home','الرئيسية')],['explore','search',t('Explore','استكشف')],['for-you','sparkles',t('For you','فرص لك')],['saved','bookmark',t('Saved','المحفوظات')],['profile','user',t('Profile','حسابي')]];
 const activeId=page==='workspace-explore'||page==='explore'?'explore':items.some(([id])=>id===page)?page:null;

 useEffect(()=>{
  const node=ref.current;
  if(!node||!visible){
   document.documentElement.style.removeProperty('--forsa-dock-height');
   return;
  }
  const sync=()=>document.documentElement.style.setProperty('--forsa-dock-height',node.getBoundingClientRect().height+'px');
  sync();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(sync):null;
  observer?.observe(node);
  return()=>{
   observer?.disconnect();
   document.documentElement.style.removeProperty('--forsa-dock-height');
  };
 },[visible,banner]);

 useEffect(()=>{
  setCompact(false);
  if(!visible)return;
  const motionQuery=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if(motionQuery?.matches){
   setCompact(false);
   return;
  }
  let lastY=Math.max(0,window.scrollY||window.pageYOffset||0);
  let pendingY=lastY,downDistance=0,upDistance=0,raf=0;
  const handleScroll=()=>{
   pendingY=Math.max(0,window.scrollY||window.pageYOffset||0);
   if(raf)return;
   raf=requestAnimationFrame(()=>{
    raf=0;
    const y=pendingY,delta=y-lastY;
    lastY=y;
    if(y<=24){
     downDistance=0;
     upDistance=0;
     setCompact(false);
     return;
    }
    if(delta>0.5){
     downDistance+=delta;
     upDistance=0;
     if(y>=80&&downDistance>=30)setCompact(true);
    }else if(delta<-.5){
     upDistance+=-delta;
     downDistance=0;
     if(upDistance>=18)setCompact(false);
    }
   });
  };
  window.addEventListener('scroll',handleScroll,{passive:true});
  return()=>{
   window.removeEventListener('scroll',handleScroll);
   if(raf)cancelAnimationFrame(raf);
  };
 },[visible,page]);

 useEffect(()=>{
  const nav=navRef.current;
  if(!nav||!visible)return;
  const measure=(animate=false)=>{
   const active=nav.querySelector('[data-nav-active="true"]');
   if(!active){
    lastIndicatorXRef.current=null;
    setIndicator({x:0,width:0,ready:true,moving:false});
    return;
   }
   const navRect=nav.getBoundingClientRect();
   const scale=nav.offsetWidth>0?navRect.width/nav.offsetWidth:1;
   const itemRect=active.getBoundingClientRect();
   const borderInset=nav.clientLeft||0;
   const next={
    x:Math.max(0,Math.round((itemRect.left-navRect.left)/scale-borderInset+5)),
    width:Math.max(0,Math.round(itemRect.width/scale-10))
   };
   const previousX=lastIndicatorXRef.current;
   const moving=animate&&previousX!==null&&Math.abs(next.x-previousX)>1;
   setIndicator(current=>({...next,ready:true,moving,settling:current.settling}));
   lastIndicatorXRef.current=next.x;
   if(settleTimerRef.current)window.clearTimeout(settleTimerRef.current);
   if(moving){
    settleTimerRef.current=window.setTimeout(()=>{
     setIndicator(current=>current.moving?{...current,moving:false}:current);
    },580);
   }
  };
  const previousActiveId=lastActiveIdRef.current;
  const shouldAnimate=previousActiveId!==undefined&&previousActiveId!==activeId;
  lastActiveIdRef.current=activeId;
  measure(shouldAnimate);
  const schedule=()=>{
   if(frameRef.current)cancelAnimationFrame(frameRef.current);
   frameRef.current=requestAnimationFrame(()=>measure(false));
  };
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
  observer?.observe(nav);
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('orientationchange',schedule);
  const directionObserver=typeof MutationObserver!=='undefined'?new MutationObserver(schedule):null;
  directionObserver?.observe(document.documentElement,{attributes:true,attributeFilter:['dir']});
  return()=>{
   observer?.disconnect();
   directionObserver?.disconnect();
   window.removeEventListener('resize',schedule);
   window.removeEventListener('orientationchange',schedule);
   if(frameRef.current)cancelAnimationFrame(frameRef.current);
   if(settleTimerRef.current)window.clearTimeout(settleTimerRef.current);
  };
 },[activeId,visible]);

 if(!visible)return null;
 const open=id=>id==='explore'?browse():['for-you','saved','profile'].includes(id)&&!user?signIn():go(id);
 const dockMetrics=()=>{
  const nav=navRef.current;
  if(!nav)return null;
  const rect=nav.getBoundingClientRect(),scale=nav.offsetWidth>0?rect.width/nav.offsetWidth:1,inset=nav.clientLeft||0;
  const positions=Array.from(nav.querySelectorAll('[data-nav-id]')).map(node=>{
   const itemRect=node.getBoundingClientRect(),left=(itemRect.left-rect.left)/scale-inset+5,width=Math.max(0,itemRect.width/scale-10);
   return {id:node.getAttribute('data-nav-id'),left,width,center:left+width/2};
  });
  return {nav,rect,scale,inset,positions};
 };
 const nearestDockItem=clientX=>{
  const metrics=dockMetrics();
  if(!metrics||!metrics.positions.length)return null;
  const raw=(clientX-metrics.rect.left)/metrics.scale-metrics.inset;
  const min=Math.min(...metrics.positions.map(item=>item.center)),max=Math.max(...metrics.positions.map(item=>item.center));
  const localX=Math.max(min,Math.min(max,raw));
  let nearest=metrics.positions[0],distance=Math.abs(localX-nearest.center);
  for(const item of metrics.positions.slice(1)){
   const nextDistance=Math.abs(localX-item.center);
   if(nextDistance<distance){nearest=item;distance=nextDistance;}
  }
  return {...nearest,localX,distance,metrics};
 };
 const clearDockSettle=()=>{if(dragSettleTimerRef.current)window.clearTimeout(dragSettleTimerRef.current)};
 const onDockPointerDown=e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const lens=indicatorRef.current,rect=lens?.getBoundingClientRect();
  if(!lens||!rect||indicator.width<=0||e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
  const active=navRef.current?.querySelector('[data-nav-active="true"]')?.getAttribute('data-nav-id')||activeId;
  if(!active)return;
  clearDockSettle();
  dragRef.current={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,lastId:active,moved:false,dragging:false,suppressClick:false,width:lens.offsetWidth||indicator.width};
  setDragNearId(active);
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
 };
 const onDockPointerMove=e=>{
  const d=dragRef.current;
  if(d.pointerId!==e.pointerId)return;
  if(!d.moved&&Math.abs(e.clientX-d.startX)>7)d.moved=true;
  if(!d.moved)return;
  d.dragging=true;
  const nearest=nearestDockItem(e.clientX),lens=indicatorRef.current;
  if(!nearest||!lens)return;
  const {metrics}=nearest,cellWidth=metrics.nav.clientWidth/metrics.positions.length,magnetRange=cellWidth*.38;
  const magnet=nearest.distance<magnetRange?(1-nearest.distance/magnetRange)*.3:0;
  const visualCenter=nearest.localX+(nearest.center-nearest.localX)*magnet;
  const left=Math.max(0,Math.min(metrics.nav.clientWidth-d.width,visualCenter-d.width/2));
  lens.dataset.dragging='true';lens.dataset.settling='false';
  lens.style.left=left+'px';lens.style.width=d.width+'px';
  d.lastId=nearest.id;d.currentLeft=left;
  if(dragNearId!==nearest.id)setDragNearId(nearest.id);
 };
 const onDockPointerUp=e=>{
  const d=dragRef.current;
  if(d.pointerId!==e.pointerId)return;
  const nearest=d.moved?nearestDockItem(e.clientX):null;
  const id=(nearest?.id||d.lastId||activeId);
  const lens=indicatorRef.current;
  dragRef.current={pointerId:null,startX:0,startY:0,lastId:null,moved:false,dragging:false,suppressClick:!!id,width:0};
  setDragNearId(null);
  if(id&&d.moved&&nearest){
   const target=nearest.metrics.positions.find(item=>item.id===id);
   if(target){
    if(lens){lens.dataset.dragging='false';lens.dataset.settling='true'}
    lastIndicatorXRef.current=target.left;
    setIndicator({x:target.left,width:target.width,ready:true,moving:true,settling:true});
    clearDockSettle();
    dragSettleTimerRef.current=window.setTimeout(()=>setIndicator(current=>({...current,moving:false,settling:false})),640);
   }
   e.preventDefault();
  }else if(lens){
   lens.dataset.dragging='false';lens.dataset.settling='false';
  }
  if(id){
   open(id);
   window.setTimeout(()=>{dragRef.current.suppressClick=false},350);
  }
 };
 const onDockPointerCancel=e=>{
  const d=dragRef.current;
  if(d.pointerId!==e.pointerId)return;
  dragRef.current={pointerId:null,startX:0,startY:0,lastId:null,moved:false,dragging:false,suppressClick:false,width:0};
  setDragNearId(null);
  const lens=indicatorRef.current;
  if(lens){lens.dataset.dragging='false';lens.dataset.settling='true';lens.style.left=indicator.x+'px';lens.style.width=indicator.width+'px'}
  setIndicator(current=>({...current,settling:true,moving:false}));
  clearDockSettle();
  dragSettleTimerRef.current=window.setTimeout(()=>setIndicator(current=>({...current,settling:false})),640);
 };
 const onDockClick=id=>{if(dragRef.current.suppressClick){dragRef.current.suppressClick=false;return;}open(id);};
 return <div className="mobile-dock" ref={ref}>
  {banner&&<section className="install-banner"><img src="/pwa/icon-dark-192.png" alt="FORSA"/><div><strong>{t('Stay closer to your next opportunity.','خليك أقرب لفرصتك')}</strong><small>{t('Install FORSA for quicker access.','ثبّت فرصة للوصول السريع إلى فرصك.')}</small><button className="install-action" onClick={pwa.install}><Icon name="download" size={16}/><span>{t('Install app','تثبيت التطبيق')}</span></button></div><button className="ghost pwa-close" aria-label={t('Dismiss','إغلاق')} onClick={pwa.dismiss}>×</button></section>}
  {!adminArea&&<nav
   ref={navRef}
   className="mobile-nav"
   data-compact={compact?'true':'false'}
   aria-label={t('Mobile navigation','التنقل على الهاتف')}
   onPointerDown={onDockPointerDown}
   onPointerMove={onDockPointerMove}
   onPointerUp={onDockPointerUp}
   onPointerCancel={onDockPointerCancel}
   dir="ltr"
  >
   <span
    ref={indicatorRef}
    className="mobile-nav-indicator"
    data-ready={indicator.ready?'true':'false'}
    data-moving={indicator.moving?'true':'false'}
    data-dragging={dragRef.current.dragging?'true':'false'}
    data-settling={indicator.settling?'true':'false'}
    aria-hidden="true"
    style={{left:indicator.x+'px',width:indicator.width+'px'}}
   />
   {(rtl?[...items].reverse():items).map(([id,icon,label])=><button
    key={id}
    type="button"
    className={'mobile-nav-item'+(activeId===id?' mobile-active':'')+(dragNearId===id?' mobile-drag-near':'')}
    data-nav-id={id}
    data-nav-active={activeId===id?'true':'false'}
    aria-current={activeId===id?'page':undefined}
    aria-label={label}
    onClick={()=>onDockClick(id)}
   >
    <span className="mobile-nav-icon"><MobileDockGlyph name={icon} active={activeId===id}/></span>
    <span className="mobile-nav-label">{label}</span>
   </button>)}
  </nav>}
 </div>
}

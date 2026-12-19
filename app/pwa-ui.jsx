'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from './navigation-ui';
import {TabBar} from 'glisse';
import {detectInstalled,normalizeAppVersion} from '../lib/pwa.mjs';
import {RELEASE_BUILD,RELEASE_VERSION} from '../lib/release.mjs';
import {Action} from './glass-ui';

const MIN_UPDATE_SCREEN_MS=2600;
// An app left open all day still hears about a release, not only one that is reopened.
const INSTALLED_CHECK_MS=5*60*1000;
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
 const [updateInfo,setUpdateInfo]=useState({currentVersion:RELEASE_VERSION,newVersion:'—',totalBytes:0,downloadedBytes:0,phase:'ready',assetIndex:0,assetCount:0,notes:null});
 const [justUpdated,setJustUpdated]=useState('');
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
    try{if(updateVersion.current)localStorage.setItem('forsa-installed-version',updateVersion.current);if(updateBuild.current)localStorage.setItem('forsa-installed-build',updateBuild.current);sessionStorage.setItem('forsa-just-updated',updateVersion.current||'')}catch{}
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
   setUpdateInfo({currentVersion,newVersion,totalBytes:manifestValid?manifest.totalBytes:0,downloadedBytes:0,phase:'ready',assetIndex:0,assetCount:manifestValid?manifest.assets.length:0,notes:manifestValid?manifest.notes||null:null});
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
  try{const done=sessionStorage.getItem('forsa-just-updated');if(done){sessionStorage.removeItem('forsa-just-updated');setJustUpdated(done);window.setTimeout(()=>{if(alive)setJustUpdated('')},5200)}}catch{}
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
  const checkInstalled=()=>{if(alive&&detectInstalled()&&navigator.onLine)registration.current?.update().catch(()=>{})};
  const installedInterval=window.setInterval(checkInstalled,INSTALLED_CHECK_MS);
  window.addEventListener('focus',checkInstalled);window.addEventListener('online',checkInstalled);
  return()=>{
   alive=false;if(startupIdleId!==null){if(startupIdleUsesTimeout)window.clearTimeout(startupIdleId);else window.cancelIdleCallback?.(startupIdleId)}clearUpdateTimers();closeUpdatePort();if(webInterval)window.clearInterval(webInterval);window.clearInterval(installedInterval);window.removeEventListener('focus',checkInstalled);window.removeEventListener('online',checkInstalled);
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
 return {installed,ios,mobile,offline,waiting,dismissed,help,message,keyboard,updating,updateInfo,updateError,justUpdated,canPrompt:!!prompt,install,dismiss,update,closeHelp:()=>H(false)};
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
 const info=pwa.updateInfo,ar=t('en','ar')==='ar',busy=pwa.updating,notes=(info?.notes&&(ar?info.notes.ar:info.notes.en))||[];
 const size=totalBytes?formatUpdateBytes(totalBytes):t('Calculating','جارٍ الحساب');
 const phases=[['downloading',t('Download','التنزيل')],['verifying',t('Check','التحقق')],['installing',t('Install','التثبيت')]],at=phases.findIndex(([key])=>key===info?.phase);
 // Progress fills the gateway itself, from the ground up, as in the launch animation.
 const filled=busy?(info.phase==='downloading'?percent:100):0;
 const updateModal=showUpdate?<div className="forsa-update-screen" dir={t('ltr','rtl')} data-state={pwa.updateError?'error':busy?'busy':'ready'}>
  <section className="forsa-update-card" role="dialog" aria-modal="true" aria-labelledby="forsa-update-title" aria-describedby="forsa-update-text" tabIndex={-1} ref={dialogRef}>
   <div className="forsa-update-mark" aria-hidden="true"><img className="is-outline" src="/brand/symbol.svg" alt=""/><img className="is-filled" src="/brand/symbol.svg" alt="" style={busy?{clipPath:`inset(${100-filled}% 0 0 0)`}:undefined}/></div>
   <div className="forsa-update-versions" dir="ltr"><span>v{info.currentVersion}</span><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg><strong>v{info.newVersion}</strong></div>
   <h2 id="forsa-update-title">{busy?t('Updating FORSA','جارٍ تحديث فرصة'):t('A new version is ready','إصدار جديد جاهز')}</h2>
   <p id="forsa-update-text">{busy?t('Keep the app open. It restarts by itself when it is done.','اترك التطبيق مفتوحًا، وسيُعاد تشغيله وحده عند الانتهاء.'):t('Update now to keep using FORSA with the latest improvements.','حدّث الآن لمتابعة استخدام فرصة بأحدث التحسينات.')}</p>
   {busy?<>
    <div className="forsa-update-track" role="progressbar" aria-label={t('Update progress','نسبة التحديث')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{width:percent+'%'}}/></div>
    <div className="forsa-update-amount"><strong>{percent}%</strong><span dir="ltr">{formatUpdateBytes(downloadedBytes)} / {size}</span></div>
    <ol className="forsa-update-phases">{phases.map(([key,label],i)=><li key={key} className={i<at?'is-done':i===at?'is-current':''} aria-current={i===at?'step':undefined}><span>{i<at?<Icon name="check" size={14}/>:i+1}</span>{label}</li>)}</ol>
   </>:<>
    <div className="forsa-update-notes"><h3>{t('What is new','الجديد في هذا الإصدار')}</h3><ul>{(notes.length?notes:[t('Faster, steadier and with small fixes throughout','تحسينات في السرعة والثبات وإصلاحات متنوعة')]).map(note=><li key={note}><Icon name="check" size={16}/><span>{note}</span></li>)}</ul></div>
    <dl className="forsa-update-facts"><div><dt>{t('Download size','حجم التحديث')}</dt><dd dir="ltr">{size}</dd></div><div><dt>{t('Time','المدة')}</dt><dd>{t('Under a minute','أقل من دقيقة')}</dd></div></dl>
    {pwa.updateError&&<p className="forsa-update-error" role="alert">{t('The update did not finish. Check your connection and try again.','لم يكتمل التحديث. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.')}</p>}
    <Action ref={actionRef} tone="primary" className="forsa-update-action" onClick={pwa.update}>{pwa.updateError?t('Try again','إعادة المحاولة'):t('Update now','تحديث الآن')}</Action>
   </>}
  </section></div>:null;
 return <>{pwa.justUpdated&&typeof document!=='undefined'&&createPortal(<div className="forsa-updated" role="status"><Icon name="check-circle" size={20}/>{t('FORSA is now version','تم تحديث فرصة إلى الإصدار')} <bdi dir="ltr">{pwa.justUpdated}</bdi></div>,document.body)}{pwa.offline&&<div className="connection-notice" role="status">{t('Offline — online actions are unavailable.','غير متصل — العمليات التي تحتاج للإنترنت غير متاحة.')}</div>}{typeof document!=='undefined'&&updateModal&&createPortal(updateModal,document.body)}{pwa.help&&<div className="pwa-modal-backdrop" onClick={pwa.closeHelp}><section role="dialog" aria-modal="true" aria-label={t('Install FORSA','تثبيت فرصة')} className="pwa-install-dialog" onClick={e=>e.stopPropagation()}><button className="ghost pwa-close" aria-label={t('Close','إغلاق')} onClick={pwa.closeHelp}>×</button><img src="/pwa/icon-dark-192.png" alt="FORSA"/><h2>{t('Install FORSA','تثبيت تطبيق فرصة')}</h2><p>{pwa.ios?t('Open the Share menu, choose Add to Home Screen, then Add. If unavailable, open this site in Safari.','افتح قائمة المشاركة، اختر إضافة إلى الشاشة الرئيسية ثم إضافة. إن لم يظهر الخيار، افتح الموقع في Safari.'):t('Use your browser menu to install this website as an app or add it to your home screen, if supported.','استخدم قائمة المتصفح لتثبيت الموقع كتطبيق أو إضافته إلى الشاشة الرئيسية، إذا كان الخيار مدعومًا.')}</p><Action tone="primary" onClick={pwa.closeHelp}>{t('Close','إغلاق')}</Action></section></div>}</>;
}

export function MobileDock({pwa,t,user,page,adminArea,authArea,hidden,go,browse,signIn}){
 const ref=useRef(null);
 const [compact,setCompact]=useState(false);
 const [rtl,setRtl]=useState(false);
 useEffect(()=>{
  const sync=()=>setRtl(document.documentElement.dir==='rtl');
  sync();
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['dir']});
  return()=>observer.disconnect();
 },[]);
 const banner=pwa.mobile&&!pwa.installed&&!pwa.dismissed&&(pwa.canPrompt||pwa.ios)&&!authArea&&!adminArea&&!pwa.help;
 const visible=!authArea&&!hidden&&!pwa.keyboard&&!pwa.help&&(banner||!adminArea);
 const items=[
  {value:'home',label:t('Home','الرئيسية'),icon:<Icon name="home" size={24}/>},
  {value:'explore',label:t('Explore','استكشف'),icon:<Icon name="search" size={24}/>},
  {value:'for-you',label:t('For you','فرص لك'),icon:<Icon name="sparkles" size={24}/>},
  {value:'saved',label:t('Saved','المحفوظات'),icon:<Icon name="bookmark" size={24}/>},
  {value:'profile',label:t('Profile','حسابي'),icon:<Icon name="user" size={24}/>}
 ];
 const activeId=page==='workspace-explore'||page==='explore'?'explore':['dashboard','applications','calendar','notifications','settings','help'].includes(page)?'profile':items.some(item=>item.value===page)?page:null;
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
 },[visible,banner,compact]);
 useEffect(()=>{
  setCompact(false);
  if(!visible)return;
  const motionQuery=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if(motionQuery?.matches)return;
  let lastY=Math.max(0,window.scrollY||window.pageYOffset||0);
  let pendingY=lastY,downDistance=0,upDistance=0,raf=0;
  const handleScroll=()=>{
   pendingY=Math.max(0,window.scrollY||window.pageYOffset||0);
   if(raf)return;
   raf=requestAnimationFrame(()=>{
    raf=0;const y=pendingY,delta=y-lastY;lastY=y;
    if(y<=24){downDistance=0;upDistance=0;setCompact(false);return}
    if(delta>0.5){downDistance+=delta;upDistance=0;if(y>=80&&downDistance>=30)setCompact(true)}
    else if(delta<-.5){upDistance+=-delta;downDistance=0;if(upDistance>=18)setCompact(false)}
   });
  };
  window.addEventListener('scroll',handleScroll,{passive:true});
  return()=>{window.removeEventListener('scroll',handleScroll);if(raf)cancelAnimationFrame(raf)};
 },[visible,page]);
 if(!visible)return null;
 const open=id=>id==='explore'?browse():['for-you','saved','profile'].includes(id)&&!user?signIn():go(id);
 return <div className={'mobile-dock'+(compact?' mobile-dock-compact':'')} ref={ref}>
  {banner&&<section className="install-banner"><img src="/pwa/icon-dark-192.png" alt="FORSA"/><div><strong>{t('Stay closer to your next opportunity.','خليك أقرب لفرصتك')}</strong><small>{t('Install FORSA for quicker access.','ثبّت فرصة للوصول السريع إلى فرصك.')}</small><Action tone="primary" className="install-action" onClick={pwa.install}><Icon name="download" size={16}/><span>{t('Install app','تثبيت التطبيق')}</span></Action></div><button className="ghost pwa-close" aria-label={t('Dismiss','إغلاق')} onClick={pwa.dismiss}>×</button></section>}
  {/* Glisse places its selection from the left edge whatever the direction, so Arabic keeps an
      LTR bar with its tabs reversed: Home still sits on the right. */}
  {!adminArea&&<TabBar
   className="forsa-glisse-tabbar"
   aria-label={t('Mobile navigation','التنقل على الهاتف')}
   dir="ltr"
   items={rtl?[...items].reverse():items}
   value={activeId}
   onValueChange={open}
  />}
 </div>
}

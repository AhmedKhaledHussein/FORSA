'use client';
import {useEffect,useRef,useState} from 'react';
import {Icon} from './navigation-ui';
import {detectInstalled} from '../lib/pwa.mjs';
export function usePwa(){
 const [prompt,P]=useState(null),[installed,I]=useState(false),[ios,J]=useState(false),[mobile,M]=useState(false),[offline,O]=useState(false),[waiting,W]=useState(null),[dismissed,D]=useState(true),[help,H]=useState(false),[message,S]=useState(''),[keyboard,K]=useState(false),[updating,U]=useState(false);
 const reload=useRef(false),registration=useRef(null);
 useEffect(()=>{let alive=true;const mq=matchMedia('(max-width: 767px)'),standalone=matchMedia('(display-mode: standalone)');
 const sync=()=>{I(detectInstalled());M(mq.matches);O(!navigator.onLine);const vv=window.visualViewport;K(!!vv&&window.innerHeight-vv.height>140)};
 const install=e=>{e.preventDefault();P(e)};const done=()=>{I(true);P(null);H(false)};const controller=()=>{if(reload.current)location.reload()};
 sync();J(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));try{D(Date.now()<Number(localStorage.getItem('forsa-install-dismissed-until')||0))}catch{D(false)}
 for(const name of ['online','offline','resize'])window.addEventListener(name,sync);window.visualViewport?.addEventListener('resize',sync);mq.addEventListener('change',sync);standalone.addEventListener('change',sync);window.addEventListener('beforeinstallprompt',install);window.addEventListener('appinstalled',done);
 let updateFound;const tracked=new Set();const watch=worker=>{if(!worker||tracked.has(worker))return;tracked.add(worker);worker.addEventListener('statechange',()=>{if(alive&&worker.state==='installed'&&navigator.serviceWorker.controller)W(worker)})};
 if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.addEventListener('controllerchange',controller);navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(reg=>{if(!alive)return;registration.current=reg;if(reg.waiting&&navigator.serviceWorker.controller)W(reg.waiting);updateFound=()=>watch(reg.installing);reg.addEventListener('updatefound',updateFound);watch(reg.installing)}).catch(()=>{if(alive)S('registration-error')})}
 const visibility=()=>{if(document.visibilityState==='visible'){sync();registration.current?.update().catch(()=>{})}};document.addEventListener('visibilitychange',visibility);
 return()=>{alive=false;for(const name of ['online','offline','resize'])window.removeEventListener(name,sync);window.visualViewport?.removeEventListener('resize',sync);mq.removeEventListener('change',sync);standalone.removeEventListener('change',sync);window.removeEventListener('beforeinstallprompt',install);window.removeEventListener('appinstalled',done);navigator.serviceWorker?.removeEventListener('controllerchange',controller);if(updateFound)registration.current?.removeEventListener('updatefound',updateFound);document.removeEventListener('visibilitychange',visibility)}
 },[]);
 async function install(){S('');if(!prompt){H(true);return}try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')S('accepted');else S('dismissed')}catch{H(true)}finally{P(null)}}
 function dismiss(){D(true);try{localStorage.setItem('forsa-install-dismissed-until',String(Date.now()+7*86400000))}catch{}}
 function update(t){if(waiting&&window.confirm(t('Start installing the update now?','هل تريد بدء تثبيت التحديث الآن؟'))){U(true);reload.current=true;waiting.postMessage({type:'ACTIVATE_UPDATE'})}}
 return {installed,ios,mobile,offline,waiting,dismissed,help,message,keyboard,updating,canPrompt:!!prompt,install,dismiss,update,closeHelp:()=>H(false)}
}
export function InstallButton({pwa,t,desktop=false}){if(pwa.installed||desktop&&!pwa.canPrompt)return null;return <button className={'ghost install-trigger '+(desktop?'desktop-install':'')} onClick={pwa.install}><Icon name="download" size={18}/><span>{t('Install app','تثبيت التطبيق')}</span></button>}
export function PwaNotices({pwa,t}){return <>{pwa.offline&&<div className="connection-notice" role="status">{t('Offline — online actions are unavailable.','غير متصل — العمليات التي تحتاج للإنترنت غير متاحة.')}</div>}{pwa.waiting&&<div className="update-notice" role="status"><span>{t('A FORSA update is available.','يتوفر تحديث جديد لتطبيق فرصة.')}</span><button className="secondary" onClick={()=>pwa.update(t)}>{t('Update app','تحديث التطبيق')}</button></div>}{pwa.updating&&<div className="forsa-update-screen" role="dialog" aria-modal="true"><div className="forsa-update-card"><img src="/pwa/icon-dark-192.png" alt="FORSA"/><span className="forsa-update-kicker">FORSA</span><h2>{t('Updating your app','جاري تحديث التطبيق')}</h2><p>{t('Applying the latest version. Keep the app open for a moment.','يتم تطبيق أحدث إصدار. اترك التطبيق مفتوحًا للحظات.')}</p><div className="forsa-update-track"><span/></div><strong>{t('Installing update…','جاري تثبيت التحديث…')}</strong><small>{t('Your account and saved data stay safe.','حسابك وبياناتك المحفوظة بأمان.')}</small></div></div>}{pwa.message==='registration-error'&&<div className="connection-notice" role="status">{t('App installation service unavailable on this page.','خدمة تثبيت التطبيق غير متاحة في هذه الصفحة.')}</div>}{pwa.help&&<div className="pwa-modal-backdrop" onClick={pwa.closeHelp}><section role="dialog" aria-modal="true" aria-label={t('Install FORSA','تثبيت فرصة')} className="pwa-install-dialog" onClick={e=>e.stopPropagation()}><button className="ghost pwa-close" aria-label={t('Close','إغلاق')} onClick={pwa.closeHelp}>×</button><img src="/pwa/icon-dark-192.png" alt="FORSA"/><h2>{t('Install FORSA','تثبيت تطبيق فرصة')}</h2><p>{pwa.ios?t('Open the Share menu, choose Add to Home Screen, then Add. If unavailable, open this site in Safari.','افتح قائمة المشاركة، اختر إضافة إلى الشاشة الرئيسية ثم إضافة. إن لم يظهر الخيار، افتح الموقع في Safari.'):t('Use your browser menu to install this website as an app or add it to your home screen, if supported.','استخدم قائمة المتصفح لتثبيت الموقع كتطبيق أو إضافته إلى الشاشة الرئيسية، إذا كان الخيار مدعومًا.')}</p><button onClick={pwa.closeHelp}>{t('Close','إغلاق')}</button></section></div>}</>}
function MobileDockGlyph({name,active}) {
 if(name==='home'&&active)return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.25 10.55 12 3.35l8.75 7.2v8.4a1.35 1.35 0 0 1-1.35 1.35H4.6a1.35 1.35 0 0 1-1.35-1.35z" fill="currentColor"/><path d="M9.2 20.3v-6.4h5.6v6.4" fill="none" stroke="var(--mobile-glass-cutout)" strokeWidth="1.8" strokeLinejoin="round"/></svg>;
 if(name==='bookmark'&&active)return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5h12v17L12 16l-6 4.5z" fill="currentColor" fillOpacity=".18"/></svg>;
 return <Icon name={name} size={26}/>;
}
export function MobileDock({pwa,t,user,page,adminArea,authArea,hidden,go,browse,signIn}){
 const ref=useRef(null),navRef=useRef(null),frameRef=useRef(0),settleTimerRef=useRef(0);
 const lastActiveIdRef=useRef(undefined),lastIndicatorXRef=useRef(null);
 const [indicator,setIndicator]=useState({x:0,width:0,ready:false,moving:false});
 const [compact,setCompact]=useState(false);
 const dragRef=useRef({pointerId:null,startX:0,startY:0,lastId:null,moved:false,suppressClick:false});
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
   setIndicator({...next,ready:true,moving});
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
 const itemAtPoint=(x,y)=>document.elementFromPoint(x,y)?.closest?.('[data-nav-id]')?.getAttribute('data-nav-id')||null;
 const onDockPointerDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;const id=itemAtPoint(e.clientX,e.clientY);if(!id)return;dragRef.current={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,lastId:id,moved:false,suppressClick:false};try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}};
 const onDockPointerMove=e=>{const d=dragRef.current;if(d.pointerId!==e.pointerId)return;const id=itemAtPoint(e.clientX,e.clientY);if(!id)return;if(Math.abs(e.clientX-d.startX)>7||Math.abs(e.clientY-d.startY)>7)d.moved=true;d.lastId=id;};
 const onDockPointerUp=e=>{
  const d=dragRef.current;
  if(d.pointerId!==e.pointerId)return;
  const id=itemAtPoint(e.clientX,e.clientY)||d.lastId;
  dragRef.current={pointerId:null,startX:0,startY:0,lastId:null,moved:false,suppressClick:!!id};
  if(id){
   if(d.moved)e.preventDefault();
   open(id);
   window.setTimeout(()=>{dragRef.current.suppressClick=false},350);
  }
 };
 const onDockPointerCancel=e=>{
  const d=dragRef.current;
  if(d.pointerId!==e.pointerId)return;
  dragRef.current={pointerId:null,startX:0,startY:0,lastId:null,moved:false,suppressClick:false};
 };
 const onDockClick=id=>{if(dragRef.current.suppressClick){dragRef.current.suppressClick=false;return;}open(id);};
 return <div className="mobile-dock" ref={ref}>
  {banner&&<section className="install-banner"><img src="/pwa/icon-dark-192.png" alt="FORSA"/><div><strong>{t('Stay closer to your next opportunity.','خليك أقرب لفرصتك')}</strong><small>{t('Install FORSA for quicker access.','ثبّت فرصة للوصول السريع إلى فرصك.')}</small><button className="install-action" onClick={pwa.install}><Icon name="download" size={16}/><span>{t('Install app','تثبيت التطبيق')}</span></button></div><button className="ghost pwa-close" aria-label={t('Dismiss','إغلاق')} onClick={pwa.dismiss}>×</button></section>}
  {!adminArea&&<nav ref={navRef} className="mobile-nav" data-compact={compact?'true':'false'} aria-label={t('Mobile navigation','التنقل على الهاتف')} onPointerDown={onDockPointerDown} onPointerMove={onDockPointerMove} onPointerUp={onDockPointerUp} onPointerCancel={onDockPointerCancel}>
   <span className="mobile-nav-indicator" aria-hidden="true" data-ready={indicator.ready?'true':'false'} data-moving={indicator.moving?'true':'false'} style={{left:indicator.x+'px',width:indicator.width+'px'}}/>
   {items.map(([id,icon,label])=>{const active=activeId===id;return <button type="button" key={id} className={'ghost mobile-nav-item '+(active?'mobile-active':'')} data-nav-id={id} data-nav-active={active?'true':'false'} aria-label={label} title={label} aria-current={active?'page':undefined} onClick={()=>onDockClick(id)}><span className="mobile-nav-icon"><MobileDockGlyph name={icon} active={active}/></span><span className="sr-only">{label}</span></button>})}
  </nav>}
 </div>
}

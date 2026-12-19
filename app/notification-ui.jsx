'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from './navigation-ui';
import {getNotificationPanelPosition} from '../lib/notification-position.mjs';
import {notificationRequest,deviceId,platform,supportsPush,enableDevice,revokeDevice,checkPushOwnership,safeDestination,shouldShowNotificationOnboarding} from '../lib/notifications-client.mjs';
const labels={system:['System','النظام'],opportunity:['Opportunities','الفرص'],application:['Applications','التقديمات'],marketing:['Marketing','العروض']};
const categoryName=(t,key)=>t(...(labels[key]||labels.system));
const showDate=(value)=>value?new Date(value).toLocaleString(): '—';
function ErrorMessage({error}){return error?<p className="notification-error" role="alert">{error}</p>:null}
export function useNotificationInbox(db,user){const uid=user?.id||null,owner=useRef(uid),[state,S]=useState({uid:null,items:[],count:0,totalCount:0,loading:false,error:''});owner.current=uid;
 async function refresh(){if(!db||!uid)return;const [rows,unread,total]=await Promise.all([db.from('notifications').select('id,title,body,destination,category,language,created_at,read_at,clicked_at').eq('user_id',uid).is('deleted_at',null).order('created_at',{ascending:false}).limit(100),db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',uid).is('deleted_at',null).is('read_at',null),db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',uid).is('deleted_at',null)]);if(owner.current!==uid)return;if(rows.error||unread.error||total.error){S(v=>({...v,uid,loading:false,error:'Unable to load notifications'}));return}S({uid,items:rows.data||[],count:unread.count||0,totalCount:total.count||0,loading:false,error:''})}
 useEffect(()=>{S({uid,items:[],count:0,totalCount:0,loading:!!uid,error:''});if(!uid||!db)return;refresh();const onFocus=()=>{if(document.visibilityState==='visible')refresh()};window.addEventListener('focus',onFocus);document.addEventListener('visibilitychange',onFocus);const timer=setInterval(onFocus,45000);return()=>{window.removeEventListener('focus',onFocus);document.removeEventListener('visibilitychange',onFocus);clearInterval(timer)}},[uid]);
 async function update(id,kind){if(!uid)return;const now=new Date().toISOString(),values=kind==='delete'?{deleted_at:now}:kind==='click'?{read_at:now,clicked_at:now}:kind==='unread'?{read_at:null}:{read_at:now};let q=db.from('notifications').update(values).eq('user_id',uid).is('deleted_at',null);if(id)q=q.eq('id',id);else if(kind==='read')q=q.is('read_at',null);const r=await q;if(r.error)throw r.error;await refresh()}
 async function incoming(id){if(!uid||!db||!/^[0-9a-f-]{36}$/i.test(id||''))return null;const r=await db.from('notifications').select('id,destination').eq('user_id',uid).eq('id',id).is('deleted_at',null).maybeSingle();if(r.error)throw r.error;if(owner.current!==uid||!r.data)return null;await update(id,'click');return owner.current===uid?safeDestination(r.data.destination):null}
 return {...(state.uid===uid?state:{items:[],count:0,totalCount:0,loading:!!uid,error:''}),refresh,update,incoming};
}
export function useDeviceLifecycle(db,user,pwa,authReady){useEffect(()=>{if(!authReady)return;checkPushOwnership(user?.id||null);if(!db||!user||!pwa.installed)return;try{notificationRequest(db,'install',{device_id:deviceId(),platform:platform(),evidence:'standalone'}).catch(()=>{})}catch{}},[user?.id,pwa.installed,authReady])}
export function useNotificationSettings(db,user){
 const uid=user?.id||null,owner=useRef(uid),[data,D]=useState(null),[prefs,P]=useState(null),[busy,B]=useState(false),[error,E]=useState(''),[notice,N]=useState('');
 owner.current=uid;
 function update(value){D(value);P(value?.prefs||null)}
 async function refresh(){
  if(!db||!uid)return;
  B(true);E('');
  try{const value=await notificationRequest(db,'status');if(owner.current===uid)update(value)}
  catch(e){if(owner.current===uid)E(e.message||'Unable to load notification settings')}
  finally{if(owner.current===uid)B(false)}
 }
 useEffect(()=>{D(null);P(null);E('');N('');if(uid)refresh()},[uid]);
 async function run(fn,done){
  B(true);E('');N('');
  try{const result=await fn();if(result)update(result);N(done)}
  catch(e){E(e.message||'Unable to update notification settings')}
  finally{B(false)}
 }
 return {data,prefs,setPrefs:P,busy,error,notice,refresh,run};
}
export function NotificationOnboarding({db,user,pwa,t}){
 const [view,V]=useState('checking'),[data,D]=useState(null),[busy,B]=useState(false),[error,E]=useState('');
 const dismissKey=useRef('');
 useEffect(()=>{
  let live=true;V('checking');D(null);E('');
  if(!db||!user?.id||!pwa?.installed||!supportsPush()){V('hidden');return}
  let id,permission,key;
  try{id=deviceId();permission=Notification.permission;key='forsa-notification-onboarding:'+user.id+':'+id;dismissKey.current=key;if(sessionStorage.getItem(key)==='dismissed'){V('hidden');return}}catch{V('hidden');return}
  if(permission==='denied'){V('hidden');return}
  notificationRequest(db,'status').then(result=>{
   if(!live)return;
   D(result);
   const registered=!!result.devices?.some(d=>d.device_id===id&&d.origin===window.location.origin&&d.valid);
   const show=shouldShowNotificationOnboarding({installed:pwa.installed,supported:supportsPush(),permission,configured:result.configured===true,deviceRegistered:registered,pushEnabled:result.prefs?.push_enabled===true,dismissed:false});
   V(show?'show':'hidden');
  }).catch(()=>{if(live)V('hidden')});
  return()=>{live=false};
 },[db,user?.id,pwa?.installed]);
 function dismiss(){try{sessionStorage.setItem(dismissKey.current,'dismissed')}catch{}V('hidden')}
 async function enable(){
  B(true);E('');
  try{await enableDevice(db,user,data?.publicKey);V('hidden');try{sessionStorage.setItem(dismissKey.current,'enabled')}catch{}}
  catch(e){E(e.message||t('Unable to enable notifications.','تعذر تفعيل الإشعارات.'));if(typeof Notification!=='undefined'&&Notification.permission==='denied')V('blocked')}
  finally{B(false)}
 }
 if(view!=='show'&&view!=='blocked')return null;
 return <div className="pwa-modal-backdrop notification-permission-backdrop" onClick={dismiss}>
  <section className="pwa-install-dialog notification-permission-dialog" role="dialog" aria-modal="true" aria-labelledby="notification-onboarding-title" onClick={e=>e.stopPropagation()}>
   <button type="button" className="ghost pwa-close" aria-label={t('Close','إغلاق')} onClick={dismiss}>×</button>
   <img src="/pwa/icon-dark-192.png" alt="FORSA"/>
   <span className="eyebrow">{t('STAY IN THE LOOP','خليك على اطلاع')}</span>
   <h2 id="notification-onboarding-title">{view==='blocked'?t('Notifications are blocked','الإشعارات محظورة'):t('Never miss an opportunity','متفوتش فرصتك')}</h2>
   <p>{view==='blocked'?t('Notifications were blocked on this device. Open iPhone Settings → Notifications → FORSA and allow notifications, then return to the app.','تم حظر الإشعارات على هذا الجهاز. افتح إعدادات iPhone ثم الإشعارات ثم فرصة واسمح بالإشعارات، وبعدها ارجع للتطبيق.'):t('Allow FORSA to notify you about relevant opportunities, application updates and important reminders. You can change your preferences anytime.','اسمح لفرصة بتنبيهك بالفرص المناسبة وتحديثات التقديم والتذكيرات المهمة. تقدر تغيّر تفضيلاتك في أي وقت.')}</p>
   {error&&<ErrorMessage error={error}/>}
   {view==='show'?<><button type="button" disabled={busy||!data?.configured} onClick={enable}>{busy?t('Enabling…','جارٍ التفعيل…'):t('Enable notifications','تفعيل الإشعارات')}</button><button type="button" className="secondary" disabled={busy} onClick={dismiss}>{t('Not now','ليس الآن')}</button></>:<button type="button" onClick={dismiss}>{t('Close','إغلاق')}</button>}
  </section>
 </div>
}
function notificationAge(value,arabic){
 const stamp=Date.parse(value);if(!Number.isFinite(stamp))return showDate(value);
 const minutes=Math.max(0,Math.floor((Date.now()-stamp)/60000));
 if(minutes<1)return arabic?'الآن':'Just now';
 if(minutes<60)return arabic?'منذ '+minutes+' دقيقة':minutes+'m ago';
 const hours=Math.floor(minutes/60);
 if(hours<24)return arabic?'منذ '+hours+' ساعة':hours+'h ago';
 const days=Math.floor(hours/24);
 if(days<7)return arabic?'منذ '+days+' يوم':days+'d ago';
 return showDate(value);
}
export function NotificationBell({t,count,items=[],loading=false,error='',refresh,update,navigate,go}){
 const [open,setOpen]=useState(false),[mounted,setMounted]=useState(false),[localError,setLocalError]=useState('');
 const [position,setPosition]=useState({top:0,left:12,width:340,maxHeight:520,above:false,arrowX:0,ready:false});
 const triggerRef=useRef(null),panelRef=useRef(null);
 const arabic=t('Notifications','الإشعارات')==='الإشعارات';
 useEffect(()=>{if(open){setMounted(true);return}if(!mounted)return;const timer=window.setTimeout(()=>setMounted(false),190);return()=>window.clearTimeout(timer)},[open,mounted]);
 useEffect(()=>{
  if(!open)return;
  const outside=event=>{if(triggerRef.current?.contains(event.target)||panelRef.current?.contains(event.target))return;setOpen(false)};
  const keyboard=event=>{if(event.key==='Escape'){setOpen(false);triggerRef.current?.focus()}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);
  if(typeof refresh==='function')refresh();
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard)};
 },[open]);
 useEffect(()=>{
  if(!mounted)return;
  const trigger=triggerRef.current,panel=panelRef.current;
  if(!trigger||!panel)return;
  const measure=()=>{
   const rect=trigger.getBoundingClientRect();
   const next=getNotificationPanelPosition({
    anchor:{top:rect.top,right:rect.right,left:rect.left,width:rect.width,bottom:rect.bottom},
    panelHeight:panel.scrollHeight||420,
    // getBoundingClientRect() and fixed-position top/left share the layout
    // viewport coordinate space. Do not add visualViewport offsets here:
    // doing so separates the popover from its trigger on iOS.
    viewportWidth:window.innerWidth,
    viewportHeight:window.innerHeight,
   });
   const ready={...next,ready:true};
   setPosition(current=>current.ready&&current.top===ready.top&&current.left===ready.left&&current.width===ready.width&&current.maxHeight===ready.maxHeight&&current.above===ready.above&&current.arrowX===ready.arrowX?current:ready);
  };
  measure();const frame=window.requestAnimationFrame(measure);const viewport=window.visualViewport;
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(trigger);observer?.observe(panel);
  window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
  viewport?.addEventListener('resize',measure);viewport?.addEventListener('scroll',measure);
  return()=>{
   window.cancelAnimationFrame(frame);observer?.disconnect();
   window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);
   viewport?.removeEventListener('resize',measure);viewport?.removeEventListener('scroll',measure);
  };
 },[mounted,items,loading,error,localError]);
 function openNotification(item){
  const destination=safeDestination(item.destination);setLocalError('');setOpen(false);
  if(typeof navigate==='function')navigate(destination);
  if(typeof update==='function'){
   try{Promise.resolve(update(item.id,'click')).catch(()=>setLocalError(t('The notification opened, but its read status could not be updated.','تم فتح الإشعار، لكن تعذر تحديث حالة القراءة.')))}
   catch{setLocalError(t('The notification opened, but its read status could not be updated.','تم فتح الإشعار، لكن تعذر تحديث حالة القراءة.'))}
  }
 }
 const panel=mounted&&typeof document!=='undefined'?createPortal(
  <>
   <span aria-hidden="true" className={'notification-bell-panel-pointer '+(position.above?'is-above ':'')+(open?'is-open':'')}
    style={{top:(position.above?position.top+position.maxHeight-6:position.top-6)+'px',left:position.left+position.arrowX+'px',visibility:position.ready?'visible':'hidden'}}/>
  <section id="forsa-notification-bell-panel" ref={panelRef} className={'notification-bell-panel '+(position.above?'is-above ':'')+(open?'is-open':'')}
   style={{top:position.top+'px',left:position.left+'px',width:position.width+'px',maxHeight:position.maxHeight+'px',visibility:position.ready?'visible':'hidden','--notification-arrow-x':position.arrowX+'px'}}
   dir={arabic?'rtl':'ltr'} role="dialog" aria-labelledby="forsa-notification-bell-title">
   <div className="notification-bell-panel__heading">
    <div><strong id="forsa-notification-bell-title">{t('Notifications','الإشعارات')}</strong><small>{t('Your latest updates','أحدث التحديثات')}</small></div>
    <button type="button" className="ghost notification-bell-panel__refresh" onClick={()=>{setLocalError('');if(typeof refresh==='function')refresh()}}>{t('Refresh','تحديث')}</button>
   </div>
   {error&&<ErrorMessage error={error}/>}
   {localError&&<ErrorMessage error={localError}/>}
   {loading&&items.length===0?<p className="notification-bell-panel__empty" role="status">{t('Loading notifications…','جارٍ تحميل الإشعارات…')}</p>
    :items.length===0?<p className="notification-bell-panel__empty">{t('No notifications yet.','لا توجد إشعارات حتى الآن.')}</p>
    :<div className="notification-bell-panel__list">{items.slice(0,3).map(item=><button type="button" key={item.id} className={'notification-bell-panel__item '+(!item.read_at?'is-unread':'')} onClick={()=>openNotification(item)}>
      <span className="notification-bell-panel__icon"><Icon name={item.category==='opportunity'?'graduate':item.category==='application'?'briefcase':'bell'} size={19}/></span>
      <span className="notification-bell-panel__copy">
       <span className="notification-bell-panel__meta"><small>{categoryName(t,item.category)} · {notificationAge(item.created_at,arabic)}</small>{!item.read_at&&<i aria-label={t('Unread','غير مقروء')}/>}</span>
       <strong dir={item.language==='ar'?'rtl':'ltr'}>{item.title}</strong>
       <span dir={item.language==='ar'?'rtl':'ltr'}>{item.body}</span>
      </span>
     </button>)}</div>}
   <button type="button" className="ghost notification-bell-panel__all" onClick={()=>{setOpen(false);if(typeof go==='function')go('notifications')}}>{t('View all notifications','عرض جميع الإشعارات')}</button>
  </section>
  </>,document.body):null;
 return <div className="notification-popover">
  <button ref={triggerRef} type="button" className="ghost notification-bell" aria-label={t('Notifications','الإشعارات')+(count?' '+count:'')} aria-expanded={open} aria-haspopup="dialog" aria-controls="forsa-notification-bell-panel" onClick={()=>{
   if(open){setOpen(false);return}
   setLocalError('');setPosition(current=>({...current,ready:false}));setOpen(true);
  }}><Icon name="bell" size={21}/>{count>0&&<span>{count>99?'99+':count}</span>}</button>
  {panel}
 </div>
}
function NotificationSettingsPanel({db,user,t,pwa,status,view='all'}){
 const {data,prefs,setPrefs,busy,error,notice,refresh,run}=status;
 const devices=Array.isArray(data?.devices)?data.devices:[];
 const showControls=view!=='devices',showPreferences=view!=='devices',showDevices=view!=='preferences';
 const supported=supportsPush(),ios=supported&&platform()==='ios',permission=supported&&typeof Notification!=='undefined'?Notification.permission:'unsupported';
 let local=null,origin='';
 try{local=deviceId();origin=window.location.origin}catch{}
 const current=devices.find(x=>x.device_id===local&&(!origin||x.origin===origin)&&x.valid);
 const title=view==='devices'?t('Connected devices','الأجهزة المتصلة'):view==='preferences'?t('Notification settings','إعدادات التنبيه'):t('Push notifications','إشعارات الجهاز');
 return <section className={'panel notification-settings nc-settings-panel nc-settings-panel--'+view}>
  <div className="notification-section-head nc-settings-heading">
   <div><h2>{title}</h2><p className="muted">{view==='devices'?t('Review devices that can receive FORSA notifications and revoke any device you no longer use.','راجع الأجهزة التي تستقبل إشعارات فرصة وألغِ اشتراك أي جهاز لم تعد تستخدمه.'):t('Control how and when FORSA sends alerts to your registered devices.','تحكم في كيفية وموعد إرسال فرصة للتنبيهات إلى أجهزتك المسجلة.')}</p></div>
   <button type="button" className="ghost" disabled={busy} onClick={refresh}><Icon name="refresh" size={15}/>{t('Refresh','تحديث')}</button>
  </div>
  <ErrorMessage error={error}/>{notice&&<p role="status" className="notification-success">{notice}</p>}
  {showControls&&<>
   {data&&!data.configured&&<p className="notification-warning">{t('Web Push is not configured by the platform yet. Your inbox remains available.','لم تكتمل إعدادات إرسال Push في المنصة بعد. مركز الإشعارات داخل الحساب متاح.')}</p>}
   {!supported&&<p className="notification-warning">{t('This browser does not currently expose Web Push.','المتصفح لا يتيح Web Push حاليًا.')}</p>}
   {ios&&!pwa?.installed&&<p className="notification-warning">{t('On iPhone or iPad, add FORSA to the Home Screen and open it there before enabling push.','على iPhone أو iPad أضف فرصة إلى الشاشة الرئيسية وافتح التطبيق من هناك أولًا.')}</p>}
   {permission==='denied'&&<p className="notification-warning">{t('Permission was denied. You can change it in your device/browser settings.','تم رفض الإذن. يمكنك تغييره من إعدادات الجهاز أو المتصفح.')}</p>}
   <div className="notification-state nc-device-state"><span>{t('Installed app detected','اكتشاف التطبيق المثبت')}: {pwa?.installed?t('Yes','نعم'):t('Not detected','غير مكتشف')}</span><span>{t('Device subscription','اشتراك الجهاز')}: {current?t('Active','نشط'):t('Not registered','غير مسجل')}</span></div>
   <div className="actions nc-device-actions">{current?<button type="button" className="secondary" disabled={busy} onClick={()=>run(()=>revokeDevice(db,user),t('This device was revoked.','تم إلغاء اشتراك الجهاز.'))}>{t('Disable this device','إيقاف هذا الجهاز')}</button>:<button type="button" disabled={busy||!data?.configured||!supported||permission==='denied'||ios&&!pwa?.installed} onClick={()=>run(()=>enableDevice(db,user,data.publicKey),t('Subscription registered.','تم تسجيل اشتراك الجهاز.'))}>{t('Enable notifications','تفعيل الإشعارات')}</button>}</div>
  </>}
  {showPreferences&&prefs&&<form className="notification-preferences nc-preferences-form" onSubmit={e=>{e.preventDefault();run(()=>notificationRequest(db,'preferences',{prefs:{...prefs,quiet_start:prefs.quiet_start?.slice(0,5)||null,quiet_end:prefs.quiet_end?.slice(0,5)||null}}),t('Preferences saved','تم حفظ التفضيلات'))}}>
   <h3>{t('Notification preferences','تفضيلات الإشعارات')}</h3>
   {[[ 'push_enabled','Enable push for registered devices','السماح بإشعارات الأجهزة المسجلة'],['opportunity_alerts','Opportunity alerts','تنبيهات الفرص'],['application_alerts','Application alerts','تحديثات التقديم'],['system_alerts','System alerts','تنبيهات النظام'],['marketing_alerts','Opt in to marketing messages','الموافقة على الرسائل التسويقية'],['deadline_reminders','Deadline reminders','تذكيرات المواعيد']].map(([key,en,ar])=><label className="check" key={key}><input type="checkbox" checked={!!prefs[key]} disabled={key==='push_enabled'&&!devices.some(d=>d.valid)} onChange={e=>setPrefs({...prefs,[key]:e.target.checked})}/>{t(en,ar)}</label>)}
   <div className="notification-reminder-options">{[168,72,24,1].map(h=><label className="check" key={h}><input type="checkbox" checked={(prefs.reminder_hours||[]).includes(h)} onChange={e=>setPrefs({...prefs,reminder_hours:e.target.checked?[...(prefs.reminder_hours||[]),h]:(prefs.reminder_hours||[]).filter(v=>v!==h)})}/>{h===168?t('7 days','7 أيام'):h===72?t('3 days','3 أيام'):h===24?t('24 hours','24 ساعة'):t('1 hour','ساعة واحدة')}</label>)}</div>
   <div className="formgrid nc-quiet-hours">
    <label>{t('Quiet hours start','بداية ساعات الهدوء')}<input type="time" value={prefs.quiet_start?.slice(0,5)||''} onChange={e=>setPrefs({...prefs,quiet_start:e.target.value||null})}/></label>
    <label>{t('Quiet hours end','نهاية ساعات الهدوء')}<input type="time" value={prefs.quiet_end?.slice(0,5)||''} onChange={e=>setPrefs({...prefs,quiet_end:e.target.value||null})}/></label>
    <label>{t('Time zone (IANA)','المنطقة الزمنية')}<input value={prefs.timezone||'UTC'} maxLength={80} onChange={e=>setPrefs({...prefs,timezone:e.target.value})}/></label>
    <button type="button" className="secondary" onClick={()=>setPrefs({...prefs,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone})}>{t('Use device time zone','استخدم توقيت الجهاز')}</button>
   </div>
   <button disabled={busy}>{t('Save preferences','حفظ التفضيلات')}</button>
  </form>}
  {showDevices&&<div className="nc-connected-devices">
   {view==='all'&&<h3>{t('Connected devices','الأجهزة المتصلة')}</h3>}
   {!data&&busy?<p className="muted" role="status">{t('Loading devices…','جارٍ تحميل الأجهزة…')}</p>:!devices.length?<div className="nc-empty-state"><Icon name="system" size={26}/><strong>{t('No registered devices','لا توجد أجهزة مسجلة')}</strong><p>{t('Enable notifications on a device to see it here.','فعّل الإشعارات على أحد أجهزتك ليظهر هنا.')}</p></div>:<div className="nc-device-list">{devices.map(d=><article className="nc-device-row" key={d.id}>
    <span className="nc-device-icon"><Icon name={d.platform==='ios'||d.platform==='android'?'phone':'system'} size={22}/></span>
    <div className="nc-device-copy"><strong>{d.platform==='ios'?'iPhone / iPad':d.platform==='android'?'Android':d.platform==='desktop'?'Desktop':t('Other device','جهاز آخر')}{d.device_id===local?' · '+t('This device','هذا الجهاز'):''}</strong><small>{d.valid?t('Active','نشط'):t('Inactive','غير نشط')} · {t('Last active','آخر نشاط')}: {showDate(d.updated_at)}</small></div>
    <span className={'nc-device-status '+(d.valid?'is-active':'')}>{d.valid?t('Connected','متصل'):t('Inactive','غير نشط')}</span>
    {d.valid&&<button type="button" className="secondary" disabled={busy} onClick={()=>{if(confirm(t('Revoke this device?','إلغاء اشتراك هذا الجهاز؟')))run(()=>revokeDevice(db,user,d.id),t('Device revoked','تم إلغاء الجهاز'))}}>{t('Revoke','إلغاء')}</button>}
   </article>)}</div>}
  </div>}
 </section>;
}
export function NotificationSettings({db,user,t,pwa}){const status=useNotificationSettings(db,user);return <NotificationSettingsPanel db={db} user={user} t={t} pwa={pwa} status={status} view="all"/>}

function notificationDayKey(value){
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return 'unknown';
 return date.getFullYear()+'-'+date.getMonth()+'-'+date.getDate();
}
function notificationDayLabel(value,arabic){
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return arabic?'سابقًا':'Earlier';
 const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime(),day=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime(),difference=Math.round((today-day)/86400000);
 if(difference===0)return arabic?'اليوم':'Today';
 if(difference===1)return arabic?'الأمس':'Yesterday';
 return date.toLocaleDateString(arabic?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'long',year:'numeric'});
}
function notificationDeviceLabel(device,t){
 return device.platform==='ios'?'iPhone / iPad':device.platform==='android'?'Android':device.platform==='desktop'?'Desktop':t('Other device','جهاز آخر');
}
function NotificationDeadlineList({items=[],t,ar,onOpen,compact=false}){
 if(!items.length)return <div className="nc-empty-state"><Icon name="calendar" size={25}/><strong>{t('No upcoming deadlines','لا توجد مواعيد قادمة')}</strong><p>{t('Saved opportunities and application deadlines will appear here.','ستظهر هنا مواعيد الفرص المحفوظة والتقديمات.')}</p></div>;
 return <div className={'nc-deadline-list '+(compact?'is-compact':'')}>{items.map(item=><article className="nc-deadline-row" key={item.id}>
  <span className="nc-deadline-icon"><Icon name="calendar" size={19}/></span>
  <div><strong>{item.title||t('Opportunity deadline','موعد فرصة')}</strong><small>{item.organization||t('Organization not specified','الجهة غير محددة')} · {item.deadline_at?new Intl.DateTimeFormat(ar?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'short',year:'numeric'}).format(new Date(item.deadline_at)):'—'}</small></div>
  {onOpen&&<button type="button" className="ghost" onClick={()=>onOpen(item)}>{t('View','عرض')} <Icon name="external" size={13}/></button>}
 </article>)}</div>;
}
export function NotificationInbox({db,user,t,pwa,inbox,navigate,ar=false,deadlines=[],deadlineRemindersEnabled=true,onOpenDeadline}){
 const [filter,F]=useState('all'),[search,Q]=useState(''),[error,E]=useState(''),[busy,B]=useState(false),[tab,T]=useState('inbox');
 const status=useNotificationSettings(db,user),devices=status.data?.devices||[],activeDevices=devices.filter(device=>device.valid);
 const deadlineItems=Array.isArray(deadlines)?deadlines:[];
 const visibleItems=inbox.items.filter(item=>{
  const matchesFilter=filter==='all'||(filter==='unread'?!item.read_at:item.category===filter);
  const query=search.trim().toLocaleLowerCase();
  const matchesSearch=!query||[item.title,item.body,item.category].some(value=>String(value||'').toLocaleLowerCase().includes(query));
  return matchesFilter&&matchesSearch;
 });
 const groups=[];
 for(const item of visibleItems){const key=notificationDayKey(item.created_at),last=groups[groups.length-1];if(last?.key===key)last.items.push(item);else groups.push({key,label:notificationDayLabel(item.created_at,ar),items:[item]});}
 const totalCount=inbox.totalCount??inbox.items.length;
 const formatCount=value=>new Intl.NumberFormat(ar?'ar-EG-u-nu-latn':'en-US').format(Number(value)||0);
 const tabs=[['inbox','Inbox','صندوق الإشعارات','bell'],['settings','Notification settings','إعدادات التنبيه','sliders'],['devices','Connected devices','الأجهزة المتصلة','system'],['deadlines','Upcoming deadlines','المواعيد القادمة','calendar']];
 async function act(id,kind,path){B(true);E('');try{await inbox.update(id,kind);if(path)navigate(safeDestination(path))}catch(e){E(e.message||t('Unable to update','تعذر التحديث'))}finally{B(false)}}
 async function refreshAll(){await Promise.all([inbox.refresh(),status.refresh()])}
 const renderNotificationList=()=>inbox.loading?<div className="nc-loading" role="status"><Icon name="loader" size={22}/>{t('Loading notifications…','جارٍ تحميل الإشعارات…')}</div>:!visibleItems.length?<div className="nc-empty-state"><Icon name="bell" size={28}/><strong>{t('No notifications here yet','لا توجد إشعارات هنا حاليًا')}</strong><p>{search||filter!=='all'?t('Try another search or filter.','جرّب بحثًا أو تصنيفًا آخر.'):t('New opportunities and important updates will appear here.','ستظهر هنا الفرص الجديدة والتحديثات المهمة.')}</p></div>:<div className="nc-date-groups">{groups.map(group=><section className="nc-date-group" key={group.key}><div className="nc-date-group-heading"><h3>{group.label}</h3><span>{formatCount(group.items.length)}</span></div><div className="nc-notification-list">{group.items.map(item=><article className={'nc-notification-row '+(!item.read_at?'is-unread':'')} key={item.id}>
   <span className="nc-notification-unread" aria-label={!item.read_at?t('Unread','غير مقروء'):undefined}>{!item.read_at&&<i/>}</span>
   <span className="nc-notification-icon"><Icon name={item.category==='opportunity'?'spark':item.category==='application'?'file':item.category==='marketing'?'send':'bell'} size={21}/></span>
   <div className="nc-notification-copy"><div className="nc-notification-meta"><span>{categoryName(t,item.category)}</span><time dateTime={item.created_at}>{notificationAge(item.created_at,ar)}</time></div><h4 dir={item.language==='ar'?'rtl':'ltr'}>{item.title}</h4><p dir={item.language==='ar'?'rtl':'ltr'}>{item.body}</p></div>
   <details className="nc-notification-menu"><summary aria-label={t('Notification actions','إجراءات الإشعار')}><Icon name="more" size={19}/></summary><div role="menu">
    <button type="button" role="menuitem" onClick={()=>act(item.id,'click',item.destination)}>{t('Open','فتح')} <Icon name="external" size={13}/></button>
    <button type="button" role="menuitem" onClick={()=>act(item.id,item.read_at?'unread':'read')}>{item.read_at?t('Mark as unread','تحديد كغير مقروء'):t('Mark as read','تحديد كمقروء')}</button>
    <button type="button" role="menuitem" onClick={()=>act(item.id,'delete')}>{t('Delete','حذف')}</button>
   </div></details>
  </article>)}</div></section>)}</div>;
 return <div className="notification-inbox nc-notification-center">
  <div className="notification-center-heading"><span className="notification-center-heading-icon"><Icon name="bell" size={25}/></span><div><h1>{t('Notification center','مركز الإشعارات')}</h1><p>{t('Follow your notifications and important updates in one place.','تابع جميع التنبيهات والتحديثات المهمة في مكان واحد.')}</p></div></div>
  <div className="nc-center-tabs" role="tablist" aria-label={t('Notification sections','أقسام الإشعارات')}>{tabs.map(([key,en,arLabel,icon])=><button type="button" role="tab" aria-selected={tab===key} className={tab===key?'is-active':''} key={key} onClick={()=>T(key)}><Icon name={icon} size={17}/><span>{t(en,arLabel)}</span>{key==='inbox'&&inbox.count>0&&<b>{formatCount(inbox.count)}</b>}</button>)}</div>
  <div className="nc-center-stats">{[['bell','Total notifications','إجمالي الإشعارات',totalCount],['mail','Unread','غير مقروءة',inbox.count],['system','Connected devices','الأجهزة المتصلة',status.data?activeDevices.length:'—']].map(([icon,en,arLabel,value])=><article className="nc-center-stat" key={icon}><span className="nc-center-stat-icon"><Icon name={icon} size={22}/></span><div><small>{t(en,arLabel)}</small><strong>{typeof value==='number'?formatCount(value):value}</strong></div></article>)}</div>
  {tab==='inbox'&&<>
   <section className="panel nc-inbox-panel">
    <div className="nc-inbox-panel-heading"><div><h2>{t('Inbox','صندوق الإشعارات')} <small>{formatCount(inbox.count)} {t('unread','غير مقروءة')}</small></h2><p>{t('Your latest notifications, organized by date.','أحدث إشعاراتك مرتبة حسب التاريخ.')}</p></div>
     <div className="nc-inbox-actions"><button type="button" className="secondary" disabled={busy||!inbox.count} onClick={()=>act(null,'read')}><Icon name="check-circle" size={15}/>{t('Mark all as read','تحديد الكل كمقروء')}</button><button type="button" className="ghost" disabled={busy||inbox.loading} onClick={refreshAll}><Icon name="refresh" size={15}/>{t('Refresh','تحديث')}</button></div>
    </div>
    <div className="nc-inbox-toolbar"><label className="nc-inbox-search"><Icon name="search" size={17}/><input type="search" value={search} onChange={e=>Q(e.target.value)} placeholder={t('Search notifications…','ابحث في الإشعارات…')}/></label>
     <div className="nc-inbox-filters">{[['all','All','الكل'],['unread','Unread','غير مقروءة'],['opportunity','Opportunities','الفرص'],['application','Applications','التقديمات'],['system','System','النظام'],['marketing','Offers','العروض']].map(([key,en,arLabel])=><button type="button" key={key} className={filter===key?'is-active':''} aria-pressed={filter===key} onClick={()=>F(key)}>{t(en,arLabel)}</button>)}</div>
    </div>
    <ErrorMessage error={error||inbox.error}/>
    {renderNotificationList()}
   </section>
   <div className="nc-summary-grid">
    <section className="panel nc-summary-card"><div className="nc-summary-heading"><h2><Icon name="system" size={18}/>{t('Connected devices','الأجهزة المتصلة')}</h2><button type="button" className="ghost" onClick={()=>T('devices')}>{t('Manage devices','إدارة الأجهزة')} <Icon name="external" size={13}/></button></div>
     {!status.data&&status.busy?<div className="nc-summary-empty">{t('Loading devices…','جارٍ تحميل الأجهزة…')}</div>:!activeDevices.length?<div className="nc-summary-empty"><Icon name="system" size={23}/><strong>{t('No connected devices','لا توجد أجهزة متصلة')}</strong></div>:<div className="nc-summary-device-list">{activeDevices.slice(0,2).map(device=><div className="nc-summary-device" key={device.id}><span className="nc-summary-device-icon"><Icon name={device.platform==='ios'||device.platform==='android'?'phone':'system'} size={18}/></span><div><strong>{notificationDeviceLabel(device,t)}</strong><small>{t('Last active','آخر نشاط')}: {showDate(device.updated_at)}</small></div><i/></div>)}</div>}
    </section>
    <section className="panel nc-summary-card"><div className="nc-summary-heading"><h2><Icon name="calendar" size={18}/>{t('Upcoming deadlines','المواعيد القادمة')}</h2><button type="button" className="ghost" onClick={()=>T('deadlines')}>{t('View all','عرض الكل')} <Icon name="external" size={13}/></button></div>
     {!deadlineRemindersEnabled?<div className="nc-summary-empty"><Icon name="calendar" size={23}/><strong>{t('Deadline reminders are disabled','تذكيرات المواعيد متوقفة')}</strong><button type="button" className="ghost" onClick={()=>T('settings')}>{t('Open settings','فتح الإعدادات')}</button></div>:<NotificationDeadlineList items={deadlineItems.slice(0,3)} t={t} ar={ar} onOpen={onOpenDeadline} compact/>}
    </section>
   </div>
  </>}
  {tab==='settings'&&<NotificationSettingsPanel db={db} user={user} t={t} pwa={pwa} status={status} view="preferences"/>}
  {tab==='devices'&&<NotificationSettingsPanel db={db} user={user} t={t} pwa={pwa} status={status} view="devices"/>}
  {tab==='deadlines'&&<section className="panel nc-full-deadlines"><div className="nc-inbox-panel-heading"><div><h2>{t('Upcoming deadlines','المواعيد القادمة')}</h2><p>{t('Keep track of saved opportunities and application deadlines.','تابع مواعيد الفرص المحفوظة والتقديمات.')}</p></div></div>{!deadlineRemindersEnabled?<div className="nc-empty-state"><Icon name="calendar" size={28}/><strong>{t('Deadline reminders are disabled','تذكيرات المواعيد متوقفة')}</strong><p>{t('Enable deadline reminders in notification settings.','فعّل تذكيرات المواعيد من إعدادات التنبيه.')}</p><button type="button" className="secondary" onClick={()=>T('settings')}>{t('Open settings','فتح الإعدادات')}</button></div>:<NotificationDeadlineList items={deadlineItems} t={t} ar={ar} onOpen={onOpenDeadline}/>}</section>}
 </div>;
}

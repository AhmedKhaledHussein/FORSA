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
export function useNotificationInbox(db,user){const uid=user?.id||null,owner=useRef(uid),[state,S]=useState({uid:null,items:[],count:0,loading:false,error:''});owner.current=uid;
 async function refresh(){if(!db||!uid)return;const [rows,count]=await Promise.all([db.from('notifications').select('id,title,body,destination,category,language,created_at,read_at,clicked_at').eq('user_id',uid).is('deleted_at',null).order('created_at',{ascending:false}).limit(100),db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',uid).is('deleted_at',null).is('read_at',null)]);if(owner.current!==uid)return;if(rows.error||count.error){S(v=>({...v,uid,loading:false,error:'Unable to load notifications'}));return}S({uid,items:rows.data||[],count:count.count||0,loading:false,error:''})}
 useEffect(()=>{S({uid,items:[],count:0,loading:!!uid,error:''});if(!uid||!db)return;refresh();const onFocus=()=>{if(document.visibilityState==='visible')refresh()};window.addEventListener('focus',onFocus);document.addEventListener('visibilitychange',onFocus);const timer=setInterval(onFocus,45000);return()=>{window.removeEventListener('focus',onFocus);document.removeEventListener('visibilitychange',onFocus);clearInterval(timer)}},[uid]);
 async function update(id,kind){if(!uid)return;const now=new Date().toISOString();let q=db.from('notifications').update(kind==='delete'?{deleted_at:now}:kind==='click'?{read_at:now,clicked_at:now}:{read_at:now}).eq('user_id',uid).is('deleted_at',null);if(id)q=q.eq('id',id);else q=q.is('read_at',null);const r=await q;if(r.error)throw r.error;await refresh()}
 async function incoming(id){if(!uid||!db||!/^[0-9a-f-]{36}$/i.test(id||''))return null;const r=await db.from('notifications').select('id,destination').eq('user_id',uid).eq('id',id).is('deleted_at',null).maybeSingle();if(r.error)throw r.error;if(owner.current!==uid||!r.data)return null;await update(id,'click');return owner.current===uid?safeDestination(r.data.destination):null}
 return {...(state.uid===uid?state:{items:[],count:0,loading:!!uid,error:''}),refresh,update,incoming};
}
export function useDeviceLifecycle(db,user,pwa,authReady){useEffect(()=>{if(!authReady)return;checkPushOwnership(user?.id||null);if(!db||!user||!pwa.installed)return;try{notificationRequest(db,'install',{device_id:deviceId(),platform:platform(),evidence:'standalone'}).catch(()=>{})}catch{}},[user?.id,pwa.installed,authReady])}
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
export function NotificationSettings({db,user,t,pwa}){const [data,D]=useState(null),[prefs,P]=useState(null),[busy,B]=useState(false),[error,E]=useState(''),[notice,N]=useState('');const uid=user.id;
 const update=v=>{D(v);P(v.prefs)};async function refresh(){B(true);E('');try{update(await notificationRequest(db,'status'))}catch(e){E(e.message)}finally{B(false)}}
 useEffect(()=>{refresh()},[uid]);
 async function run(fn,done){B(true);E('');N('');try{const result=await fn();if(result)update(result);N(done)}catch(e){E(e.message)}finally{B(false)}}
 const supported=supportsPush(),ios=supported&&platform()==='ios',permission=supported?Notification.permission:'unsupported';let local=null;try{local=deviceId()}catch{}
 const current=data?.devices?.find(x=>x.device_id===local&&x.origin===window.location.origin&&x.valid);
 return <section className="panel notification-settings"><div className="notification-section-head"><div><h2>{t('Push notifications','إشعارات الجهاز')}</h2><p className="muted">{t('Enable notifications on this device only when you are ready. The notification title and message may appear on your lock screen.','فعّل التنبيهات على هذا الجهاز عند رغبتك. قد يظهر عنوان الإشعار ومحتواه على شاشة قفل جهازك.')}</p></div><button className="ghost" disabled={busy} onClick={refresh}>{t('Refresh','تحديث')}</button></div><ErrorMessage error={error}/>{notice&&<p role="status">{notice}</p>}
 {data&&!data.configured&&<p className="notification-warning">{t('Web Push is not configured by the platform yet. Your inbox remains available.','لم تكتمل إعدادات إرسال Push في المنصة بعد. مركز الإشعارات داخل الحساب متاح.')}</p>}
 {!supported&&<p className="notification-warning">{t('This browser does not currently expose Web Push.','المتصفح لا يتيح Web Push حاليًا.')}</p>}
 {ios&&!pwa.installed&&<p className="notification-warning">{t('On iPhone or iPad, add FORSA to the Home Screen and open it there before enabling push.','على iPhone أو iPad أضف فرصة إلى الشاشة الرئيسية وافتح التطبيق من هناك أولًا.')}</p>}
 {permission==='denied'&&<p className="notification-warning">{t('Permission was denied. You can change it in your device/browser settings.','تم رفض الإذن. يمكنك تغييره من إعدادات الجهاز أو المتصفح.')}</p>}
 <div className="notification-state"><span>{t('Installed app detected','اكتشاف التطبيق المثبت')}: {pwa.installed?t('Yes','نعم'):t('Not detected','غير مكتشف')}</span><span>{t('Device subscription','اشتراك الجهاز')}: {current?t('Active','نشط'):t('Not registered','غير مسجل')}</span></div>
 <div className="actions">{current?<button className="secondary" disabled={busy} onClick={()=>run(()=>revokeDevice(db,user),t('This device was revoked.','تم إلغاء اشتراك الجهاز.'))}>{t('Disable this device','إيقاف هذا الجهاز')}</button>:<button disabled={busy||!data?.configured||!supported||permission==='denied'||ios&&!pwa.installed} onClick={()=>run(()=>enableDevice(db,user,data.publicKey),t('Subscription registered.','تم تسجيل اشتراك الجهاز.'))}>{t('Enable notifications','تفعيل الإشعارات')}</button>}</div>
 {prefs&&<form className="notification-preferences" onSubmit={e=>{e.preventDefault();run(()=>notificationRequest(db,'preferences',{prefs:{...prefs,quiet_start:prefs.quiet_start?.slice(0,5)||null,quiet_end:prefs.quiet_end?.slice(0,5)||null}}),t('Preferences saved','تم حفظ التفضيلات'))}}><h3>{t('Notification preferences','تفضيلات الإشعارات')}</h3>
 {[[ 'push_enabled','Enable push for registered devices','السماح بإشعارات الأجهزة المسجلة'],['opportunity_alerts','Opportunity alerts','تنبيهات الفرص'],['application_alerts','Application alerts','تحديثات التقديم'],['system_alerts','System alerts','تنبيهات النظام'],['marketing_alerts','Opt in to marketing messages','الموافقة على الرسائل التسويقية'],['deadline_reminders','Deadline reminders','تذكيرات المواعيد']].map(([k,en,ar])=><label className="check" key={k}><input type="checkbox" checked={!!prefs[k]} disabled={k==='push_enabled'&&!data.devices.some(d=>d.valid)} onChange={e=>P({...prefs,[k]:e.target.checked})}/>{t(en,ar)}</label>)}
 <div className="notification-reminder-options">{[168,72,24,1].map(h=><label className="check" key={h}><input type="checkbox" checked={(prefs.reminder_hours||[]).includes(h)} onChange={e=>P({...prefs,reminder_hours:e.target.checked?[...(prefs.reminder_hours||[]),h]:(prefs.reminder_hours||[]).filter(v=>v!==h)})}/>{h===168?t('7 days','7 أيام'):h===72?t('3 days','3 أيام'):h===24?t('24 hours','24 ساعة'):t('1 hour','ساعة واحدة')}</label>)}</div>
 <div className="formgrid"><label>{t('Quiet hours start','بداية ساعات الهدوء')}<input type="time" value={prefs.quiet_start?.slice(0,5)||''} onChange={e=>P({...prefs,quiet_start:e.target.value||null})}/></label><label>{t('Quiet hours end','نهاية ساعات الهدوء')}<input type="time" value={prefs.quiet_end?.slice(0,5)||''} onChange={e=>P({...prefs,quiet_end:e.target.value||null})}/></label><label>{t('Time zone (IANA)','المنطقة الزمنية')}<input value={prefs.timezone||'UTC'} maxLength={80} onChange={e=>P({...prefs,timezone:e.target.value})}/></label><button type="button" className="secondary" onClick={()=>P({...prefs,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone})}>{t('Use device time zone','استخدم توقيت الجهاز')}</button></div><button disabled={busy}>{t('Save preferences','حفظ التفضيلات')}</button></form>}
 <h3>{t('Connected devices','الأجهزة المتصلة')}</h3>{!data?.devices?.length?<p className="muted">{t('No registered devices.','لا توجد أجهزة مسجلة.')}</p>:<div className="notification-device-list">{data.devices.map(d=><div key={d.id}><div><strong>{d.platform==='ios'?'iPhone / iPad':d.platform==='android'?'Android':d.platform==='desktop'?'Desktop':t('Other device','جهاز آخر')}{d.device_id===local?' · '+t('This device','هذا الجهاز'):''}</strong><small>{d.valid?t('Registered','مسجل'):t('Inactive','غير نشط')} · {showDate(d.updated_at)}</small></div>{d.valid&&<button className="secondary" disabled={busy} onClick={()=>{if(confirm(t('Revoke this device?','إلغاء اشتراك هذا الجهاز؟')))run(()=>revokeDevice(db,user,d.id),t('Device revoked','تم إلغاء الجهاز'))}}>{t('Revoke','إلغاء')}</button>}</div>)}</div>}
 </section>
}
export function NotificationInbox({db,user,t,pwa,inbox,navigate}){const [filter,F]=useState('all'),[error,E]=useState(''),[busy,B]=useState(false);const items=inbox.items.filter(x=>filter==='all'||filter==='unread'&&!x.read_at||x.category===filter);
 async function act(id,kind,path){B(true);E('');try{await inbox.update(id,kind);if(path)navigate(safeDestination(path))}catch(e){E(e.message||t('Unable to update','تعذر التحديث'))}finally{B(false)}}
 return <div className="notification-inbox"><div className="pagehead"><h1>{t('Notification Center','مركز الإشعارات')}</h1><p>{t('Manage your alerts and connected devices.','تابع تنبيهاتك وتحكم في الأجهزة المتصلة.')}</p></div><section className="panel"><div className="notification-section-head"><h2>{t('Inbox','صندوق الإشعارات')} <small>({inbox.count} {t('unread','غير مقروء')})</small></h2><div className="actions"><button className="secondary" disabled={busy||!inbox.count} onClick={()=>act(null,'read')}>{t('Mark all read','تحديد الكل كمقروء')}</button><button className="ghost" onClick={inbox.refresh}>{t('Refresh','تحديث')}</button></div></div><div className="notification-filters">{[['all','All','الكل'],['unread','Unread','غير مقروء'],['opportunity','Opportunities','الفرص'],['application','Applications','التقديمات'],['system','System','النظام'],['marketing','Marketing','العروض']].map(([k,en,ar])=><button className={'secondary '+(filter===k?'notification-filter-active':'')} key={k} aria-pressed={filter===k} onClick={()=>F(k)}>{t(en,ar)}</button>)}</div><ErrorMessage error={error||inbox.error}/>{inbox.loading?<p role="status">{t('Loading notifications…','جارٍ تحميل الإشعارات…')}</p>:items.length===0?<div className="empty"><Icon name="bell" size={32}/><h3>{t('No notifications here yet','لا توجد إشعارات هنا حاليًا')}</h3></div>:<div className="notification-list">{items.map(n=><article key={n.id} className={!n.read_at?'unread-notification':''}><span className="notification-type-icon"><Icon name={n.category==='opportunity'?'graduate':n.category==='application'?'briefcase':'bell'} size={22}/></span><div><small>{categoryName(t,n.category)} · {showDate(n.created_at)}</small><h3 dir={n.language==='ar'?'rtl':'ltr'}>{n.title}</h3><p dir={n.language==='ar'?'rtl':'ltr'}>{n.body}</p><div className="actions"><button className="ghost" disabled={busy} onClick={()=>act(n.id,'click',n.destination)}>{t('Open','فتح')} <Icon name="external" size={13}/></button>{!n.read_at&&<button className="ghost" disabled={busy} onClick={()=>act(n.id,'read')}>{t('Mark as read','تحديد كمقروء')}</button>}<button className="ghost" disabled={busy} onClick={()=>act(n.id,'delete')}>{t('Delete','حذف')}</button></div></div></article>)}</div>}</section><NotificationSettings key={user.id} db={db} user={user} t={t} pwa={pwa}/></div>
}

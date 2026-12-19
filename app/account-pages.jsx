'use client';
import {useMemo,useState} from 'react';
import {SegmentedControl} from 'glisse';
import {AdminIcon} from './admin-icon';
import {Action,ArrowIcon,SwitchRow} from './glass-ui';
import {GlassSelect} from './glass-menu';

// The signed-in visitor's own pages: applications, deadlines, settings and help.

const STAGES=[
 ['interested','Interested','مهتم','info'],
 ['preparing','Preparing','أجهّز الطلب','info'],
 ['applied','Applied','تم التقديم','active'],
 ['interview','Interview','مقابلة','active'],
 ['accepted','Accepted','مقبول','good'],
 ['rejected','Not selected','لم يتم القبول','bad'],
 ['withdrawn','Withdrawn','انسحبت','muted'],
];
const DAY=86400000;
const startOfDay=value=>{const d=new Date(value);d.setHours(0,0,0,0);return d.getTime()};
const daysUntil=value=>Math.round((startOfDay(value)-startOfDay(Date.now()))/DAY);

export function remainingLabel(value,t){
 const days=daysUntil(value);
 if(days<0)return t('Closed','انتهى');
 if(days===0)return t('Closes today','ينتهي اليوم');
 if(days===1)return t('1 day left','باقي يوم واحد');
 if(days===2)return t('2 days left','باقي يومان');
 return days<=10?t(days+' days left','باقي '+days+' أيام'):t(days+' days left','باقي '+days+' يومًا');
}
function Remaining({value,t}){
 const days=daysUntil(value);
 return <span className={'acc-remaining '+(days<=3?'is-urgent':days<=14?'is-soon':'')}><AdminIcon name="clock" size={14}/>{remainingLabel(value,t)}</span>;
}

export function AccountEmpty({icon,title,description,action,onAction}){
 return <div className="acc-empty"><span className="acc-empty-icon"><AdminIcon name={icon} size={26}/></span><h3>{title}</h3><p>{description}</p>{action&&<Action tone="primary" onClick={onAction}>{action}<ArrowIcon size={16}/></Action>}</div>;
}

// Glisse lays its selection out from the left in every language, so Arabic gets the same
// left-to-right control with its options reversed.
function Choice({label,value,options,onChange,ar}){
 return <div className="acc-choice"><span>{label}</span><SegmentedControl dir="ltr" aria-label={label} value={value} onValueChange={onChange} items={ar?[...options].reverse():options}/></div>;
}

export function AccountStats({items,go}){
 return <div className="acc-stats">{items.map(([page,icon,label,value,progress])=><button type="button" className="ghost acc-stat" key={page} onClick={()=>go(page)}>
  <span className="acc-stat-icon"><AdminIcon name={icon} size={20}/></span><span className="acc-stat-label">{label}</span><strong>{value}</strong>
  {progress!==undefined&&<span className="acc-bar" aria-hidden="true"><i style={{width:progress+'%'}}/></span>}
 </button>)}</div>;
}

export function ApplicationsPage({apps,ops,notes,setNotes,busy,onStatus,onSaveNotes,onOpen,go,t,ar}){
 const [filter,setFilter]=useState('all');
 const name=stage=>{const found=STAGES.find(s=>s[0]===stage);return found?t(found[1],found[2]):stage};
 const day=value=>new Date(value).toLocaleDateString(ar?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'long',year:'numeric'});
 const used=STAGES.filter(([key])=>apps.some(a=>a.status===key));
 const shown=filter==='all'||!used.some(([key])=>key===filter)?apps:apps.filter(a=>a.status===filter);
 return <><div className="pagehead"><h1>{t('Application tracker','متابعة التقديمات')}</h1><p>{t('Keep every application, its stage and your notes together. You apply on the official website.','كل تقديماتك ومراحلها وملاحظاتك في مكان واحد. التقديم نفسه يتم على الموقع الرسمي.')}</p></div>
 {!apps.length?<AccountEmpty icon="file" title={t('No applications tracked yet','لم تبدأ متابعة أي تقديم بعد')} description={t('Open an opportunity and choose "Track application" to follow it here.','افتح أي فرصة واختر «متابعة التقديم» لتظهر هنا.')} action={t('Explore opportunities','استكشف الفرص')} onAction={()=>go('explore')}/>:<>
  {used.length>1&&<div className="explore-chips acc-filters" role="group" aria-label={t('Filter by stage','تصفية حسب المرحلة')}>{[['all',t('All','الكل'),apps.length],...used.map(([key])=>[key,name(key),apps.filter(a=>a.status===key).length])].map(([key,label,count])=><Action key={key} className="fx-chip" tone={filter===key?'primary':'glass'} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label} <bdi>{count}</bdi></Action>)}</div>}
  <div className="acc-list">{shown.map(a=>{const o=ops.find(x=>x.id===a.opportunity_id),stage=STAGES.find(s=>s[0]===a.status),text=notes[a.opportunity_id]??a.notes??'',changed=text!==(a.notes??'');return <article className="panel acc-application" key={a.opportunity_id}>
   <div className="acc-application-head"><div className="acc-application-title"><h2>{o?.title||t('Unavailable opportunity','فرصة غير متاحة')}</h2>{o?.organization&&<p>{o.organization}</p>}</div><span className={'acc-stage is-'+(stage?.[3]||'info')}>{name(a.status)}</span></div>
   <div className="acc-application-meta">{o?.deadline_at&&<Remaining value={o.deadline_at} t={t}/>}<span>{t('Updated','آخر تحديث')}: {day(a.updated_at)}</span></div>
   <div className="acc-application-fields"><label>{t('Stage','المرحلة')}<GlassSelect value={a.status} onChange={e=>onStatus(a,e.target.value)}>{STAGES.map(([key])=><option key={key} value={key}>{name(key)}</option>)}</GlassSelect></label>
    <label>{t('Notes','ملاحظاتك')}<textarea rows={2} maxLength={5000} placeholder={t('Documents, contacts, next steps…','المستندات، جهات التواصل، الخطوة القادمة…')} value={text} onChange={e=>setNotes(v=>({...v,[a.opportunity_id]:e.target.value}))}/></label></div>
   <div className="actions">{o&&<Action onClick={()=>onOpen(o)}>{t('View opportunity','عرض الفرصة')}</Action>}{changed&&<Action tone="primary" disabled={busy} onClick={()=>onSaveNotes(a)}>{t('Save notes','حفظ الملاحظات')}</Action>}</div>
  </article>})}</div></>}
 </>;
}

export function DeadlinesPage({items,tracked,onOpen,go,t,ar}){
 const locale=ar?'ar-EG-u-nu-latn':'en-GB';
 const months=useMemo(()=>{const map=new Map();for(const o of items){const d=new Date(o.deadline_at),key=d.getFullYear()+'-'+d.getMonth();if(!map.has(key))map.set(key,[]);map.get(key).push(o)}return [...map.values()]},[items]);
 return <><div className="pagehead"><h1>{t('Upcoming deadlines','المواعيد القادمة')}</h1><p>{t('Official closing dates for the opportunities you saved or track.','مواعيد الإغلاق الرسمية للفرص التي حفظتها أو تتابعها.')}</p></div>
 {!items.length?<AccountEmpty icon="calendar" title={t('No upcoming deadlines','لا توجد مواعيد قادمة')} description={t('Save an opportunity and its deadline will appear here in order.','احفظ أي فرصة وسيظهر موعدها هنا مرتبًا حسب الأقرب.')} action={t('Explore opportunities','استكشف الفرص')} onAction={()=>go('explore')}/>:
 months.map(list=><section className="acc-month" key={list[0].deadline_at}><h2>{new Date(list[0].deadline_at).toLocaleDateString(locale,{month:'long',year:'numeric'})}</h2><div className="acc-list">{list.map(o=>{const d=new Date(o.deadline_at);return <button type="button" className="ghost acc-deadline" key={o.id} onClick={()=>onOpen(o)}>
  <span className="acc-date"><b>{d.getDate()}</b><small>{d.toLocaleDateString(locale,{weekday:'short'})}</small></span>
  <span className="acc-deadline-copy"><strong>{o.title}</strong><small>{o.organization}{tracked(o.id)?' · '+t('Tracking','تتابعها'):''}</small></span>
  <Remaining value={o.deadline_at} t={t}/>
 </button>})}</div></section>)}
 </>;
}

export function SettingsPage({ar,setArabic,appearance,onAppearance,prefs,setPrefs,onSave,busy,onPassword,install,notifications,email,t}){
 return <><div className="pagehead"><h1>{t('Settings','الإعدادات')}</h1><p>{t('Language, appearance, reminders and account security.','اللغة والمظهر والتذكيرات وأمان الحساب.')}</p></div>
 <div className="acc-settings">
  <form className="panel acc-card" onSubmit={onSave}><h2><AdminIcon name="sliders" size={19}/>{t('Preferences','التفضيلات')}</h2>
   <Choice ar={ar} label={t('Language','اللغة')} value={ar?'ar':'en'} onChange={value=>setArabic(value==='ar')} options={[{value:'ar',label:'العربية'},{value:'en',label:'English'}]}/>
   <Choice ar={ar} label={t('Appearance','المظهر')} value={appearance} onChange={onAppearance} options={[{value:'system',label:t('System','تلقائي')},{value:'light',label:t('Light','فاتح')},{value:'dark',label:t('Dark','داكن')}]}/>
   <SwitchRow checked={prefs.deadline_reminders} onChange={deadline_reminders=>setPrefs({...prefs,deadline_reminders})}>{t('Show deadline reminders in workspace','عرض تنبيهات المواعيد داخل المساحة')}</SwitchRow>
   <Action tone="primary" type="submit" disabled={busy}>{t('Save settings','حفظ الإعدادات')}</Action>
  </form>
  <section className="panel acc-card"><h2><AdminIcon name="shield" size={19}/>{t('Account & security','الحساب والأمان')}</h2>
   <div className="acc-row"><span><small>{t('Email','البريد الإلكتروني')}</small><b dir="ltr">{email}</b></span></div>
   <div className="acc-row"><span><small>{t('Password','كلمة المرور')}</small><b>{t('We email you a secure link','نرسل لك رابطًا آمنًا على بريدك')}</b></span><Action onClick={onPassword}>{t('Change','تغيير')}</Action></div>
   {install}
  </section>
 </div>{notifications}</>;
}

export function HelpPage({go,t}){
 const questions=[
  [t('How do I apply?','كيف أقدم؟'),t('Open the opportunity and follow its official link. FORSA never submits on your behalf.','افتح الفرصة واتبع الرابط الرسمي. لا تقدّم فرصة نيابةً عنك.')],
  [t('Is matching an acceptance guarantee?','هل التطابق يضمن القبول؟'),t('No. The organization makes the decision.','لا، الجهة المعلنة هي التي تتخذ القرار.')],
  [t('How can I track applications?','كيف أتابع طلباتي؟'),t('Sign in, open an opportunity and choose "Track application". It then appears in your tracker.','سجّل الدخول وافتح الفرصة ثم اختر «متابعة التقديم»، وستظهر في صفحة التقديمات.')],
 ];
 return <div className="acc-help"><div className="pagehead"><h1>{t('Frequently asked questions','الأسئلة الشائعة')}</h1></div>
  <div className="acc-faq">{questions.map(([q,a],i)=><details key={q} open={i===0}><summary>{q}<AdminIcon name="chevron-down" size={18}/></summary><p>{a}</p></details>)}</div>
  <section className="panel acc-support"><span className="acc-empty-icon"><AdminIcon name="headset" size={24}/></span><div><h2>{t('Still need help?','ما زلت تحتاج مساعدة؟')}</h2><p>{t('Send us your question and we will get back to you.','أرسل سؤالك وسنعود إليك.')}</p></div><Action tone="primary" onClick={()=>go('contact')}>{t('Contact support','تواصل مع الدعم')}</Action></section>
 </div>;
}

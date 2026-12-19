'use client';
import {AdminIcon} from './admin-icon';
import {remainingLabel} from './account-pages';
import {Action,ArrowIcon,BackIcon,BookmarkIcon,GlassRail,ShareIcon} from './glass-ui';
import {OpportunityCard} from './opportunity-card';

// One page for every kind of listing. Sections appear only when the listing has something to
// put in them, so a short course and a detailed scholarship both read as finished pages.

const RULE_LABELS={
 'duration':['المدة','clock'],'start':['البداية','calendar'],'start date':['البداية','calendar'],'period':['الفترة','calendar'],'program period':['فترة البرنامج','calendar'],'event period':['فترة الفعالية','calendar'],
 'cost':['التكلفة','tags'],'fees':['الرسوم','tags'],'funding':['التمويل','tags'],'salary':['الراتب','tags'],'benefits':['المزايا','spark'],'mode':['طريقة الحضور','globe'],'modes':['طريقة الحضور','globe'],'format':['الشكل','globe'],'study mode':['نظام الدراسة','globe'],'type':['النوع','briefcase'],
 'schedule':['المواعيد','clock'],'time commitment':['الوقت المطلوب','clock'],'location':['المكان','map-pin'],'provider':['مقدّم المحتوى','building'],'topics':['المحاور','list'],'tracks':['المسارات','list'],'prerequisites':['المتطلبات السابقة','check-circle'],'experience':['الخبرة','briefcase'],'languages':['اللغات','language'],
 'deadline':['آخر موعد','calendar'],'team size':['حجم الفريق','users'],'edition':['النسخة','medal'],'prizes':['الجوائز','trophy'],'posted':['تاريخ النشر','calendar'],'registration opens':['فتح التسجيل','calendar'],'registration closes':['إغلاق التسجيل','calendar'],'registration deadline':['آخر موعد للتسجيل','calendar'],'registration window':['فترة التسجيل','calendar'],'priority deadlines':['مواعيد الأولوية','calendar'],'certificate':['الشهادة','medal'],
};
const APPLY=/how to apply|application steps|required documents|documents|application method/i;
const APPLY_LABELS={'how to apply':'طريقة التقديم','application steps':'خطوات التقديم','required documents':'المستندات المطلوبة','documents':'المستندات المطلوبة','application method':'طريقة التقديم'};
const CHECK_LABELS={country:'الدولة',education:'المؤهل',education_level:'المؤهل',major:'التخصص',languages:'اللغات',skills:'المهارات',experience_years:'سنوات الخبرة',graduation_year:'سنة التخرج',user_type:'الحالة'};
const SCORES=[['academic','Academic fit','التوافق التعليمي'],['eligibility','Eligibility','معايير الأهلية'],['skills','Skills','المهارات'],['language','Languages','اللغات'],['experience','Experience','الخبرات'],['preferences','Preferences','تفضيلاتك']];
const split=(text,pattern)=>String(text||'').split(pattern).map(part=>part.trim().replace(/[.،؛;]+$/,'')).filter(Boolean);
// Sentences and semicolon lists become points; an abbreviation such as "U.S." stays whole.
const points=text=>split(text,/;|؛|\n|(?<=[\p{L}\p{N})]{2})\.\s+(?=[\p{Lu}\p{Script=Arabic}])/u);
const host=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}};

function Chips({items}){return <div className="od-chips">{items.map(item=><span key={item}>{item}</span>)}</div>}
function Section({icon,title,children}){return <section className="od-section"><h2><AdminIcon name={icon} size={20}/>{title}</h2>{children}</section>}

function Match({result,t,onProfile}){
 const rows=SCORES.filter(([key])=>result.breakdown[key]!==null&&result.breakdown[key]!==undefined),score=result.score;
 return <section className="od-card od-match"><div className="od-match-head"><div className="od-ring" style={{'--score':score??0}}><b>{score??'—'}</b></div><div><h2>{t('How well it fits you','مدى ملاءمتها لك')}</h2><p>{score===null?(result.status==='Ineligible'?t('One of the conditions does not match your profile.','أحد الشروط لا يطابق بيانات ملفك.'):t('Complete your profile to see a score.','أكمل ملفك لتظهر درجة الملاءمة.')):t('Calculated from your profile, not a chance of acceptance.','محسوبة من بيانات ملفك، وليست احتمال قبول.')}</p></div></div>
  {rows.length>0&&<div className="od-bars">{rows.map(([key,en,ar])=><div key={key}><span>{t(en,ar)}</span><b>{Math.round(result.breakdown[key])}%</b><i><em style={{width:Math.max(0,Math.min(100,result.breakdown[key]))+'%'}}/></i></div>)}</div>}
  {result.checks.length>0&&<ul className="od-checks">{result.checks.map((check,i)=><li key={i} className={'is-'+check.state}><AdminIcon name={check.state==='met'?'check-circle':check.state==='unmet'?'alert':'info'} size={17}/><span>{t(check.label,CHECK_LABELS[String(check.label).toLowerCase()]||check.label)}: <bdi>{String(check.expected)}</bdi></span></li>)}</ul>}
  <Action onClick={onProfile}>{t('Update my profile','تحديث ملفي')}</Action>
 </section>;
}

export function DetailSkeleton(){return <div className="od" aria-busy="true"><div className="od-hero od-skeleton"/><div className="od-layout"><div className="od-main"><div className="od-section od-skeleton"/><div className="od-section od-skeleton"/></div><div className="od-side"><div className="od-card od-skeleton"/></div></div></div>}

export default function OpportunityDetail({o,ar,t,category,day,images,saved,tracked,match,related,cardProps,onBack,onCategory,onSave,onShare,onTrack,onProfile,onOrganization}){
 const gallery=images(o),source=host(o.official_url);
 const rules=(Array.isArray(o.eligibility_rules)?o.eligibility_rules:[]).filter(rule=>rule&&typeof rule.label==='string'&&rule.value).map(rule=>({...rule,key:rule.label.trim().toLowerCase(),value:String(rule.value)}));
 const apply=rules.filter(rule=>APPLY.test(rule.label)),facts=rules.filter(rule=>!APPLY.test(rule.label)&&rule.value.length<=48),more=rules.filter(rule=>!APPLY.test(rule.label)&&rule.value.length>48);
 const label=rule=>t(rule.label,RULE_LABELS[rule.key]?.[0]||rule.label);
 const price=o.course_price_status==='free'?t('Free','مجاني'):o.course_price_status==='paid'&&o.course_price_amount?new Intl.NumberFormat(ar?'ar-EG-u-nu-latn':'en-US',{maximumFractionDigits:2}).format(Number(o.course_price_amount))+' '+(o.course_price_currency||'EGP'):'';
 const tiles=[
  ['calendar',o.category==='event'?t('Event date','موعد الفعالية'):t('Deadline','آخر موعد'),o.deadline_at?day(o.deadline_at):t('Not announced','غير معلن')],
  ['map-pin',t('Location','الموقع'),o.country],
  price&&!facts.some(f=>f.key==='cost')&&['tags',t('Cost','التكلفة'),price],
  o.required_country&&['globe',t('Open to','متاحة لـ'),o.required_country],
  o.required_education&&['graduation',t('Education','المؤهل'),o.required_education],
  o.minimum_experience_years!=null&&o.minimum_experience_years!==''&&['briefcase',t('Experience','الخبرة'),o.minimum_experience_years+' '+t('years','سنوات')],
  ...facts.map(rule=>[RULE_LABELS[rule.key]?.[1]||'info',label(rule),rule.value]),
 ].filter(tile=>tile&&tile[2]);
 const conditions=points(o.eligibility),skills=split(o.required_skills,/[,;،؛]/),majors=split(o.required_major,/[,;،؛]|\s\/\s/),languages=split(o.required_languages,/[,;،؛]|\s\/\s/);
 const applyLink=<a className="button od-apply" href={o.official_url} target="_blank" rel="noopener noreferrer">{t('Apply on the official site','قدّم من الموقع الرسمي')}<AdminIcon name="external" size={17}/></a>;
 const urgency=o.deadline_at?Math.round((Date.parse(o.deadline_at)-Date.now())/864e5):null;
 return <article className="od">
  <nav className="od-crumbs" aria-label={t('Breadcrumb','مسار الصفحة')}><Action icon={<BackIcon size={17}/>} onClick={onBack}>{t('Opportunities','الفرص')}</Action><button type="button" className="ghost" onClick={onCategory}>{category}</button></nav>
  <header className="od-hero">
   <img className="od-cover" src={o.share_image_url||gallery[0]} alt="" data-fallback="0" onError={e=>{const el=e.currentTarget,next=Number(el.dataset.fallback)+1;if(next<gallery.length){el.dataset.fallback=String(next);el.src=gallery[next]}else el.hidden=true}}/>
   <div className="od-hero-copy"><span className="od-tag">{category}</span><h1>{o.title}</h1>
    <button type="button" className="ghost od-org" onClick={onOrganization}><span className="od-logo"><span>{(o.organization||'F').trim().charAt(0).toUpperCase()}</span>{o.organization_logo_url&&<img src={o.organization_logo_url} alt="" onError={e=>{e.currentTarget.hidden=true}}/>}</span><span>{o.organization}</span></button></div>
  </header>
  <div className="od-layout">
   <div className="od-main">
    <dl className="od-tiles">{tiles.map(([icon,name,value])=><div key={name+value}><dt><AdminIcon name={icon} size={18}/>{name}</dt><dd>{value}</dd></div>)}</dl>
    <Section icon="info" title={t('About this opportunity','عن هذه الفرصة')}><p>{o.summary}</p></Section>
    <Section icon="check-circle" title={t('Who can apply','من يمكنه التقديم')}>{conditions.length>1?<ul className="od-points">{conditions.map(item=><li key={item}><AdminIcon name="check" size={17}/><span>{item}</span></li>)}</ul>:<p>{o.eligibility||t('Check the official source for the full requirements.','راجع المصدر الرسمي للاطلاع على الشروط كاملة.')}</p>}</Section>
    {(skills.length>0||majors.length>0||languages.length>0)&&<Section icon="spark" title={t('What they are looking for','المطلوب في المتقدم')}><div className="od-groups">{[[t('Skills','المهارات'),skills],[t('Majors','التخصصات'),majors],[t('Languages','اللغات'),languages]].filter(([,items])=>items.length).map(([name,items])=><div key={name}><h3>{name}</h3><Chips items={items}/></div>)}</div></Section>}
    {more.length>0&&<Section icon="list" title={t('More details','تفاصيل إضافية')}><dl className="od-more">{more.map(rule=><div key={rule.key+rule.value}><dt>{label(rule)}</dt><dd>{rule.value}</dd></div>)}</dl></Section>}
    <Section icon="rocket" title={t('How to apply','طريقة التقديم')}>{apply.length>0&&<dl className="od-more">{apply.map(rule=><div key={rule.key}><dt>{t(rule.label,APPLY_LABELS[rule.key]||rule.label)}</dt><dd>{rule.value}</dd></div>)}</dl>}
     <ol className="od-steps"><li><b>{t('Check the conditions','راجع الشروط')}</b><span>{t('Make sure you meet them and prepare your documents.','تأكد من مطابقتها وجهّز مستنداتك.')}</span></li><li><b>{t('Apply on the official site','قدّم من الموقع الرسمي')}</b><span>{source?t('You will be taken to '+source,'سننقلك إلى '+source):t('FORSA never submits on your behalf.','لا تقدّم فرصة نيابةً عنك.')}</span></li><li><b>{t('Track it here','تابع تقديمك هنا')}</b><span>{t('Save your stage and notes in your account.','احفظ المرحلة وملاحظاتك في حسابك.')}</span></li></ol></Section>
   </div>
   <aside className="od-side">
    <section className="od-card od-apply-card">
     <div className={'od-deadline '+(urgency===null?'':urgency<=3?'is-urgent':urgency<=14?'is-soon':'')}><AdminIcon name={o.deadline_at?'clock':'calendar'} size={22}/><div><strong>{o.deadline_at?remainingLabel(o.deadline_at,t):t('Deadline not announced','الموعد غير معلن')}</strong><span>{o.deadline_at?day(o.deadline_at):t('Check the official site regularly.','راجع الموقع الرسمي باستمرار.')}</span></div></div>
     {applyLink}
     <div className="od-pair"><Action icon={<BookmarkIcon filled={saved}/>} aria-pressed={saved} onClick={onSave}>{saved?t('Saved','محفوظة'):t('Save','حفظ')}</Action><Action icon={<ShareIcon/>} onClick={onShare}>{t('Share','مشاركة')}</Action></div>
     <Action className="od-wide" icon={<AdminIcon name={tracked?'check':'file'} size={18}/>} onClick={onTrack}>{tracked?t('In your applications','ضمن تقديماتك'):t('Track my application','متابعة التقديم')}</Action>
     <p className="od-source"><AdminIcon name="shield" size={17}/><span>{t('Verified from the official source','تم التحقق من المصدر الرسمي')}{source&&<> · <bdi dir="ltr">{source}</bdi></>}<small>{t('Last checked','آخر تحقق')}: {day(o.last_verified_at)}</small></span></p>
    </section>
    {match&&<Match result={match} t={t} onProfile={onProfile}/>}
   </aside>
  </div>
  {related.length>0&&<section className="od-related home-layout"><div className="section-heading"><h2>{t('Similar opportunities','فرص مشابهة')}</h2><Action onClick={onCategory}>{t('View all','عرض الكل')}<ArrowIcon size={16}/></Action></div><GlassRail t={t} label={t('Similar opportunities','فرص مشابهة')}><div className="cards cards-with-images">{related.map(item=><OpportunityCard key={item.id} o={item} {...cardProps(item)}/>)}</div></GlassRail></section>}
  <div className="od-bar"><Action aria-label={t('Share','مشاركة')} icon={<ShareIcon/>} onClick={onShare}/><Action aria-label={saved?t('Remove from saved','إزالة من المحفوظات'):t('Save','حفظ')} aria-pressed={saved} icon={<BookmarkIcon filled={saved}/>} onClick={onSave}/>{applyLink}</div>
 </article>;
}

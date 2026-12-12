'use client';

import {useEffect,useState} from 'react';
import {AdminIcon} from './admin-console';

const rows=(value)=>Array.isArray(value)?value:[];
const show=value=>value===null||value===undefined||value===''?'—':Array.isArray(value)?value.filter(Boolean).join(' · '):String(value);
const date=value=>value?new Date(value).toLocaleString():'—';

function DetailSection({title,children}) {
  return <section className="admin-user-detail-section"><h3>{title}</h3>{children}</section>;
}
function Record({title,meta,body,links=[]}) {
  return <article className="admin-user-record"><strong>{title||'—'}</strong>{meta&&<p>{meta}</p>}{body&&<p>{body}</p>}{links.length>0&&<div className="admin-user-record-links">{links.map(item=><a key={item.href} href={item.href} target="_blank" rel="noreferrer">{item.label} <AdminIcon name="external" size={13}/></a>)}</div>}</article>;
}

export default function AdminUserProfileDetail({db,selected,onClose,t}) {
  const [details,setDetails]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [assets,setAssets]=useState({avatar:'',resume:''});
  useEffect(()=>{
    let active=true;
    setDetails(null);setError('');setAssets({avatar:'',resume:''});setLoading(true);
    async function load(){
      try{
        const {data,error:requestError}=await db.rpc('forsa_admin_user_profile_details',{p_user_id:selected.user_id});
        if(requestError)throw requestError;
        if(!active)return;
        setDetails(data||null);
        const profile=data?.profile||{};
        const [avatar,resume]=await Promise.all([
          profile.avatar_path?db.storage.from('profile-avatars').createSignedUrl(profile.avatar_path,600):Promise.resolve({data:null}),
          profile.resume_path?db.storage.from('profile-resumes').createSignedUrl(profile.resume_path,600):Promise.resolve({data:null})
        ]);
        if(!active)return;
        setAssets({avatar:avatar.data?.signedUrl||'',resume:resume.data?.signedUrl||''});
      }catch(e){if(active)setError(e.message||t('Unable to load the complete profile.','تعذر تحميل الملف الكامل.'))}
      finally{if(active)setLoading(false)}
    }
    load();
    return()=>{active=false};
  },[db,selected.user_id,t]);

  const p=details?.profile||{};
  const account=details?.account||selected;
  const counts=details?.counts||{};
  const skills=rows(details?.skills);
  const languages=rows(details?.languages);
  return <div className="overlay" onClick={onClose}>
    <article className="dialog panel admin-user-dialog admin-user-profile-dialog" role="dialog" aria-modal="true" aria-label={t('Full professional profile','الملف المهني الكامل')} onClick={event=>event.stopPropagation()}>
      <div className="spread"><div><span className="admin-eyebrow">FORSA PROFESSIONAL PROFILE</span><h2>{p.full_name||selected.full_name||account.email}</h2><p className="muted">{account.email}</p></div><button className="ghost" onClick={onClose} aria-label={t('Close','إغلاق')}><AdminIcon name="close" size={18}/></button></div>
      {loading?<div className="admin-skeleton"/>:error?<div className="admin-notice" role="alert">{error}</div>:details&&<>
        {assets.avatar&&<img className="admin-user-profile-avatar" src={assets.avatar} alt={t('Profile picture','الصورة الشخصية')}/>}
        <div className="admin-user-profile-summary"><strong>{p.headline||t('No professional headline','لا يوجد مسمى مهني')}</strong><span>{details.profile_completion||0}% {t('profile completion','اكتمال الملف')}</span></div>
        <div className="admin-user-detail-grid">
          <div><small>{t('Account role','صلاحية الحساب')}</small><strong>{show(account.role)}</strong></div>
          <div><small>{t('Email verification','تأكيد البريد')}</small><strong>{account.confirmed?t('Verified','مؤكد'):t('Not verified','غير مؤكد')}</strong></div>
          <div><small>{t('Joined','تاريخ التسجيل')}</small><strong>{date(account.created_at)}</strong></div>
          <div><small>{t('Last sign-in','آخر تسجيل دخول')}</small><strong>{account.last_sign_in_at?date(account.last_sign_in_at):t('Never signed in','لم يسجل الدخول بعد')}</strong></div>
          <div><small>{t('User type','صفة المستخدم')}</small><strong>{show([p.user_type,p.other_user_type].filter(Boolean))}</strong></div>
          <div><small>{t('Country / City','الدولة / المدينة')}</small><strong>{show([p.country,p.country_code,p.city].filter(Boolean))}</strong></div>
          <div><small>{t('Institution','الجامعة أو المؤسسة')}</small><strong>{show([p.institution_name,p.institution_country_code].filter(Boolean))}</strong></div>
          <div><small>{t('Institution classification / ownership','تصنيف المؤسسة / الملكية')}</small><strong>{show([p.institution_classification,p.institution_ownership].filter(Boolean))}</strong></div>
          <div><small>{t('Education level','المرحلة التعليمية')}</small><strong>{show(p.education_level)}</strong></div>
          <div><small>{t('Major','التخصص')}</small><strong>{show(p.major)}</strong></div>
          <div><small>{t('Graduation year','سنة التخرج')}</small><strong>{show(p.graduation_year)}</strong></div>
          <div><small>{t('Declared experience','سنوات الخبرة المسجلة')}</small><strong>{show(p.experience_years)}</strong></div>
          <div><small>{t('Profile visibility','خصوصية الملف')}</small><strong>{p.profile_visibility==='public'?t('Public','عام'):t('Private','خاص')}</strong></div>
          <div><small>{t('Profile updated','آخر تحديث للملف')}</small><strong>{date(p.updated_at)}</strong></div>
          <div><small>{t('Applications','التقديمات')}</small><strong>{counts.applications||0}</strong></div>
          <div><small>{t('Saved opportunities','الفرص المحفوظة')}</small><strong>{counts.saved||0}</strong></div>
        </div>
        {p.summary&&<DetailSection title={t('Professional summary','النبذة المهنية')}><p>{p.summary}</p></DetailSection>}
        <DetailSection title={t('Career preferences','التفضيلات المهنية')}>
          <div className="admin-user-detail-tags">{[
            [t('Opportunity types','أنواع الفرص'),p.target_opportunity_types],
            [t('Interest areas','مجالات الاهتمام'),p.interest_areas],
            [t('Target roles','الوظائف المستهدفة'),p.target_roles],
            [t('Target countries','الدول المستهدفة'),p.target_countries],
            [t('Preferred work modes','أنماط العمل المفضلة'),p.preferred_work_modes],
            [t('Legacy preferred category','التصنيف المفضل السابق'),p.preferred_category]
          ].map(([label,value])=><div key={label}><small>{label}</small><strong>{show(value)}</strong></div>)}</div>
        </DetailSection>
        <DetailSection title={t('Education history','السجل التعليمي')+' ('+rows(details.education).length+')'}>
          {rows(details.education).length?rows(details.education).map(item=><Record key={item.id} title={[item.degree_level,item.field_of_study].filter(Boolean).join(' · ')||t('Education','التعليم')} meta={[item.institution_name,item.institution_name_en,item.institution_country_code,item.institution_classification,item.institution_ownership].filter(Boolean).join(' · ')} body={[item.start_year,item.is_current?t('Present','حتى الآن'):item.end_year,item.grade,item.description].filter(Boolean).join(' · ')}/>):<p className="muted">—</p>}
        </DetailSection>
        <DetailSection title={t('Experience history','الخبرات العملية')+' ('+rows(details.experience).length+')'}>
          {rows(details.experience).length?rows(details.experience).map(item=><Record key={item.id} title={item.role_title} meta={[item.organization_name,item.experience_type,item.employment_type,item.location,(item.skills_used||[]).join(', ')].filter(Boolean).join(' · ')} body={[item.start_date,item.is_current?t('Present','حتى الآن'):item.end_date,item.description].filter(Boolean).join(' · ')}/>):<p className="muted">—</p>}
        </DetailSection>
        <DetailSection title={t('Skills','المهارات')+' ('+skills.length+')'}>
          <div className="admin-user-detail-tags">{skills.length?skills.map(item=><span key={item.id}>{item.skill_name} · {item.proficiency}{item.is_featured&&<AdminIcon name="spark" size={13}/>}</span>):<span>{show(p.skills)}</span>}</div>
        </DetailSection>
        <DetailSection title={t('Projects','المشاريع')+' ('+rows(details.projects).length+')'}>
          {rows(details.projects).length?rows(details.projects).map(item=><Record key={item.id} title={item.title} meta={[item.is_featured?t('Featured','مميز'):'',item.role,(item.technologies||[]).join(' · ')].filter(Boolean).join(' — ')} body={item.description} links={[[item.repository_url,'GitHub'],[item.live_url,'Live demo']].filter(([href])=>href).map(([href,label])=>({href,label}))}/>):<p className="muted">—</p>}
        </DetailSection>
        <DetailSection title={t('Certificates & courses','الشهادات والكورسات')+' ('+rows(details.certifications).length+')'}>
          {rows(details.certifications).length?rows(details.certifications).map(item=><Record key={item.id} title={item.name} meta={item.issuing_organization} body={[item.issue_date,item.no_expiry?t('No expiry','بدون انتهاء'):item.expiry_date,item.credential_id,item.description].filter(Boolean).join(' · ')} links={item.credential_url?[{href:item.credential_url,label:t('Credential','إثبات الشهادة')}]:[]}/>):<p className="muted">—</p>}
        </DetailSection>
        <DetailSection title={t('Languages','اللغات')+' ('+languages.length+')'}>
          <div className="admin-user-detail-tags">{languages.length?languages.map(item=><span key={item.id}>{item.language_name} · {item.proficiency}</span>):<span>{show(p.languages)}</span>}</div>
        </DetailSection>
        <DetailSection title={t('Professional links','الحسابات والروابط')+' ('+rows(details.links).length+')'}>
          <div className="admin-user-record-links">{rows(details.links).map(item=><a key={item.id} href={item.url} target="_blank" rel="noreferrer">{item.label||item.platform} <AdminIcon name="external" size={13}/></a>)}</div>
        </DetailSection>
        <DetailSection title={t('Privacy & public sharing','الخصوصية والمشاركة')}>
          <div className="admin-user-detail-grid">
            <div><small>{t('Public profile slug','رابط الملف العام')}</small><strong>{p.public_profile_slug||'—'}</strong></div>
            <div><small>{t('Visible public sections','الأقسام المنشورة')}</small><strong>{show(p.public_profile_sections)}</strong></div>
          </div>
          {p.profile_visibility==='public'&&p.public_profile_slug&&<a className="admin-user-public-link" href={'/profile/'+p.public_profile_slug} target="_blank" rel="noreferrer">{t('Open public profile','فتح الملف العام')} <AdminIcon name="external" size={13}/></a>}
        </DetailSection>
        <DetailSection title={t('Private uploads','الملفات الخاصة')}>
          <div className="admin-user-record-links">{assets.resume&&<a href={assets.resume} target="_blank" rel="noreferrer">{t('Open CV / Resume','فتح السيرة الذاتية')} <AdminIcon name="external" size={13}/></a>}{assets.avatar&&<span>{t('Profile picture available','الصورة الشخصية متاحة')}</span>}{!assets.resume&&!assets.avatar&&<span className="muted">—</span>}</div>
        </DetailSection>
        <p className="muted">{t('Private profile data is visible here only to authorized administrators. Public profile pages never expose email addresses, CV files or account activity.','تظهر البيانات الخاصة هنا للمسؤولين المصرح لهم فقط. لا تعرض صفحات الملف العام البريد الإلكتروني أو السيرة الذاتية أو نشاط الحساب.')}</p>
      </>}
    </article>
  </div>;
}

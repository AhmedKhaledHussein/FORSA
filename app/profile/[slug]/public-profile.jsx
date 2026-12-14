'use client';

import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {Icon} from '../../navigation-ui';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const db=url&&key?createClient(url,key):null;
const dateLabel=value=>value?new Date(value).toLocaleDateString(undefined,{year:'numeric',month:'short'}):'';
const list=value=>Array.isArray(value)?value:[];
const socialLabel=(platform,ar=false)=>({linkedin:'LinkedIn',github:'GitHub',portfolio:ar?'معرض الأعمال':'Portfolio',behance:'Behance',dribbble:'Dribbble',x:'X',instagram:'Instagram',facebook:'Facebook',threads:'Threads',youtube:'YouTube',medium:'Medium',stackoverflow:'Stack Overflow',website:ar?'موقع إلكتروني':'Website',other:ar?'أخرى':'Other'}[String(platform||'').toLowerCase()]||'Other');
function SocialPlatformIcon({platform,size=20}){
 const paths={linkedin:<><rect x="3" y="3" width="18" height="18" rx="2" fill="currentColor" stroke="none"/><path d="M7 10v7M7 7h.01M11 17v-7m0 3a3 3 0 0 1 6 0v4" stroke="var(--surface,#111)" strokeWidth="1.8"/></>,github:<><path d="M9 19c-4 1-4-2-5-2m10 4v-3c0-1 .3-1.6.8-2-3.2-.4-6.5-1.6-6.5-7a5 5 0 0 1 1.4-3.7 5 5 0 0 1 .1-3.7s1.2-.4 4 1.5a13 13 0 0 1 7.2 0c2.8-1.9 4-1.5 4-1.5a5 5 0 0 1 .1 3.7 5 5 0 0 1 1.4 3.7c0 5.4-3.3 6.6-6.5 7 .5.4.8 1.2.8 2v3" transform="translate(-2 -1) scale(.92)"/></>,instagram:<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.7" r="1" fill="currentColor" stroke="none"/></>,facebook:<path d="M14 21v-8h3l.5-3H14V8c0-1 .4-1.5 1.6-1.5H18V3.2c-.8-.1-1.8-.2-3-.2-3 0-5 1.8-5 5v2H7v3h3v8z" fill="currentColor" stroke="none"/>,x:<path d="M4 4l16 16M20 4L4 20M4 4h4l12 16h-4z" strokeWidth="2.2"/>,youtube:<><path d="M22 12s0-4-1-5-9-1-9-1-8 0-9 1-1 5-1 5 0 4 1 5 9 1 9 1 8 0 9-1 1-5 1-5z" fill="currentColor" stroke="none"/><path d="m10 9 5 3-5 3z" fill="var(--surface,#111)" stroke="none"/></>,behance:<><path d="M3 6h8a3 3 0 0 1 0 6H3zm0 6h9a3.5 3.5 0 0 1 0 7H3zM15 7h6M14 15h8a4 4 0 0 0-8 0zm0 0a4 4 0 0 0 8 2"/></>,dribbble:<><circle cx="12" cy="12" r="9"/><path d="M5 6.5c5 3 9 7 11 13M3.5 14c5-2 11-2 17 0M9 3.5c2 4 4 8 5 17"/></>,threads:<><path d="M18.5 9.5c-.7-3.7-3.2-5.5-6.7-5.5-4.6 0-7.3 3.1-7.3 8.2 0 5.4 2.8 8.3 7.5 8.3 3.6 0 6-1.8 6-4.8 0-2.4-1.6-3.8-4.2-3.8-2.1 0-3.4 1-3.4 2.6 0 1.3 1 2.2 2.4 2.2 2.4 0 4-2.1 3.7-5.1"/></>,medium:<><path d="M3 7.5 8.5 5l5.2 2.5-5.2 2.6zM3 7.5v9l5.5 3v-9.4M8.5 10.1l5.2-2.6v9l-5.2 3M16 8l5-2v12l-5 2z"/></>,stackoverflow:<><path d="M6 16h12v5H6zM8 13l9 2M9 9l9 4M11 5l8 6M14 2l6 8"/></>,portfolio:<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></>,website:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,other:<><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/></>};
 return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[platform]||paths.other}</svg>;
}

export default function PublicProfile({slug}) {
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [ownerView,setOwnerView]=useState(false);
  const [standalone,setStandalone]=useState(false);
  const [standaloneChecked,setStandaloneChecked]=useState(false);
  const [ar,setAr]=useState(false);
  useEffect(()=>{try{const requested=new URLSearchParams(window.location.search).get('lang');setAr(requested==='ar'||(!requested&&localStorage.getItem('forsa-language')==='ar'))}catch{}},[]);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError('');setData(null);setOwnerView(false);
    if(!db){setError('Profile service is temporarily unavailable.');setLoading(false);return()=>{active=false};}
    const loadProfile=async()=>{
      try{
        const {data:authData}=await db.auth.getUser();
        const viewer=authData?.user;
        if(viewer?.id){
          const {data:ownProfile}=await db.from('profiles').select('*').eq('user_id',viewer.id).eq('public_profile_slug',slug).maybeSingle();
          if(active&&ownProfile){
            const [education,experience,skills,projects,certifications,languages,links]=await Promise.all([
              db.from('profile_education').select('*').eq('user_id',viewer.id).order('is_current',{ascending:false}).order('end_year',{ascending:false,nullsFirst:true}),
              db.from('profile_experiences').select('*').eq('user_id',viewer.id).order('is_current',{ascending:false}).order('start_date',{ascending:false,nullsFirst:true}),
              db.from('profile_skills').select('*').eq('user_id',viewer.id).order('is_featured',{ascending:false}).order('sort_order'),
              db.from('profile_projects').select('*').eq('user_id',viewer.id).order('is_featured',{ascending:false}).order('sort_order'),
              db.from('profile_certifications').select('*').eq('user_id',viewer.id).order('issue_date',{ascending:false,nullsFirst:true}),
              db.from('profile_languages').select('*').eq('user_id',viewer.id).order('language_name'),
              db.from('profile_social_links').select('*').eq('user_id',viewer.id).order('sort_order')
            ]);
            const failed=[education,experience,skills,projects,certifications,languages,links].find(result=>result.error);
            if(failed)throw failed.error;
            if(!active)return;
            setData({profile:ownProfile,sections:['overview','education','experience','skills','projects','certifications','languages','links'],education:education.data||[],experience:experience.data||[],skills:skills.data||[],projects:projects.data||[],certifications:certifications.data||[],languages:languages.data||[],links:links.data||[]});
            setOwnerView(true);setLoading(false);return;
          }
        }
        const {data:result,error:requestError}=await db.rpc('forsa_public_profile',{p_slug:slug});
        if(!active)return;
        if(requestError||!result){setError('This profile is private or unavailable.');setData(null);}
        else{setData(result);setOwnerView(false);}
        setLoading(false);
      }catch{
        if(!active)return;
        setError('This profile is private or unavailable.');setData(null);setLoading(false);
      }
    };
    loadProfile();
    return()=>{active=false};
  },[db,slug]);
  useEffect(()=>{const check=()=>{setStandalone(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true);setStandaloneChecked(true)};check();const media=window.matchMedia('(display-mode: standalone)');media.addEventListener?.('change',check);return()=>media.removeEventListener?.('change',check)},[]);
  if(loading||!standaloneChecked)return <main className="forsa-public-profile" dir={ar?'rtl':'ltr'} lang={ar?'ar':'en'}><div className="fpp-loading">{ar?'جارٍ تحميل الملف المهني…':'Loading professional profile…'}</div></main>;
  if(error||!data?.profile)return <main className="forsa-public-profile" dir={ar?'rtl':'ltr'} lang={ar?'ar':'en'}><div className="fpp-empty"><img src="/brand/symbol.svg" alt=""/><h1>{ar?'الملف الشخصي غير متاح':'Profile unavailable'}</h1><p>{ar?'هذا الملف خاص أو أن الرابط غير صحيح. إذا كنت صاحب الملف، اجعل ملفك عامًا حتى تتمكن من مشاركته.':(error||'This profile is private or the link is incorrect.')}</p><a href="/">{ar?'استكشف فرصة':'Explore FORSA'}</a></div></main>;
  const p=data.profile;
  const sections=data.sections||[];
  const visible=key=>sections.includes(key);
  const displayName=p.full_name||'Professional Profile';
  if(!standalone)return <main className="forsa-public-profile fpp-preview-page" dir={ar?'rtl':'ltr'} lang={ar?'ar':'en'}><header className="fpp-brand"><a href="/" aria-label="FORSA home"><img src="/brand/symbol.svg" alt="FORSA"/></a><span>{ar?'فرصة · الملف المهني':'FORSA · PROFESSIONAL PROFILE'}</span></header><section className="fpp-preview-card"><span className="fpp-preview-badge">{ownerView?(ar?'معاينة ملفك الشخصي':'YOUR PROFILE PREVIEW'):(ar?'معاينة الملف العام':'PUBLIC PROFILE PREVIEW')}</span><div className="fpp-preview-avatar">{displayName.trim().charAt(0).toUpperCase()}</div><h1>{displayName}</h1>{visible('overview')&&p.headline&&<h2>{p.headline}</h2>}{(p.city||p.country)&&<p className="fpp-preview-location">{[p.city,p.country].filter(Boolean).join(' · ')}</p>}{visible('overview')&&p.summary&&<p className="fpp-preview-summary">{String(p.summary).slice(0,220)}{String(p.summary).length>220?'…':''}</p>}{visible('skills')&&list(data.skills).slice(0,4).length>0&&<div className="fpp-preview-skills">{list(data.skills).slice(0,4).map((item,index)=><span key={item.id||index}>{item.skill_name}</span>)}</div>}<div className="fpp-preview-lock"><span aria-hidden="true">✦</span><strong>{ar?'افتح الملف المهني بالكامل':'Unlock the complete professional profile'}</strong><p>{ar?'حمّل تطبيق فرصة وافتح هذا الملف من داخل التطبيق لمشاهدة الملف العام بالكامل والأقسام التي شاركها صاحبه.':'Install FORSA and open this profile in the app to explore the full public profile and its shared sections.'}</p><a href="/?install=1">{ar?'اكتشف تطبيق فرصة':'Discover the FORSA app'} <span aria-hidden="true">↗</span></a></div><small className="fpp-preview-note">{ar?'تظهر هنا فقط المعلومات التي اختار صاحب الملف مشاركتها، ولا يتم عرض بيانات الحساب الخاصة.':'Only information explicitly shared by the profile owner is shown here. Private account details are never exposed.'}</small></section></main>;
  return <main className="forsa-public-profile">
    <header className="fpp-brand"><a href="/" aria-label="FORSA home"><img src="/brand/symbol.svg" alt="FORSA"/></a><span>PROFESSIONAL PROFILE</span></header>
    <section className="fpp-hero">
      <div className="fpp-avatar">{displayName.trim().charAt(0).toUpperCase()}</div>
      <div><span className="fpp-eyebrow">FORSA PROFESSIONAL PROFILE</span><h1>{displayName}</h1>{p.headline&&<h2>{p.headline}</h2>}<p className="fpp-meta">{[p.user_type,p.institution_name,p.city,p.country].filter(Boolean).join(' · ')}</p>{p.summary&&<p className="fpp-summary">{p.summary}</p>}</div>
    </section>
    {visible('skills')&&list(data.skills).length>0&&<section className="fpp-section"><h3>{ar?'المهارات':'Skills'}</h3><div className="fpp-skill-list">{data.skills.map((item,i)=><span className={item.is_featured?'featured':''} key={i}>{item.skill_name}<small>{item.proficiency}</small></span>)}</div></section>}
    {visible('education')&&list(data.education).length>0&&<section className="fpp-section"><h3>{ar?'التعليم':'Education'}</h3>{data.education.map((item,i)=><article className="fpp-record fpp-education-record" key={i}>{item.institution_logo_url&&<img className="fpp-education-logo" src={item.institution_logo_url} alt="" loading="lazy" referrerPolicy="no-referrer"/>}<div><strong>{[item.degree_level,item.field_of_study].filter(Boolean).join(' · ')||'Education'}</strong><p>{item.institution_name||item.institution_name_en}</p><small>{[item.start_year,item.is_current?'Present':item.end_year].filter(Boolean).join(' – ')}{(item.gpa??item.grade)?' · GPA: '+(item.gpa??item.grade)+'/4':''}</small>{item.description&&<p>{item.description}</p>}{list(item.skills_used).length>0&&<div className="fpp-tags">{item.skills_used.map(tag=><span key={tag}>{tag}</span>)}</div>}</div></article>)}</section>}
    {visible('experience')&&list(data.experience).length>0&&<section className="fpp-section"><h3>{ar?'الخبرات':'Experience'}</h3>{data.experience.map((item,i)=><article className="fpp-record" key={i}><strong>{item.role_title}</strong><p>{[item.organization_name,item.location,item.employment_type].filter(Boolean).join(' · ')}</p><small>{dateLabel(item.start_date)}{item.is_current?' – Present':item.end_date?' – '+dateLabel(item.end_date):''}</small>{item.description&&<p>{item.description}</p>}</article>)}</section>}
    {visible('projects')&&list(data.projects).length>0&&<section className="fpp-section"><h3>{ar?'المشاريع':'Projects'}</h3><div className="fpp-project-grid">{data.projects.map((item,i)=><article className="fpp-project" key={i}>{item.cover_image_url&&<img src={item.cover_image_url} alt=""/>}<strong>{item.title}</strong>{item.role&&<small>{item.role}</small>}{item.description&&<p>{item.description}</p>}{list(item.technologies).length>0&&<div className="fpp-tags">{item.technologies.map(tag=><span key={tag}>{tag}</span>)}</div>}<div className="fpp-links">{item.repository_url&&<a href={item.repository_url} target="_blank" rel="noreferrer">GitHub <Icon name="external" size={13}/></a>}{item.live_url&&<a href={item.live_url} target="_blank" rel="noreferrer">Live demo <Icon name="external" size={13}/></a>}</div></article>)}</div></section>}
    {visible('certifications')&&list(data.certifications).length>0&&<section className="fpp-section"><h3>Certificates</h3>{data.certifications.map((item,i)=><article className="fpp-record" key={i}><strong>{item.name}</strong><p>{item.issuing_organization}</p><small>{dateLabel(item.issue_date)}{item.no_expiry?' · No expiry':item.expiry_date?' – '+dateLabel(item.expiry_date):''}</small>{item.credential_url&&<a href={item.credential_url} target="_blank" rel="noreferrer">View credential <Icon name="external" size={13}/></a>}</article>)}</section>}
    {visible('languages')&&list(data.languages).length>0&&<section className="fpp-section"><h3>{ar?'اللغات':'Languages'}</h3><div className="fpp-skill-list">{data.languages.map((item,i)=><span key={i}>{item.language_name}<small>{item.proficiency}</small></span>)}</div></section>}
    {visible('links')&&list(data.links).length>0&&<section className="fpp-section"><h3>{ar?'مواقع التواصل الاجتماعي':'Social & professional links'}</h3><div className="fpp-links">{data.links.map((item,i)=><a key={i} href={item.url} target="_blank" rel="noreferrer"><span className="fpp-social-icon" data-platform={item.platform}><SocialPlatformIcon platform={item.platform} size={19}/></span><span>{item.label||socialLabel(item.platform,ar)}</span><Icon name="external" size={13}/></a>)}</div></section>}
    <footer className="fpp-footer"><a href="/">Discover opportunities on FORSA <Icon name="external" size={13}/></a><span>Shared by the profile owner</span></footer>
  </main>;
}

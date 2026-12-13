'use client';

import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {Icon} from '../../navigation-ui';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const db=url&&key?createClient(url,key):null;
const dateLabel=value=>value?new Date(value).toLocaleDateString(undefined,{year:'numeric',month:'short'}):'';
const list=value=>Array.isArray(value)?value:[];

export default function PublicProfile({slug}) {
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');\n  const [standalone,setStandalone]=useState(false);\n  const [standaloneChecked,setStandaloneChecked]=useState(false);\n  const [ar,setAr]=useState(false);\n  useEffect(()=>{try{const requested=new URLSearchParams(window.location.search).get('lang');setAr(requested==='ar'||(!requested&&localStorage.getItem('forsa-language')==='ar'))}catch{}},[]);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError('');setData(null);
    if(!db){setError('Profile service is temporarily unavailable.');setLoading(false);return()=>{active=false};}
    db.rpc('forsa_public_profile',{p_slug:slug}).then(({data:result,error:requestError})=>{
      if(!active)return;
      if(requestError||!result){setError('This public profile is unavailable.');setData(null);}
      else setData(result);
      setLoading(false);
    }).catch(()=>{if(active){setError('This public profile is unavailable.');setLoading(false)}});
    return()=>{active=false};
  },[slug]);
  useEffect(()=>{const check=()=>{setStandalone(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true);setStandaloneChecked(true)};check();const media=window.matchMedia('(display-mode: standalone)');media.addEventListener?.('change',check);return()=>media.removeEventListener?.('change',check)},[]);\n  if(loading||!standaloneChecked)return <main className="forsa-public-profile" dir={ar?'rtl':'ltr'} lang={ar?'ar':'en'}><div className="fpp-loading">{ar?'جارٍ تحميل الملف المهني…':'Loading professional profile…'}</div></main>;
  if(error||!data?.profile)return <main className="forsa-public-profile" dir={ar?'rtl':'ltr'} lang={ar?'ar':'en'}><div className="fpp-empty"><img src="/brand/symbol.svg" alt=""/><h1>{ar?'الملف الشخصي غير متاح':'Profile unavailable'}</h1><p>{ar?'هذا الملف خاص أو أن الرابط غير صحيح. إذا كنت صاحب الملف، اجعل ملفك عامًا حتى تتمكن من مشاركته.':(error||'This profile is private or the link is incorrect.')}</p><a href="/">{ar?'استكشف فرصة':'Explore FORSA'}</a></div></main>;
  const p=data.profile;
  const sections=data.sections||[];
  const visible=key=>sections.includes(key);
  const displayName=p.full_name||'Professional Profile';\n  if(!standalone)return <main className="forsa-public-profile fpp-preview-page" dir={ar?'rtl':'ltr'} lang={ar?'ar':'en'}><header className="fpp-brand"><a href="/" aria-label="FORSA home"><img src="/brand/symbol.svg" alt="FORSA"/></a><span>{ar?'فرصة · الملف المهني':'FORSA · PROFESSIONAL PROFILE'}</span></header><section className="fpp-preview-card"><span className="fpp-preview-badge">{ar?'معاينة الملف العام':'PUBLIC PROFILE PREVIEW'}</span><div className="fpp-preview-avatar">{displayName.trim().charAt(0).toUpperCase()}</div><h1>{displayName}</h1>{visible('overview')&&p.headline&&<h2>{p.headline}</h2>}{(p.city||p.country)&&<p className="fpp-preview-location">{[p.city,p.country].filter(Boolean).join(' · ')}</p>}{visible('overview')&&p.summary&&<p className="fpp-preview-summary">{String(p.summary).slice(0,220)}{String(p.summary).length>220?'…':''}</p>}{visible('skills')&&list(data.skills).slice(0,4).length>0&&<div className="fpp-preview-skills">{list(data.skills).slice(0,4).map((item,index)=><span key={item.id||index}>{item.skill_name}</span>)}</div>}<div className="fpp-preview-lock"><span aria-hidden="true">✦</span><strong>{ar?'افتح الملف المهني بالكامل':'Unlock the complete professional profile'}</strong><p>{ar?'حمّل تطبيق فرصة وافتح هذا الملف من داخل التطبيق لمشاهدة الملف العام بالكامل والأقسام التي شاركها صاحبه.':'Install FORSA and open this profile in the app to explore the full public profile and its shared sections.'}</p><a href="/?install=1">{ar?'اكتشف تطبيق فرصة':'Discover the FORSA app'} <span aria-hidden="true">↗</span></a></div><small className="fpp-preview-note">{ar?'تظهر هنا فقط المعلومات التي اختار صاحب الملف مشاركتها، ولا يتم عرض بيانات الحساب الخاصة.':'Only information explicitly shared by the profile owner is shown here. Private account details are never exposed.'}</small></section></main>;
  return <main className="forsa-public-profile">
    <header className="fpp-brand"><a href="/" aria-label="FORSA home"><img src="/brand/symbol.svg" alt="FORSA"/></a><span>PROFESSIONAL PROFILE</span></header>
    <section className="fpp-hero">
      <div className="fpp-avatar">{displayName.trim().charAt(0).toUpperCase()}</div>
      <div><span className="fpp-eyebrow">FORSA PROFESSIONAL PROFILE</span><h1>{displayName}</h1>{p.headline&&<h2>{p.headline}</h2>}<p className="fpp-meta">{[p.user_type,p.institution_name,p.city,p.country].filter(Boolean).join(' · ')}</p>{p.summary&&<p className="fpp-summary">{p.summary}</p>}</div>
    </section>
    {visible('skills')&&list(data.skills).length>0&&<section className="fpp-section"><h3>Skills</h3><div className="fpp-skill-list">{data.skills.map((item,i)=><span className={item.is_featured?'featured':''} key={i}>{item.skill_name}<small>{item.proficiency}</small></span>)}</div></section>}
    {visible('education')&&list(data.education).length>0&&<section className="fpp-section"><h3>Education</h3>{data.education.map((item,i)=><article className="fpp-record" key={i}><strong>{[item.degree_level,item.field_of_study].filter(Boolean).join(' · ')||'Education'}</strong><p>{item.institution_name||item.institution_name_en}</p><small>{[item.start_year,item.is_current?'Present':item.end_year].filter(Boolean).join(' – ')}{item.grade?' · '+item.grade:''}</small>{item.description&&<p>{item.description}</p>}{list(item.skills_used).length>0&&<div className="fpp-tags">{item.skills_used.map(tag=><span key={tag}>{tag}</span>)}</div>}</article>)}</section>}
    {visible('experience')&&list(data.experience).length>0&&<section className="fpp-section"><h3>Experience</h3>{data.experience.map((item,i)=><article className="fpp-record" key={i}><strong>{item.role_title}</strong><p>{[item.organization_name,item.location,item.employment_type].filter(Boolean).join(' · ')}</p><small>{dateLabel(item.start_date)}{item.is_current?' – Present':item.end_date?' – '+dateLabel(item.end_date):''}</small>{item.description&&<p>{item.description}</p>}</article>)}</section>}
    {visible('projects')&&list(data.projects).length>0&&<section className="fpp-section"><h3>Projects</h3><div className="fpp-project-grid">{data.projects.map((item,i)=><article className="fpp-project" key={i}>{item.cover_image_url&&<img src={item.cover_image_url} alt=""/>}<strong>{item.title}</strong>{item.role&&<small>{item.role}</small>}{item.description&&<p>{item.description}</p>}{list(item.technologies).length>0&&<div className="fpp-tags">{item.technologies.map(tag=><span key={tag}>{tag}</span>)}</div>}<div className="fpp-links">{item.repository_url&&<a href={item.repository_url} target="_blank" rel="noreferrer">GitHub <Icon name="external" size={13}/></a>}{item.live_url&&<a href={item.live_url} target="_blank" rel="noreferrer">Live demo <Icon name="external" size={13}/></a>}</div></article>)}</div></section>}
    {visible('certifications')&&list(data.certifications).length>0&&<section className="fpp-section"><h3>Certificates</h3>{data.certifications.map((item,i)=><article className="fpp-record" key={i}><strong>{item.name}</strong><p>{item.issuing_organization}</p><small>{dateLabel(item.issue_date)}{item.no_expiry?' · No expiry':item.expiry_date?' – '+dateLabel(item.expiry_date):''}</small>{item.credential_url&&<a href={item.credential_url} target="_blank" rel="noreferrer">View credential <Icon name="external" size={13}/></a>}</article>)}</section>}
    {visible('languages')&&list(data.languages).length>0&&<section className="fpp-section"><h3>Languages</h3><div className="fpp-skill-list">{data.languages.map((item,i)=><span key={i}>{item.language_name}<small>{item.proficiency}</small></span>)}</div></section>}
    {visible('links')&&list(data.links).length>0&&<section className="fpp-section"><h3>Professional links</h3><div className="fpp-links">{data.links.map((item,i)=><a key={i} href={item.url} target="_blank" rel="noreferrer">{item.label||item.platform} <Icon name="external" size={13}/></a>)}</div></section>}
    <footer className="fpp-footer"><a href="/">Discover opportunities on FORSA <Icon name="external" size={13}/></a><span>Shared by the profile owner</span></footer>
  </main>;
}

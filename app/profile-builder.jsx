'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import countries from '../data/countries.json' with { type: 'json' };
import taxonomy from '../data/profile-taxonomy.json' with { type: 'json' };
import { AdminIcon } from './admin-console';
import { detectInstalled, normalizeAppVersion } from '../lib/pwa.mjs';

function requestInstalledRelease(worker,timeout=1800){
  return new Promise(resolve=>{
    if(!worker||typeof MessageChannel==='undefined'){resolve(null);return}
    const channel=new MessageChannel();
    let settled=false;
    const finish=value=>{if(settled)return;settled=true;window.clearTimeout(timer);channel.port1.close();resolve(value)};
    const timer=window.setTimeout(()=>finish(null),timeout);
    channel.port1.onmessage=event=>finish(event.data?.type==='VERSION_INFO'?event.data:null);
    try{worker.postMessage({type:'GET_VERSION'},[channel.port2])}
    catch{try{channel.port2.close()}catch{}finish(null)}
  });
}
const emptyEducation = { institution_name:'', institution_name_en:'', institution_country_code:'', institution_source_id:'', institution_logo_url:'', institution_website:'', institution_city:'', institution_classification:'', institution_ownership:'', degree_level:'', degree_other:'', field_of_study:'', start_year:'', end_year:'', is_current:false, gpa:'', grade:'', description:'' };
const emptyExperience = { experience_type:'job', role_title:'', organization_name:'', location:'', employment_type:'', start_date:'', end_date:'', is_current:false, description:'', skills_used:[] };
const emptyProject = { title:'', description:'', role:'', technologies:'', repository_url:'', live_url:'', cover_image_url:'', start_date:'', end_date:'', is_featured:false };
const emptyCertification = { name:'', issuing_organization:'', credential_id:'', credential_url:'', issue_date:'', expiry_date:'', no_expiry:false, description:'' };
const emptySocial = { platform:'linkedin', label:'', url:'' };
const emptyAvailability = { day_of_week:'1', start_time:'09:00', end_time:'17:00', timezone:'UTC' };
const emptySuggestion = { name:'', country_code:'EG', city:'', institution_type:'university', ownership:'unknown', website:'', notes:'' };
function validGpa(value) {
  if (value === null || value === undefined || String(value).trim() === '') return true;
  const raw = String(value).trim();
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) return false;
  const number = Number(raw);
  return Number.isFinite(number) && number >= 0 && number <= 4;
}
const countryFlag = code => String(code || '').toUpperCase().length === 2
  ? 'https://flagcdn.com/w40/'+String(code).toLowerCase()+'.png'
  : 'https://flagcdn.com/w40/un.png';
const normalizeCountrySearch = value => String(value || '').normalize('NFKD')
  .replace(/[\u0300-\u036f]/g,'').replace(/[\u064B-\u065F\u0670]/g,'')
  .toLocaleLowerCase().trim();
const normalizeDegreeLevel = value => {
  const normalized=String(value||'').toLowerCase().replace(/[^a-z]/g,'');
  if(normalized.startsWith('bachelor'))return 'bachelor';
  if(normalized.startsWith('master'))return 'master';
  if(normalized.includes('diploma'))return normalized.includes('postgraduate')?'postgraduatediploma':'diploma';
  if(normalized==='phd'||normalized.includes('doctorate'))return 'phd';
  return normalized;
};
const SOCIAL_PLATFORMS=[['linkedin','LinkedIn'],['github','GitHub'],['portfolio','Portfolio'],['behance','Behance'],['dribbble','Dribbble'],['x','X'],['instagram','Instagram'],['facebook','Facebook'],['threads','Threads'],['youtube','YouTube'],['medium','Medium'],['stackoverflow','Stack Overflow'],['website','Website'],['other','Other']];
const socialPlatformLabel=(platform,ar=false)=>({linkedin:'LinkedIn',github:'GitHub',portfolio:ar?'معرض الأعمال':'Portfolio',behance:'Behance',dribbble:'Dribbble',x:'X',instagram:'Instagram',facebook:'Facebook',threads:'Threads',youtube:'YouTube',medium:'Medium',stackoverflow:'Stack Overflow',website:ar?'موقع إلكتروني':'Website',other:ar?'أخرى':'Other'}[String(platform||'').toLowerCase()]||'Other');
function SocialPlatformIcon({platform,size=22}){
 const paths={
 linkedin:<><rect x="3" y="3" width="18" height="18" rx="2" fill="currentColor" stroke="none"/><path d="M7 10v7M7 7h.01M11 17v-7m0 3a3 3 0 0 1 6 0v4" stroke="var(--surface,#111)" strokeWidth="1.8"/></>,
 github:<><path d="M9 19c-4 1-4-2-5-2m10 4v-3c0-1 .3-1.6.8-2-3.2-.4-6.5-1.6-6.5-7a5 5 0 0 1 1.4-3.7 5 5 0 0 1 .1-3.7s1.2-.4 4 1.5a13 13 0 0 1 7.2 0c2.8-1.9 4-1.5 4-1.5a5 5 0 0 1 .1 3.7 5 5 0 0 1 1.4 3.7c0 5.4-3.3 6.6-6.5 7 .5.4.8 1.2.8 2v3" transform="translate(-2 -1) scale(.92)"/></>,
 instagram:<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.7" r="1" fill="currentColor" stroke="none"/></>,
 facebook:<path d="M14 21v-8h3l.5-3H14V8c0-1 .4-1.5 1.6-1.5H18V3.2c-.8-.1-1.8-.2-3-.2-3 0-5 1.8-5 5v2H7v3h3v8z" fill="currentColor" stroke="none"/>,
 x:<path d="M4 4l16 16M20 4L4 20M4 4h4l12 16h-4z" strokeWidth="2.2"/>,
 youtube:<><path d="M22 12s0-4-1-5-9-1-9-1-8 0-9 1-1 5-1 5 0 4 1 5 9 1 9 1 8 0 9-1 1-5 1-5z" fill="currentColor" stroke="none"/><path d="m10 9 5 3-5 3z" fill="var(--surface,#111)" stroke="none"/></>,
 behance:<><path d="M3 6h8a3 3 0 0 1 0 6H3zm0 6h9a3.5 3.5 0 0 1 0 7H3zM15 7h6M14 15h8a4 4 0 0 0-8 0zm0 0a4 4 0 0 0 8 2"/></>,
 dribbble:<><circle cx="12" cy="12" r="9"/><path d="M5 6.5c5 3 9 7 11 13M3.5 14c5-2 11-2 17 0M9 3.5c2 4 4 8 5 17"/></>,
 threads:<><path d="M18.5 9.5c-.7-3.7-3.2-5.5-6.7-5.5-4.6 0-7.3 3.1-7.3 8.2 0 5.4 2.8 8.3 7.5 8.3 3.6 0 6-1.8 6-4.8 0-2.4-1.6-3.8-4.2-3.8-2.1 0-3.4 1-3.4 2.6 0 1.3 1 2.2 2.4 2.2 2.4 0 4-2.1 3.7-5.1"/></>,
 medium:<><path d="M3 7.5 8.5 5l5.2 2.5-5.2 2.6zM3 7.5v9l5.5 3v-9.4M8.5 10.1l5.2-2.6v9l-5.2 3M16 8l5-2v12l-5 2z"/></>,
 stackoverflow:<><path d="M6 16h12v5H6zM8 13l9 2M9 9l9 4M11 5l8 6M14 2l6 8"/></>,
 portfolio:<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></>,
 website:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
 other:<><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/></>
 };
 return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[platform]||paths.other}</svg>;
}
function SocialPlatformPicker({value,onChange,t}){
 const [open,setOpen]=useState(false),[position,setPosition]=useState(null);
 const rootRef=useRef(null),triggerRef=useRef(null),menuRef=useRef(null);
 const selected=SOCIAL_PLATFORMS.find(([key])=>key===value)||SOCIAL_PLATFORMS[0];
 const measure=useCallback(()=>{
  const rect=triggerRef.current?.getBoundingClientRect();if(!rect)return;
  const gap=7,pad=12,availableBelow=window.innerHeight-rect.bottom-pad,availableAbove=rect.top-pad;
  const desired=Math.min(14*43+12,Math.max(180,window.innerHeight-pad*2));
  const placeAbove=availableBelow<Math.min(desired,250)&&availableAbove>availableBelow;
  const maxHeight=Math.max(150,Math.min(desired,(placeAbove?availableAbove:availableBelow)-gap));
  const width=Math.min(rect.width,window.innerWidth-pad*2);
  const left=Math.max(pad,Math.min(rect.left,window.innerWidth-width-pad));
  setPosition({position:'fixed',left,top:placeAbove?Math.max(pad,rect.top-gap-maxHeight):Math.min(window.innerHeight-maxHeight-pad,rect.bottom+gap),width,maxHeight});
 },[]);
 useEffect(()=>{
  if(!open)return;
  measure();
  const outside=event=>{if(!rootRef.current?.contains(event.target)&&!menuRef.current?.contains(event.target))setOpen(false)};
  const escape=event=>{if(event.key==='Escape'){setOpen(false);triggerRef.current?.focus()}};
  const reposition=()=>measure();
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  window.addEventListener('resize',reposition);window.addEventListener('scroll',reposition,true);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);window.removeEventListener('resize',reposition);window.removeEventListener('scroll',reposition,true)};
 },[open,measure]);
 const choose=key=>{onChange(key);setOpen(false);triggerRef.current?.focus()};
 return <div className="pb-social-picker" ref={rootRef}>
  <button ref={triggerRef} type="button" className="pb-social-picker-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='Enter'||event.key===' '){event.preventDefault();setOpen(true);requestAnimationFrame(()=>menuRef.current?.querySelector('button')?.focus())}}}>
   <span className="pb-social-picker-brand"><SocialPlatformIcon platform={selected[0]} size={20}/></span><span>{selected[1]}</span><span className="pb-social-picker-chevron" aria-hidden="true">⌄</span>
  </button>
  {open&&position&&typeof document!=='undefined'&&createPortal(
   <div ref={menuRef} className="pb-social-picker-menu" role="listbox" aria-label={t('Choose a platform','اختر المنصة')} style={position}>
    {SOCIAL_PLATFORMS.map(([key,label])=><button type="button" role="option" aria-selected={value===key} className={value===key?'is-selected':''} key={key} onClick={()=>choose(key)} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const options=[...menuRef.current.querySelectorAll('[role=option]')];const index=options.indexOf(event.currentTarget);options[(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length]?.focus()}else if(event.key==='Home'||event.key==='End'){event.preventDefault();const options=menuRef.current.querySelectorAll('[role=option]');options[event.key==='Home'?0:options.length-1]?.focus()}}}>
     <span className="pb-social-picker-brand"><SocialPlatformIcon platform={key} size={19}/></span><span>{label}</span>{value===key&&<span className="pb-social-picker-check" aria-hidden="true">✓</span>}
    </button>)}
   </div>,document.body
  )}
 </div>;
}
function ProfileActionIcon({name,size=16}){
  const paths={
    edit:<><path d="M4 16.5V20h3.5L19 8.5 15.5 5 4 16.5Z"/><path d="m13.5 7 3.5 3.5"/></>,
    plus:<path d="M12 5v14M5 12h14"/>,
    copy:<><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
    share:<><path d="M12 16V4m-4 4 4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></>,
    lock:<><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
    close:<><path d="m6 6 12 12M18 6 6 18"/></>,
    info:<><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
    calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></>
  };
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.info}</svg>;
}


function PrivacyIcon({name,size=20}){
  const paths={
    shield:<><path d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></>,
    lock:<><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
    globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
    eye:<><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></>,
    back:<><path d="M19 12H5"/><path d="m12 5-7 7 7 7"/></>,
    edit:<><path d="M4 16.5V20h3.5L19 8.5 15.5 5 4 16.5Z"/><path d="m13.5 7 3.5 3.5"/></>,
    external:<><path d="M14 4h6v6"/><path d="m20 4-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></>,
    check:<path d="m5 12 4 4L19 6"/>,
    refresh:<><path d="M20 11a8 8 0 0 0-14-5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14 5l2-2"/><path d="M20 20v-4h-4"/></>,
    info:<><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>
  };
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.info}</svg>;
}
function PrivacyChoiceIllustration({kind}){
  const publicProfile=kind==='public';
  return <span className="pb-privacy-choice-art" aria-hidden="true">
    <svg viewBox="0 0 76 76" fill="none">
      <rect x="8" y="11" width="59" height="48" rx="9" stroke="currentColor" strokeWidth="2"/>
      <circle cx="26" cy="28" r="7" fill="currentColor" opacity=".2" stroke="currentColor" strokeWidth="1.8"/>
      <path d="M15 48c1.8-7 6.5-10.5 11-10.5S35.2 41 37 48" fill="currentColor" opacity=".16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M43 25h14M43 33h11M43 42h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".75"/>
      <path d="M15 54h27" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".45"/>
    </svg>
    <span className="pb-privacy-choice-art-badge"><PrivacyIcon name={publicProfile?'globe':'lock'} size={17}/></span>
  </span>;
}
const sectionDefinitions = [
  ['overview','Overview','نظرة عامة','target'],['education','Education','التعليم','graduation'],['experience','Experience','الخبرات','briefcase'],['skills','Skills','المهارات','spark'],['projects','Projects','المشاريع','layers'],['certifications','Certificates','الشهادات','check-circle'],['languages','Languages','اللغات','language'],['links','Social links','مواقع التواصل الاجتماعي','external'],['availability','Availability','أوقات التفرغ','calendar'],['preferences','Career goals','الأهداف المهنية','sliders'],['privacy','Privacy & sharing','الخصوصية والمشاركة','shield']
];
const createProfileSlug = (name,userId) => { const base=String(name||'member').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'member'; return base+'-'+String(userId||'').replace(/-/g,'').slice(0,6); };
const userTypeLabel = (value, ar) => taxonomy.userTypes.find(item=>item.value===value)?.[ar?'ar':'en'] || value || '';
const countryFor = code => countries.find(item=>item.code===code);
const safeArray = value => Array.isArray(value) ? value : [];
const persistableProfile = value => {
  const {education_history,experience_history,project_skills,experience_terms,project_terms,certification_terms,language_history,...persisted}=value||{};
  return persisted;
};
const normalizeUrl = value => { const text=String(value||'').trim(); if(!text)return ''; if(/^https:\/\//i.test(text))return text; if(/^http:\/\//i.test(text))return `https://${text.slice(7)}`; return `https://${text}`; };
const formatYear = value => value ? String(value) : '';

function CountryInput({ value, code, onChange, ar, t, id='profile-country' }) {
  const selected = countryFor(code) || countries.find(item=>item.name_en===value || item.name_ar===value);
  const [label,setLabel] = useState(selected ? selected[ar?'name_ar':'name_en'] : value || '');
  useEffect(()=>{ const item=countryFor(code)||countries.find(country=>country.name_en===value||country.name_ar===value); setLabel(item?item[ar?'name_ar':'name_en']:value||''); },[code,value,ar]);
  const choose = next => {
    setLabel(next);
    const item=countries.find(country=>country.name_en.toLowerCase()===next.trim().toLowerCase()||country.name_ar===next.trim());
    onChange(item?{name:item.name_en,code:item.code}: {name:next,code:''});
  };
  return <>
    <input id={id} list={`${id}-options`} value={label} onChange={event=>choose(event.target.value)} placeholder={t('Search for a country…','ابحث عن الدولة…')} autoComplete="off" />
    <datalist id={`${id}-options`}>{countries.map(item=><option key={item.code} value={item[ar?'name_ar':'name_en']}/>)}</datalist>
  </>;
}

function InstitutionPicker({ value, countryCode, onSelect, ar, t, onSuggest }) {
  const [query,setQuery]=useState(value?.name || value || '');
  const [filterCountry,setFilterCountry]=useState(''),[filterType,setFilterType]=useState(''),[filterOwnership,setFilterOwnership]=useState('');
  const [results,setResults]=useState([]),[loading,setLoading]=useState(false),[fetchError,setFetchError]=useState(''),[open,setOpen]=useState(false);
  const [dropdownPosition,setDropdownPosition]=useState({top:0,left:12,width:0,maxHeight:320,above:false,ready:false});
  const pickerRef=useRef(null),inputRef=useRef(null),resultsRef=useRef(null);
  const listId='pb-institution-results-'+useId();
  useEffect(()=>{setQuery(value?.name || value || '');},[value?.name,value]);
  useEffect(()=>{setFilterCountry(countryCode||'');},[countryCode]);
  useEffect(()=>{
    const search=query.trim();
    if(!open){setResults([]);setLoading(false);setFetchError('');return undefined}
    if(search.length<2&&!filterCountry&&!filterType&&!filterOwnership){setResults([]);setLoading(false);setFetchError('');return undefined}
    let active=true;const controller=new AbortController();
    setLoading(true);setFetchError('');setResults([]);
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams();
        if(search.length>=2)params.set('q',search);
        if(countryCode||filterCountry)params.set('country',countryCode||filterCountry);
        if(filterType)params.set('type',filterType);
        if(filterOwnership)params.set('ownership',filterOwnership);
        params.set('limit','20');
        const response=await fetch('/api/institutions?'+params.toString(),{signal:controller.signal});
        if(!response.ok)throw new Error('Institution search failed');
        const payload=await response.json();
        if(active)setResults(Array.isArray(payload.results)?payload.results:[]);
      }catch(error){
        if(active&&error?.name!=='AbortError'){setResults([]);setFetchError(ar?'تعذر البحث عن المؤسسات حاليًا.':'Unable to search institutions right now.')}
      }finally{if(active)setLoading(false)}
    },260);
    return()=>{active=false;clearTimeout(timer);controller.abort()};
  },[open,query,filterCountry,filterType,filterOwnership,ar]);
  useEffect(()=>{
    if(!open)return;
    const outside=event=>{if(pickerRef.current?.contains(event.target)||resultsRef.current?.contains(event.target))return;setOpen(false)};
    const focusOutside=event=>{if(pickerRef.current?.contains(event.target)||resultsRef.current?.contains(event.target))return;setOpen(false)};
    const keyboard=event=>{if(event.key==='Escape'){setOpen(false);inputRef.current?.focus()}};
    document.addEventListener('pointerdown',outside);document.addEventListener('focusin',focusOutside);document.addEventListener('keydown',keyboard);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',focusOutside);document.removeEventListener('keydown',keyboard)};
  },[open]);
  useEffect(()=>{
    if(!open)return;
    const input=inputRef.current,dropdown=resultsRef.current;if(!input||!dropdown)return;
    const measure=()=>{
      const rect=input.getBoundingClientRect(),viewport=window.visualViewport;
      const viewLeft=viewport?.offsetLeft||0,viewTop=viewport?.offsetTop||0,viewWidth=viewport?.width||window.innerWidth,viewHeight=viewport?.height||window.innerHeight;
      const width=Math.min(rect.width,Math.max(0,viewWidth-24)),left=Math.max(viewLeft+12,Math.min(rect.left,viewLeft+viewWidth-width-12));
      const naturalHeight=Math.min(dropdown.scrollHeight||320,420,Math.max(96,viewHeight-24));
      const safeTop=viewTop+12,safeBottom=viewTop+viewHeight-12,below=Math.max(0,safeBottom-(rect.bottom+6)),above=Math.max(0,(rect.top-6)-safeTop);
      const placeAbove=below<Math.min(naturalHeight,180)&&above>below,available=placeAbove?above:below;
      const maxHeight=Math.max(96,Math.min(naturalHeight,Math.max(96,available)));
      let top=placeAbove?rect.top-maxHeight-6:rect.bottom+6;top=Math.max(safeTop,Math.min(top,safeBottom-maxHeight));
      const next={top:Math.round(top),left:Math.round(left),width:Math.round(width),maxHeight:Math.round(maxHeight),above:placeAbove,ready:true};
      setDropdownPosition(current=>current.ready&&current.top===next.top&&current.left===next.left&&current.width===next.width&&current.maxHeight===next.maxHeight&&current.above===next.above?current:next);
    };
    measure();const frame=window.requestAnimationFrame(measure);const viewport=window.visualViewport;
    window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);viewport?.addEventListener('resize',measure);viewport?.addEventListener('scroll',measure);
    return()=>{window.cancelAnimationFrame(frame);window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);viewport?.removeEventListener('resize',measure);viewport?.removeEventListener('scroll',measure)};
  },[open,query,results.length,loading,fetchError,filterCountry,filterType,filterOwnership]);
  const choose=item=>{setQuery(ar&&item.name_ar?item.name_ar:(item.name_en||item.name));setOpen(false);onSelect(item)};
  const label=item=>item.name_ar&&ar?item.name_ar:(item.name_en||item.name);
  const classificationLabel=item=>({public_university:t('Public university','جامعة حكومية'),national_university:t('National / Ahlia university','جامعة أهلية'),private_university:t('Private university','جامعة خاصة'),government_technological_university:t('Public technological university','جامعة تكنولوجية حكومية'),private_technological_university:t('Private technological university','جامعة تكنولوجية خاصة'),private_higher_institute:t('Private higher institute','معهد عالٍ خاص'),private_academy:t('Private academy','أكاديمية خاصة'),global_education_institution:t('Global education institution','مؤسسة تعليمية عالمية'),custom:t('Custom institution','مؤسسة مضافة يدويًا')})[item.classification]||t('Higher education institution','مؤسسة تعليم عالٍ');
  const ownershipLabel=item=>({public:t('Government / Public','حكومية'),private:t('Private','خاصة'),national:t('National / Ahlia','أهلية'),international:t('International','دولية'),government_supervised:t('Government supervised','تحت إشراف حكومي'),military:t('Military','عسكرية'),unknown:t('Ownership not listed','الملكية غير محددة')})[item.ownership]||'';
  const resultKeyboard=event=>{
    const options=[...(resultsRef.current?.querySelectorAll('[data-institution-option]')||[])],index=options.indexOf(event.currentTarget);
    if(event.key==='ArrowDown'){event.preventDefault();(options[index+1]||options[0])?.focus()}
    if(event.key==='ArrowUp'){event.preventDefault();if(index<=0)inputRef.current?.focus();else options[index-1]?.focus()}
    if(event.key==='Escape'){event.preventDefault();setOpen(false);inputRef.current?.focus()}
  };
  const resultsPanel=open&&typeof document!=='undefined'?createPortal(
    <div id={listId} ref={resultsRef} className={'pb-institution-results '+(dropdownPosition.above?'is-above':'')} role="dialog" aria-label={t('Institution search results','نتائج البحث عن المؤسسات التعليمية')} dir={ar?'rtl':'ltr'}
     style={{position:'fixed',top:dropdownPosition.top+'px',left:dropdownPosition.left+'px',right:'auto',bottom:'auto',width:dropdownPosition.width+'px',maxHeight:dropdownPosition.maxHeight+'px',visibility:dropdownPosition.ready?'visible':'hidden'}}>
      <div className="pb-institution-filters">
        <select aria-label={t('Filter by country','تصفية حسب الدولة')} value={filterCountry} disabled={Boolean(countryCode)} onChange={event=>{setFilterCountry(event.target.value);setDropdownPosition(current=>({...current,ready:false}))}}><option value="">{t('All countries','كل الدول')}</option>{countries.map(item=><option key={item.code} value={item.code}>{item[ar?'name_ar':'name_en']}</option>)}</select>
        <select aria-label={t('Filter by institution type','تصفية حسب نوع المؤسسة')} value={filterType} onChange={event=>{setFilterType(event.target.value);setDropdownPosition(current=>({...current,ready:false}))}}><option value="">{t('All institution types','كل أنواع المؤسسات')}</option><option value="university">{t('Universities','الجامعات')}</option><option value="college">{t('Colleges','الكليات')}</option><option value="institute">{t('Institutes','المعاهد')}</option><option value="academy">{t('Academies','الأكاديميات')}</option><option value="technical">{t('Technological institutions','المؤسسات التكنولوجية')}</option></select>
        <select aria-label={t('Filter by ownership','تصفية حسب الملكية')} value={filterOwnership} onChange={event=>{setFilterOwnership(event.target.value);setDropdownPosition(current=>({...current,ready:false}))}}><option value="">{t('Ownership (where available)','الملكية (عند توفرها)')}</option><option value="public">{t('Government / Public','حكومية')}</option><option value="private">{t('Private','خاصة')}</option><option value="national">{t('National / Ahlia','أهلية')}</option><option value="international">{t('International','دولية')}</option><option value="unknown">{t('Not specified','غير محدد')}</option></select>
      </div>
      {!query.trim()&&!filterCountry&&!filterType&&!filterOwnership&&<div className="pb-result-empty">{t('Start typing or choose filters to browse the directory.','ابدأ بالكتابة أو اختر عوامل التصفية لتصفح الدليل.')}</div>}
      {loading&&<div className="pb-result-empty" role="status">{t('Searching institutions…','جاري البحث عن المؤسسات…')}</div>}
      {fetchError&&<div className="pb-result-error" role="alert">{fetchError}</div>}
      {!loading&&!fetchError&&results.length>0&&<div className="pb-institution-options" role="listbox">{results.map(item=><button type="button" role="option" aria-selected="false" data-institution-option key={item.id} className="pb-institution-result" onKeyDown={resultKeyboard} onClick={()=>choose(item)}>
        <span className="pb-result-mark">
          <span className="pb-result-mark-fallback" style={{display:item.institution_logo_url?'none':'grid'}}>{item.institution_type==='institute'?'I':item.institution_type==='academy'?'A':'U'}</span>
          {item.institution_logo_url&&<img src={item.institution_logo_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={event=>{event.currentTarget.hidden=true;const fallback=event.currentTarget.previousElementSibling;if(fallback)fallback.style.display='grid';}}/>}
        </span>
        <span className="pb-result-copy"><strong>{label(item)}</strong>
          <small className="pb-result-location">{item.city&&<span>{item.city}</span>}<span className="pb-result-country"><img className="pb-country-flag" src={countryFlag(item.country_code)} alt="" loading="lazy"/> {ar?(item.country_name_ar||item.country_name_en||item.country_code):(item.country_name_en||item.country_code)}</span></small>
          <span className="pb-result-badges"><small>{classificationLabel(item)}</small>{ownershipLabel(item)&&<small>{ownershipLabel(item)}</small>}</span>
          <small className={'pb-result-recognition '+(item.recognition_status||'unknown')}>{item.recognition_status==='officially_listed'?(item.source?.includes('Supreme Council')?t('Listed by the Supreme Council of Universities','مدرجة لدى المجلس الأعلى للجامعات'):t('Listed in Egypt’s official higher-education directory','مدرجة في دليل التعليم العالي الرسمي في مصر')):item.recognition_status==='unverified'?t('Custom entry · not independently verified','إضافة يدوية · لم يتم التحقق منها'):t('Global directory record · accreditation not verified','سجل في دليل عالمي · الاعتماد غير متحقق')}</small>
        </span>
        <span className="pb-result-arrow">↗</span>
      </button>)}</div>}
      {!loading&&!fetchError&&!results.length&&(query.trim().length>=2||filterCountry||filterType||filterOwnership)&&<div className="pb-result-empty">{t('No matching institution found.','لم نعثر على مؤسسة مطابقة.')}</div>}
      {query.trim().length>=2&&!loading&&<button type="button" className="pb-suggest-link" onClick={()=>{const custom={id:'CUSTOM:'+query.trim(),name:query.trim(),name_en:query.trim(),country_code:filterCountry||countryCode||'',classification:'custom',ownership:'unknown',recognition_status:'unverified'};setOpen(false);onSelect(custom)}}>{t('Use this institution name as entered','استخدم اسم المؤسسة كما كتبته')} · {query.trim()}</button>}
      <button type="button" className="pb-suggest-link" onClick={()=>{setOpen(false);onSuggest?.(query,filterCountry||countryCode||'EG')}}>{t('Suggest it for the shared directory','اقترح إضافتها إلى الدليل العام')} ↗</button>
      <a className="pb-directory-reference" href="https://www.whed.net/" target="_blank" rel="noreferrer">{t('Verify international recognition in WHED','تحقق من الاعتراف الدولي عبر WHED')} ↗</a>
    </div>,document.body):null;
  return <div className="pb-institution-picker" ref={pickerRef}>
    <input ref={inputRef} value={query}
      onChange={event=>{setQuery(event.target.value);setOpen(true);setDropdownPosition(current=>({...current,ready:false}))}}
      onFocus={()=>{setOpen(true);setDropdownPosition(current=>({...current,ready:false}))}}
      onKeyDown={event=>{
        if(event.key==='Escape'){setOpen(false);return}
        if(event.key==='ArrowDown'&&open){event.preventDefault();resultsRef.current?.querySelector('[data-institution-option]')?.focus()}
        if(event.key==='Enter'&&open&&results.length===1){event.preventDefault();choose(results[0])}
      }}
      role="combobox" aria-autocomplete="list" aria-haspopup="dialog" aria-expanded={open} aria-controls={listId} autoComplete="off"
      placeholder={t('Search universities, colleges, institutes and academies…','ابحث عن جامعة أو كلية أو معهد أو أكاديمية…')}
    />
    {resultsPanel}
  </div>;
}
function ChipPicker({ options, values, onChange, ar, t, placeholder, allowCustom=false }) {
  const [selected,setSelected]=useState('');
  const [custom,setCustom]=useState('');
  const current=safeArray(values);
  const add=value=>{if(value&&!current.includes(value))onChange([...current,value]);setSelected('')};
  return <div className="pb-chip-picker">
    <div className="pb-chip-list">{current.map(value=><span className="pb-chip" key={value}>{options.find(option=>(option.value||option)===value)?.[ar?'ar':'en']||options.find(option=>(option.value||option)===value)?.label||value}<button type="button" aria-label={t('Remove','إزالة')} onClick={()=>onChange(current.filter(item=>item!==value))}>×</button></span>)}</div>
    <div className="pb-chip-add"><select value={selected} onChange={event=>add(event.target.value)}><option value="">{placeholder||t('Choose…','اختر…')}</option>{options.filter(option=>!current.includes(option.value||option)).map(option=><option key={option.value||option} value={option.value||option}>{option[ar?'ar':'en']||option.label||option}</option>)}</select>{allowCustom&&<div className="pb-custom-chip-add"><input value={custom} onChange={event=>setCustom(event.target.value)} placeholder={t('Add another…','أضف اختيارًا آخر…')}/><button type="button" disabled={!custom.trim()} onClick={()=>{add(custom.trim());setCustom('')}}>{t('Add','إضافة')}</button></div>}</div>
  </div>;
}

function Field({ label, children, hint, className='' }) {
  return <label className={`pb-field ${className}`}><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;
}

function EmptyState({ title, description, action, onClick }) {
  return <div className="pb-empty"><span>＋</span><strong>{title}</strong><p>{description}</p>{action&&<button type="button" className="pb-button pb-button-secondary" onClick={onClick}>{action}</button>}</div>;
}

export default function ProfileBuilder({ db, user, profile, onProfileUpdate, onCompletionChange, catalog=[], go, ar=false, t=(en)=>en, onboarding=false }) {
  const [activeSection,setActiveSection]=useState('overview');
  const [mobileViewport,setMobileViewport]=useState(false);
  const [appVersion,setAppVersion]=useState('—');
  useEffect(()=>{
    let active=true;
    const loadVersion=async()=>{
      try{
        const response=await fetch('/app-version.json',{cache:'no-store',credentials:'same-origin'});
        if(!response.ok)throw new Error('Version metadata unavailable');
        const payload=await response.json();
        let installedVersion='';
        if(detectInstalled()){
          try{installedVersion=localStorage.getItem('forsa-installed-version')||''}catch{}
          try{
            const registration=await navigator.serviceWorker?.getRegistration('/');
            const worker=navigator.serviceWorker?.controller||registration?.active||null;
            const workerInfo=await requestInstalledRelease(worker);
            installedVersion=workerInfo?.version||installedVersion;
          }catch{}
        }
        if(active)setAppVersion(normalizeAppVersion(installedVersion||payload.version||'—'));
      }catch{}
    };
    loadVersion();
    return()=>{active=false};
  },[]);
  const [editorOpen,setEditorOpen]=useState(onboarding);
  const [draft,setDraft]=useState(profile||{});
  const [collections,setCollections]=useState({skills:[],education:[],experience:[],projects:[],certifications:[],languages:[],links:[],availability:[]});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState('');
  const [avatarUrl,setAvatarUrl]=useState('');
  const [resumeUrl,setResumeUrl]=useState('');
  const [skillForm,setSkillForm]=useState({skill_name:'',proficiency:'intermediate'});
  const [skillQuery,setSkillQuery]=useState('');
  const [skillResults,setSkillResults]=useState([]);
  const [skillRecommendations,setSkillRecommendations]=useState([]);
  const [skillSearchLoading,setSkillSearchLoading]=useState(false);
  const [skillSearchError,setSkillSearchError]=useState('');
  const [languageForm,setLanguageForm]=useState({language_name:'',language_other:'',proficiency:'conversational'});
  const [educationForm,setEducationForm]=useState(emptyEducation);
  const [educationEditId,setEducationEditId]=useState('');
  const [educationCountryQuery,setEducationCountryQuery]=useState('');
  const [educationCountryOpen,setEducationCountryOpen]=useState(false);
  const [educationDeleteTarget,setEducationDeleteTarget]=useState(null);
  const educationCountryPickerRef=useRef(null);
  const [programOptions,setProgramOptions]=useState([]);
  const [programLoading,setProgramLoading]=useState(false);
  const [experienceForm,setExperienceForm]=useState(emptyExperience);
  const [experienceEditId,setExperienceEditId]=useState('');
  const [projectForm,setProjectForm]=useState(emptyProject);
  const [projectEditId,setProjectEditId]=useState('');
  const [certForm,setCertForm]=useState(emptyCertification);
  const [certEditId,setCertEditId]=useState('');
  const [socialForm,setSocialForm]=useState(emptySocial);
  const [socialEditId,setSocialEditId]=useState('');
  const [availabilityForm,setAvailabilityForm]=useState(emptyAvailability);
  const [availabilityAvailable,setAvailabilityAvailable]=useState(true);
  const [availabilityEditId,setAvailabilityEditId]=useState('');
  const [suggestionForm,setSuggestionForm]=useState(null);
  const [suggestionSaving,setSuggestionSaving]=useState(false);
  const [preview,setPreview]=useState(false);
  const [privacySlugEditing,setPrivacySlugEditing]=useState(false);
  const editorHistoryRef=useRef(false);
  const profileScrollRef=useRef(0);

  useEffect(()=>{setDraft(profile||{});},[profile]);

  useEffect(()=>{
    if(!educationCountryOpen)return undefined;
    const closeOutside=event=>{
      if(!educationCountryPickerRef.current?.contains(event.target))setEducationCountryOpen(false);
    };
    const closeOnEscape=event=>{
      if(event.key==='Escape'){setEducationCountryOpen(false);setEducationCountryQuery('');}
    };
    document.addEventListener('pointerdown',closeOutside);
    document.addEventListener('focusin',closeOutside);
    document.addEventListener('keydown',closeOnEscape);
    return()=>{
      document.removeEventListener('pointerdown',closeOutside);
      document.removeEventListener('focusin',closeOutside);
      document.removeEventListener('keydown',closeOnEscape);
    };
  },[educationCountryOpen]);

  useEffect(()=>{
    if(!db||activeSection!=='skills'){setSkillResults([]);setSkillRecommendations([]);setSkillSearchError('');return undefined;}
    let live=true;
    const timer=setTimeout(async()=>{
      setSkillSearchLoading(true);setSkillSearchError('');
      try{
        const query=String(skillQuery||'').trim();
        let searchRows=[];
        if(query){
          const safe=query.replace(/[(),.%_*]/g,' ').trim();
          if(safe){
            const result=await db.from('skill_catalog').select('id,name_en,name_ar,aliases,domain_id,category_id,concept_type').eq('active',true)
              .or('name_en.ilike.%'+safe+'%,name_ar.ilike.%'+safe+'%').order('name_en').limit(30);
            if(result.error)throw result.error;
            searchRows=result.data||[];
          }
        }
        if(!live)return;
        setSkillResults(searchRows);
        const selected=collections.skills||[];
        let selectedIds=selected.map(item=>item.skill_id).filter(Boolean);
        let selectedCatalog=[];
        if(selectedIds.length){
          const byId=await db.from('skill_catalog').select('id,domain_id,category_id').in('id',selectedIds).eq('active',true);
          if(byId.error)throw byId.error;
          selectedCatalog.push(...(byId.data||[]));
        }
        const legacyNames=selected.filter(item=>!item.skill_id).map(item=>item.skill_name).filter(Boolean);
        if(legacyNames.length){
          const [en,arRows]=await Promise.all([
            db.from('skill_catalog').select('id,domain_id,category_id').in('name_en',legacyNames).eq('active',true),
            db.from('skill_catalog').select('id,domain_id,category_id').in('name_ar',legacyNames).eq('active',true)
          ]);
          if(en.error)throw en.error;if(arRows.error)throw arRows.error;
          selectedCatalog.push(...(en.data||[]),...(arRows.data||[]));
          selectedIds=[...new Set([...selectedIds,...selectedCatalog.map(item=>item.id)])];
        }
        const relationResults=selectedIds.length?await Promise.all([
          db.from('skill_relations').select('source_skill_id,target_skill_id,relation_type,weight').in('source_skill_id',selectedIds).eq('enabled',true).order('weight',{ascending:false}).limit(80),
          db.from('skill_relations').select('source_skill_id,target_skill_id,relation_type,weight').in('target_skill_id',selectedIds).eq('enabled',true).order('weight',{ascending:false}).limit(80)
        ]):[];
        for(const result of relationResults)if(result.error)throw result.error;
        const scores=new Map();
        for(const result of relationResults)for(const edge of result.data||[]){
          const target=selectedIds.includes(edge.source_skill_id)?edge.target_skill_id:edge.source_skill_id;
          if(!selectedIds.includes(target))scores.set(target,Math.max(scores.get(target)||0,Number(edge.weight)||0.4));
        }
        const categoryIds=[...new Set(selectedCatalog.map(item=>item.category_id).filter(Boolean))];
        const major=String(draft.major||selected[0]?.field_of_study||'').trim();
        let majorDomainIds=[],majorCategoryIds=[];
        if(major.length>=3){
          const safeMajor=major.replace(/[(),.%_*]/g,' ').trim();
          const [domainRows,categoryRows]=await Promise.all([
            db.from('skill_domains').select('id').eq('active',true).or('name_en.ilike.%'+safeMajor+'%,name_ar.ilike.%'+safeMajor+'%').limit(10),
            db.from('skill_categories').select('id').eq('active',true).or('name_en.ilike.%'+safeMajor+'%,name_ar.ilike.%'+safeMajor+'%').limit(10)
          ]);
          if(domainRows.error)throw domainRows.error;if(categoryRows.error)throw categoryRows.error;
          majorDomainIds=(domainRows.data||[]).map(item=>item.id);
          majorCategoryIds=(categoryRows.data||[]).map(item=>item.id);
        }
        const recommendationIds=[...scores.keys()];
        const fetches=[];
        if(recommendationIds.length)fetches.push(db.from('skill_catalog').select('id,name_en,name_ar,aliases,domain_id,category_id').in('id',recommendationIds).eq('active',true).limit(40));
        if(categoryIds.length)fetches.push(db.from('skill_catalog').select('id,name_en,name_ar,aliases,domain_id,category_id').in('category_id',categoryIds).eq('active',true).limit(60));
        if(majorDomainIds.length)fetches.push(db.from('skill_catalog').select('id,name_en,name_ar,aliases,domain_id,category_id').in('domain_id',majorDomainIds).eq('active',true).limit(60));
        if(majorCategoryIds.length)fetches.push(db.from('skill_catalog').select('id,name_en,name_ar,aliases,domain_id,category_id').in('category_id',majorCategoryIds).eq('active',true).limit(40));
        const fetched=fetches.length?await Promise.all(fetches):[];
        for(const result of fetched)if(result.error)throw result.error;
        const merged=new Map();
        for(const result of fetched)for(const item of result.data||[]){
          if(selectedIds.includes(item.id))continue;
          const majorMatch=majorDomainIds.includes(item.domain_id)||majorCategoryIds.includes(item.category_id);
          const categoryMatch=categoryIds.includes(item.category_id);
          const score=Math.max(scores.get(item.id)||0,majorMatch?0.58:0,categoryMatch?0.32:0);
          const previous=merged.get(item.id);
          if(!previous||score>previous.score)merged.set(item.id,{...item,score});
        }
        if(live)setSkillRecommendations([...merged.values()].sort((a,b)=>b.score-a.score||String(a.name_en).localeCompare(String(b.name_en))).slice(0,24));
      }catch(error){if(live){setSkillSearchError(error?.message||t('Could not load skill suggestions.','تعذر تحميل اقتراحات المهارات.'));setSkillResults([]);setSkillRecommendations([]);}}
      finally{if(live)setSkillSearchLoading(false);}
    },180);
    return()=>{live=false;clearTimeout(timer);};
  },[db,activeSection,skillQuery,collections.skills,draft.major]);
  useEffect(()=>{const media=window.matchMedia('(max-width: 820px)');const sync=()=>setMobileViewport(media.matches);sync();media.addEventListener?media.addEventListener('change',sync):media.addListener(sync);return()=>media.removeEventListener?media.removeEventListener('change',sync):media.removeListener(sync)},[]);
  useEffect(()=>{
    const syncEditorHistory=()=>{
      const match=window.location.hash.match(/^#profile-editor\/([^/]+)$/);
      if(match){editorHistoryRef.current=true;setActiveSection(decodeURIComponent(match[1]));setEditorOpen(true);return;}
      if(editorHistoryRef.current){
        editorHistoryRef.current=false;setEditorOpen(false);setDraft(profile||{});setMessage('');
        requestAnimationFrame(()=>window.scrollTo({top:profileScrollRef.current,behavior:'auto'}));
      }
    };
    syncEditorHistory();
    window.addEventListener('popstate',syncEditorHistory);
    window.addEventListener('forsa:profile-home',syncEditorHistory);
    return()=>{window.removeEventListener('popstate',syncEditorHistory);window.removeEventListener('forsa:profile-home',syncEditorHistory)};
  },[profile]);

  const refreshCollections=useCallback(async()=>{
    if(!db||!user?.id)return;
    const [skills,education,experience,projects,certifications,languages,links,availability]=await Promise.all([
      db.from('profile_skills').select('*').eq('user_id',user.id).order('is_featured',{ascending:false}).order('sort_order'),
      db.from('profile_education').select('*').eq('user_id',user.id).order('is_current',{ascending:false}).order('end_year',{ascending:false,nullsFirst:true}),
      db.from('profile_experiences').select('*').eq('user_id',user.id).order('is_current',{ascending:false}).order('start_date',{ascending:false,nullsFirst:true}),
      db.from('profile_projects').select('*').eq('user_id',user.id).order('is_featured',{ascending:false}).order('sort_order'),
      db.from('profile_certifications').select('*').eq('user_id',user.id).order('issue_date',{ascending:false,nullsFirst:true}),
      db.from('profile_languages').select('*').eq('user_id',user.id).order('language_name'),
      db.from('profile_social_links').select('*').eq('user_id',user.id).order('sort_order'),
      db.from('profile_availability').select('*').eq('user_id',user.id).order('day_of_week').order('start_time')
    ]);
    for(const result of [skills,education,experience,projects,certifications,languages,links])if(result.error)throw result.error;
    const availabilityMissing=Boolean(availability.error&&(/does not exist|schema cache|could not find the table/i.test(availability.error.message||'')));
    if(availability.error&&!availabilityMissing)throw availability.error;
    setAvailabilityAvailable(!availabilityMissing);
    const nextCollections={skills:skills.data||[],education:education.data||[],experience:experience.data||[],projects:projects.data||[],certifications:certifications.data||[],languages:languages.data||[],links:links.data||[],availability:availability.data||[]};
    setCollections(nextCollections);
    return nextCollections;
  },[db,user?.id]);

  useEffect(()=>{
    if(!db||!user?.id||!educationForm.institution_source_id){setProgramOptions([]);setProgramLoading(false);return undefined;}
    let active=true;
    setProgramOptions([]);
    setProgramLoading(true);
    db.from('institution_programs').select('program_name,program_name_ar,degree_level').eq('institution_source_id',educationForm.institution_source_id).eq('verified',true).eq('enabled',true).order('program_name')
      .then(({data,error})=>{if(!active)return;setProgramOptions(error?[]:(data||[]));setProgramLoading(false);})
      .catch(()=>{if(active){setProgramOptions([]);setProgramLoading(false);}});
    return()=>{active=false;};
  },[db,user?.id,educationForm.institution_source_id]);

  useEffect(()=>{
    let active=true;
    (async()=>{
      setLoading(true);
      try{
        await refreshCollections();
        if(!active)return;
        if(profile?.avatar_path){const {data}=await db.storage.from('profile-avatars').createSignedUrl(profile.avatar_path,3600);if(active)setAvatarUrl(data?.signedUrl||'');}
        if(profile?.resume_path){const {data}=await db.storage.from('profile-resumes').createSignedUrl(profile.resume_path,3600);if(active)setResumeUrl(data?.signedUrl||'');}
      }catch(error){if(active)setMessage(error.message||t('Could not load your profile data.','تعذر تحميل بيانات الملف الشخصي.'));}
      finally{if(active)setLoading(false)}
    })();
    return()=>{active=false};
  },[refreshCollections,profile?.avatar_path,profile?.resume_path,db]);

  const updateDraft=(key,value)=>setDraft(current=>({...current,[key]:value}));
  const updateCountry=(value)=>setDraft(current=>({...current,country:value.name,country_code:value.code}));
  const skillsText=useMemo(()=>collections.skills.map(item=>item.skill_name).join(', ').slice(0,2000),[collections.skills]);
  const languagesText=useMemo(()=>collections.languages.map(item=>item.language_name).join(', ').slice(0,500),[collections.languages]);
  const progressItems=[
    Boolean(draft.full_name&&draft.country&&draft.user_type&&draft.headline&&draft.summary),
    collections.education.length>0,
    collections.experience.length>0,
    collections.skills.length>=3,
    collections.projects.length>0,
    collections.certifications.length>0,
    collections.languages.length>0,
    collections.links.length>0,
    safeArray(draft.target_opportunity_types).length>0||safeArray(draft.interest_areas).length>0||safeArray(draft.target_roles).length>0||safeArray(draft.target_countries).length>0||safeArray(draft.preferred_work_modes).length>0
  ];
  const completion=Math.round(progressItems.filter(Boolean).length/progressItems.length*100);
  useEffect(()=>{onCompletionChange?.(completion)},[completion,onCompletionChange]);
  const catalogOptions=kind=>catalog.filter(item=>item.kind===kind&&item.enabled).map(item=>item.name).filter(Boolean);
  const normalizedSkill=value=>String(value||'').trim().toLocaleLowerCase();
  const selectedSkillNames=collections.skills.map(item=>normalizedSkill(item.skill_name));
  const visibleSkillSuggestions=skillResults.filter(skill=>!selectedSkillNames.includes(normalizedSkill(skill.name_en))&&!selectedSkillNames.includes(normalizedSkill(skill.name_ar)));
  const visibleSkillRecommendations=skillRecommendations.filter(skill=>!selectedSkillNames.includes(normalizedSkill(skill.name_en))&&!selectedSkillNames.includes(normalizedSkill(skill.name_ar)));
  const majorOptions=[...new Set([...catalogOptions('major'),...taxonomy.majors])];
  const educationOptions=[...new Map([...catalogOptions('education_level').map(value=>[value,{value,label:value}]),...taxonomy.degreeLevels.map(item=>[item.en,{value:item.en,label:item[ar?'ar':'en']}])]).values()];
  const languageOptions=[...new Set([...catalogOptions('language'),...taxonomy.languages])];
  const displayCountry=code=>{const item=countryFor(code);return item?item[ar?'name_ar':'name_en']:code};
  const sectionCounts={education:collections.education.length,experience:collections.experience.length,skills:collections.skills.length,projects:collections.projects.length,certifications:collections.certifications.length,languages:collections.languages.length,links:collections.links.length,availability:collections.availability.length};

  async function runSave(action,success){
    setSaving(true);setMessage('');
    try{
      await action();
      setMessage(success||t('Saved successfully.','تم الحفظ بنجاح.'));
      return true;
    }catch(error){
      setMessage(error?.message||t('Something went wrong. Please try again.','حدث خطأ. حاول مرة أخرى.'));
      return false;
    }finally{setSaving(false)}
  }

  async function saveOverview(event){event?.preventDefault();await runSave(async()=>{
    if(!String(draft.country||'').trim())throw new Error(t('Choose your country before saving your profile.','اختر دولتك قبل حفظ ملفك الشخصي.'));
    const next={...draft,skills:skillsText||draft.skills||'',languages:languagesText||draft.languages||'',country:String(draft.country).trim(),updated_at:new Date().toISOString()};
    const payload={...persistableProfile(next),user_id:user.id};
    const {error}=await db.from('profiles').upsert(payload);if(error)throw error;
    onProfileUpdate?.(next);setDraft(next);
  },t('Profile information saved.','تم حفظ المعلومات الأساسية.'));}

  async function syncProfileFromCollections(records){
    const primary=records.education.find(item=>item.is_current)||records.education[0]||null;
    const patch={
      skills:records.skills.map(item=>item.skill_name).filter(Boolean).join(', ').slice(0,2000),
      languages:records.languages.map(item=>item.language_name).filter(Boolean).join(', ').slice(0,500),
      education_level:primary?.degree_level||'',
      major:primary?.field_of_study||'',
      graduation_year:primary?.end_year?Number(primary.end_year):null,
      institution_name:primary?.institution_name||'',
      institution_country_code:primary?.institution_country_code||'',
      institution_classification:primary?.institution_classification||'',
      institution_ownership:primary?.institution_ownership||'',
      education_history:records.education,
      experience_history:records.experience,
      project_skills:[...new Set(records.projects.flatMap(item=>item.technologies||[]))],
      experience_terms:records.experience.flatMap(item=>[item.role_title,item.organization_name,item.location,item.employment_type,item.description,...(item.skills_used||[])]),
      project_terms:records.projects.flatMap(item=>[item.title,item.role,item.description]),
      certification_terms:records.certifications.flatMap(item=>[item.name,item.issuing_organization,item.description])
    };
    const {error}=await db.from('profiles').upsert({user_id:user.id,skills:patch.skills,languages:patch.languages,education_level:patch.education_level,major:patch.major,graduation_year:patch.graduation_year,institution_name:patch.institution_name,institution_country_code:patch.institution_country_code,institution_classification:patch.institution_classification,institution_ownership:patch.institution_ownership,updated_at:new Date().toISOString()});
    if(error)throw error;
    setDraft(current=>({...current,...patch}));
    onProfileUpdate?.(patch);
  }

  async function addSkillRecord(skill){
    const skillName=skill.name_en||skill.name_ar||'';
    if(!skillName.trim())return;
    if(collections.skills.some(item=>item.skill_id===skill.id||normalizedSkill(item.skill_name)===normalizedSkill(skillName))){
      setMessage(t('This skill is already in your profile.','هذه المهارة موجودة بالفعل في ملفك.'));
      return;
    }
    await saveCollection('profile_skills',{skill_name:skillName,skill_id:skill.id,is_custom:false,proficiency:skillForm.proficiency,is_featured:false,sort_order:collections.skills.length},null,'skills');
  }

  async function saveCollection(table,data,id='',collectionKey=''){
    const saved=await runSave(async()=>{
      const payload={...data,user_id:user.id};
      if(table!=='profile_languages')payload.updated_at=new Date().toISOString();
      const result=id
        ?await db.from(table).update(payload).eq('id',id).eq('user_id',user.id).select('id').maybeSingle()
        :await db.from(table).insert(payload).select('id').single();
      if(result.error)throw result.error;
      if(!result.data)throw new Error(t('This item could not be saved because it no longer exists.','تعذر حفظ هذا العنصر لأنه لم يعد موجودًا.'));
      const refreshed=await refreshCollections();
      await syncProfileFromCollections(refreshed);
    },t('Section saved successfully.','تم حفظ القسم بنجاح.'));
    if(!saved)return;
    if(collectionKey==='education'){setEducationForm(emptyEducation);setEducationEditId('')}
    if(collectionKey==='experience'){setExperienceForm(emptyExperience);setExperienceEditId('')}
    if(collectionKey==='projects'){setProjectForm(emptyProject);setProjectEditId('')}
    if(collectionKey==='certifications'){setCertForm(emptyCertification);setCertEditId('')}
    if(collectionKey==='links'){setSocialForm(emptySocial);setSocialEditId('')}
    if(collectionKey==='skills'){setSkillForm({skill_name:'',proficiency:'intermediate'});setSkillQuery('');}
    if(collectionKey==='languages')setLanguageForm({language_name:'',language_other:'',proficiency:'conversational'});
    if(collectionKey==='availability'){setAvailabilityForm(emptyAvailability);setAvailabilityEditId('');}
  }

  async function deleteCollection(table,id,key,confirmed=false){
    if(!confirmed&&!window.confirm(t('Delete this item?','هل تريد حذف هذا العنصر؟')))return false;
    const deleted=await runSave(async()=>{
      const {data,error}=await db.from(table).delete().eq('id',id).eq('user_id',user.id).select('id').maybeSingle();
      if(error)throw error;
      if(!data)throw new Error(t('This item could not be deleted because it no longer exists.','تعذر حذف هذا العنصر لأنه لم يعد موجودًا.'));
      const refreshed=await refreshCollections();
      await syncProfileFromCollections(refreshed);
    },t('Item deleted.','تم حذف العنصر.'));
    if(!deleted)return false;
    if(key==='education'){setEducationForm(emptyEducation);setEducationEditId('')}
    if(key==='experience'){setExperienceForm(emptyExperience);setExperienceEditId('')}
    if(key==='projects'){setProjectForm(emptyProject);setProjectEditId('')}
    if(key==='certifications'){setCertForm(emptyCertification);setCertEditId('')}
    if(key==='links'){setSocialForm(emptySocial);setSocialEditId('')}
    if(key==='availability'){setAvailabilityForm(emptyAvailability);setAvailabilityEditId('')}
    return true;
  }

  async function savePreferences(){
    await runSave(async()=>{
      const next={...draft,preferred_category:safeArray(draft.target_opportunity_types)[0]||'',updated_at:new Date().toISOString()};
      const {error}=await db.from('profiles').upsert({...persistableProfile(next),user_id:user.id});if(error)throw error;
      setDraft(next);onProfileUpdate?.(next);
    },t('Career preferences saved.','تم حفظ التفضيلات المهنية.'));
  }

  async function savePrivacy(){
    const saved=await runSave(async()=>{
      const visibility=draft.profile_visibility==='public'?'public':'private';
      const slug=(draft.public_profile_slug||'').trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'')||createProfileSlug(draft.full_name,user.id);
      if(visibility==='public'&&!draft.full_name?.trim())throw new Error(t('Add your name before publishing your profile.','أضف اسمك قبل نشر ملفك الشخصي.'));
      const next={...draft,profile_visibility:visibility,public_profile_slug:slug,public_profile_sections:safeArray(draft.public_profile_sections),updated_at:new Date().toISOString()};
      const {error}=await db.from('profiles').upsert({...persistableProfile(next),user_id:user.id});if(error)throw error;
      setDraft(next);onProfileUpdate?.(next);
    },t('Privacy and sharing settings saved.','تم حفظ إعدادات الخصوصية والمشاركة.'));
    if(saved)setPrivacySlugEditing(false);
    return saved;
  }
  const cancelPrivacyChanges=()=>{
    const saved=profile||{};
    setDraft(current=>({...current,profile_visibility:saved.profile_visibility==='public'?'public':'private',public_profile_slug:saved.public_profile_slug||'',public_profile_sections:safeArray(saved.public_profile_sections)}));
    setPrivacySlugEditing(false);
    setPreview(false);
    setMessage('');
  };
  async function suggestInstitution(){
    if(!suggestionForm?.name?.trim())return;
    setSuggestionSaving(true);setMessage('');
    try{
      const {error}=await db.from('institution_suggestions').insert({...suggestionForm,user_id:user.id,name:suggestionForm.name.trim(),website:normalizeUrl(suggestionForm.website)});
      if(error)throw error;
      setSuggestionForm(null);setMessage(t('Your institution suggestion was sent for review.','تم إرسال اقتراح المؤسسة للمراجعة.'));
    }catch(error){setMessage(error.message||t('Could not submit the institution.','تعذر إرسال المؤسسة.'))}
    finally{setSuggestionSaving(false)}
  }

  async function uploadAsset(kind,file){
    if(!file)return;
    const avatar=kind==='avatar';
    const allowed=avatar?['image/jpeg','image/png','image/webp']:['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const max=avatar?3*1024*1024:8*1024*1024;
    if(!allowed.includes(file.type))throw new Error(avatar?t('Use a JPG, PNG or WEBP image.','استخدم صورة JPG أو PNG أو WEBP.'):t('Upload a PDF, DOC or DOCX file.','ارفع ملف PDF أو DOC أو DOCX.'));
    if(file.size>max)throw new Error(avatar?t('Image size must be 3 MB or less.','حجم الصورة يجب ألا يتجاوز 3 ميجابايت.'):t('CV size must be 8 MB or less.','حجم السيرة الذاتية يجب ألا يتجاوز 8 ميجابايت.'));
    const bucket=avatar?'profile-avatars':'profile-resumes';
    const ext=file.name.split('.').pop()?.toLowerCase()|| (avatar?'jpg':'pdf');
    const path=`${user.id}/${kind}-${Date.now()}.${ext}`;
    const {error}=await db.storage.from(bucket).upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;
    const field=avatar?'avatar_path':'resume_path';
    const oldPath=draft[field];
    const next={...draft,[field]:path,updated_at:new Date().toISOString()};
    const {error:saveError}=await db.from('profiles').upsert({...persistableProfile(next),user_id:user.id});if(saveError)throw saveError;
    if(oldPath)await db.storage.from(bucket).remove([oldPath]);
    const {data:signed}=await db.storage.from(bucket).createSignedUrl(path,3600);
    if(avatar)setAvatarUrl(signed?.signedUrl||'');else setResumeUrl(signed?.signedUrl||'');
    setDraft(next);onProfileUpdate?.(next);
  }

  function selectInstitution(target,item){
    if(target==='overview'){
      setDraft(current=>({...current,institution_name:item.name_en||item.name,institution_country_code:item.country_code||'',institution_classification:item.classification||'',institution_ownership:item.ownership||''}));
    }else{
      const nextName=item.name_ar&&ar?item.name_ar:(item.name_en||item.name);
      const nextNameEn=item.name_en||item.name;
      const nextSourceId=item.source_id||item.id||'';
      setEducationForm(current=>{
        const institutionChanged=current.institution_source_id!==nextSourceId||current.institution_name_en!==nextNameEn;
        return {...current,institution_name:nextName,institution_name_en:nextNameEn,institution_country_code:item.country_code||current.institution_country_code||'',institution_source_id:nextSourceId,institution_logo_url:item.institution_logo_url||item.image_url||'',institution_website:item.website||'',institution_city:item.city||'',institution_classification:item.classification||'',institution_ownership:item.ownership||'',field_of_study:institutionChanged?'':current.field_of_study};
      });
      setProgramOptions([]);
      setEducationCountryQuery('');
      setEducationCountryOpen(false);
    }
  }

  function editEducation(item){setEducationEditId(item.id);setEducationForm({...emptyEducation,...item,gpa:item.gpa??'',start_year:formatYear(item.start_year),end_year:formatYear(item.end_year)});setEducationCountryQuery('');setEducationCountryOpen(false);setEducationDeleteTarget(null);setActiveSection('education');}
  function editExperience(item){setExperienceEditId(item.id);setExperienceForm({...item,start_date:item.start_date||'',end_date:item.end_date||'',skills_used:safeArray(item.skills_used)});setActiveSection('experience');}
  function editProject(item){setProjectEditId(item.id);setProjectForm({...item,technologies:(item.technologies||[]).join(', '),start_date:item.start_date||'',end_date:item.end_date||''});setActiveSection('projects');}
  function editCertification(item){setCertEditId(item.id);setCertForm({...item,issue_date:item.issue_date||'',expiry_date:item.expiry_date||''});setActiveSection('certifications');}
  function editSocial(item){setSocialEditId(item.id);setSocialForm({...item});setActiveSection('links');}
  function editAvailability(item){setAvailabilityEditId(item.id);setAvailabilityForm({...item,day_of_week:String(item.day_of_week),start_time:String(item.start_time||'').slice(0,5),end_time:String(item.end_time||'').slice(0,5)});setActiveSection('availability');}
  const sectionTitle=sectionDefinitions.find(item=>item[0]===activeSection)?.[ar?2:1]||t('My professional profile','ملفي المهني');
  const labelOption=(items,value)=>items.find(item=>item.value===value)?.[ar?'ar':'en']||value;
  const toggleValue=(field,value)=>updateDraft(field,safeArray(draft[field]).includes(value)?safeArray(draft[field]).filter(item=>item!==value):[...safeArray(draft[field]),value]);
  const textField=(label,key,placeholder='',props={})=><Field label={label}><input value={draft[key]||''} placeholder={placeholder} onChange={event=>updateDraft(key,event.target.value)} {...props}/></Field>;
  const openEditor=(section='overview')=>{
    if(mobileViewport&&!onboarding){
      const url=window.location.pathname+window.location.search+'#profile-editor/'+encodeURIComponent(section);
      if(!editorHistoryRef.current){profileScrollRef.current=window.scrollY;window.history.pushState({...window.history.state,forsaProfileEditor:true},'',url);editorHistoryRef.current=true;}
      else window.history.replaceState({...window.history.state,forsaProfileEditor:true},'',url);
    }
    setActiveSection(section);setMessage('');setEditorOpen(true);window.scrollTo({top:0,behavior:'auto'});
  };
  const closeEditor=()=>{
    if(mobileViewport&&!onboarding&&editorHistoryRef.current&&window.location.hash.startsWith('#profile-editor/')){window.history.back();return;}
    setDraft(profile||{});setEditorOpen(false);setMessage('');window.scrollTo({top:profileScrollRef.current,behavior:'auto'});
  };
  const publicProfileUrl=()=>(typeof window!=='undefined'?window.location.origin:'')+'/profile/'+encodeURIComponent(draft.public_profile_slug||createProfileSlug(draft.full_name,user?.id));
  const copyPublicProfileLink=async()=>{
    if(draft.profile_visibility!=='public'){setMessage(t('Your profile is private. Make it public to create a shareable link.','ملفك الشخصي خاص. اجعله عامًا لإنشاء رابط قابل للمشاركة.'));return;}
    if(!draft.public_profile_slug){setMessage(t('Save your privacy settings to create the public profile link.','احفظ إعدادات الخصوصية لإنشاء رابط الملف العام.'));return;}
    try{await navigator.clipboard.writeText(publicProfileUrl());setMessage(t('Profile link copied.','تم نسخ رابط الملف الشخصي.'));}
    catch{setMessage(t('Could not copy the profile link.','تعذر نسخ رابط الملف الشخصي.'));}
  };
  const sharePublicProfileLink=async()=>{
    if(draft.profile_visibility!=='public'){setMessage(t('Your profile is private. Make it public to create a shareable link.','ملفك الشخصي خاص. اجعله عامًا لإنشاء رابط قابل للمشاركة.'));return;}
    if(!draft.public_profile_slug){setMessage(t('Save your privacy settings to create the public profile link.','احفظ إعدادات الخصوصية لإنشاء رابط الملف العام.'));return;}
    const url=publicProfileUrl();
    try{if(navigator.share)await navigator.share({title:draft.full_name||'FORSA Professional Profile',url});else await copyPublicProfileLink();}
    catch(error){if(error?.name!=='AbortError')setMessage(t('Unable to share this profile right now.','تعذرت مشاركة الملف الشخصي حاليًا.'));}
  };
  const preferenceTags=[
    ...safeArray(draft.target_opportunity_types),
    ...safeArray(draft.interest_areas),
    ...safeArray(draft.target_roles),
    ...safeArray(draft.target_countries),
    ...safeArray(draft.preferred_work_modes)
  ];
  const availabilitySelected=
    safeArray(draft.target_opportunity_types).length>0||
    safeArray(draft.preferred_work_modes).length>0||
    safeArray(draft.target_roles).length>0||
    safeArray(draft.interest_areas).length>0;
  const universityValue=draft.institution_name||collections.education[0]?.institution_name||'';
  const locationValue=[draft.city,draft.country].filter(Boolean).join('، ');
  const experienceValue=Number(draft.experience_years)>0
    ? String(draft.experience_years)+' '+t('years of experience','سنوات خبرة')
    : collections.experience.length>0
      ? String(collections.experience.length)+' '+t('experience records','خبرات')
      : t('No work experience added','لم تتم إضافة خبرات عمل');
  const quickInformation=[
    {key:'university',label:t('University','الجامعة'),value:universityValue||t('Not specified','غير محدد'),icon:'graduation',tone:'brand'},
    {key:'location',label:t('Location','الموقع'),value:locationValue||t('Not specified','غير محدد'),icon:'map-pin',tone:'brand'},
    {key:'experience',label:t('Experience','الخبرة'),value:experienceValue,icon:'briefcase',tone:'brand'},
    {key:'availability',label:t('Opportunity availability','التوفر للفرص'),value:availabilitySelected?t('Open to opportunities','متاح للفرص'):t('Not specified','لم يتم تحديد التوفر'),icon:'clock',tone:'brand'}
  ];

  if(loading)return <div className="pb-loading"><span className="pb-spinner"/>{t('Loading your professional profile…','جاري تحميل ملفك المهني…')}</div>;

  if(mobileViewport&&!editorOpen&&!onboarding){
    const accountHandle=draft.public_profile_slug||user?.email?.split('@')[0]||user?.id?.slice(0,8)||'—';
    const groupItems=[
{key:'experience-projects',icon:'briefcase',title:t('Experience & projects','الخبرات والمشاريع'),description:t('Work, volunteering and projects','العمل والتطوع والمشاريع'),count:sectionCounts.experience+sectionCounts.projects,section:'experience',tone:'brand'},
      {key:'education-certifications',icon:'graduation',title:t('Education & certificates','التعليم والشهادات'),description:t('Degrees and professional credentials','المؤهلات والاعتمادات المهنية'),count:sectionCounts.education+sectionCounts.certifications,section:'education',tone:'brand'},
      {key:'languages',icon:'language',title:t('Languages','اللغات'),description:t('Languages and proficiency levels','اللغات ومستويات الإتقان'),count:sectionCounts.languages,section:'languages',tone:'brand'},
      {key:'social-links',icon:'external',title:t('Social links','مواقع التواصل الاجتماعي'),description:t('LinkedIn, GitHub, portfolio and more','لينكدإن وGitHub ومعرض الأعمال وغيرها'),count:sectionCounts.links,section:'links',tone:'brand'},
      {key:'availability',icon:'calendar',title:t('Availability','أوقات التفرغ'),description:t('Days and time windows when you are available','الأيام والفترات الزمنية المتاحة لك'),count:sectionCounts.availability,section:'availability',tone:'brand'},
      {key:'settings',icon:'settings',title:t('Settings','الإعدادات'),description:t('Privacy and profile visibility','الخصوصية وظهور الملف'),count:0,section:'privacy',tone:'brand'}
    ];
    const workspaceGroups=[
      {key:'work-management',title:t('Work management','إدارة العمل'),items:[
        ['dashboard','grid',t('Dashboard','لوحة التحكم'),t('Your activity and next steps','نشاطك وخطواتك القادمة')],
        ['applications','file',t('Applications','التقديمات'),t('Track your applications','تابع طلبات التقديم')],
        ['calendar','calendar',t('Calendar','التقويم'),t('Upcoming opportunity deadlines','مواعيد انتهاء الفرص')],
        ['notifications','bell',t('Notifications','التنبيهات'),t('Updates and reminders','التحديثات والتذكيرات')]
      ]}
    ];
    return <div className="profile-builder pb-mobile-overview" dir={ar?'rtl':'ltr'}>
      <section className="pb-ref-hero">
        <div className="pb-ref-avatar-wrap">
          <div className="pb-ref-avatar">
            {avatarUrl?<img src={avatarUrl} alt={t('Profile picture','الصورة الشخصية')}/>:<span>{(draft.full_name||user?.email||'F').trim().charAt(0).toUpperCase()}</span>}
          </div>
          <label className="pb-ref-avatar-edit" title={t('Change profile picture','تغيير الصورة الشخصية')}>
            <ProfileActionIcon name="edit" size={15}/>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>runSave(()=>uploadAsset('avatar',event.target.files?.[0]),t('Profile picture updated.','تم تحديث الصورة الشخصية.'))}/>
          </label>
        </div>
        <div className="pb-ref-identity">
          <span className="pb-ref-kicker">{t('YOUR PROFESSIONAL PROFILE','ملفك المهني')}</span>
          <h1>{draft.full_name||user?.email?.split('@')[0]||t('Add your name','أضف اسمك')}</h1>
          {draft.headline
            ? <span className="pb-ref-headline">{draft.headline}</span>
            : <button type="button" className="pb-ref-add-headline" onClick={()=>openEditor('overview')}>{t('Add your professional headline','أضف المسمى المهني')}</button>}
        </div>
        <div className="pb-ref-progress">
          <div className="pb-ref-progress-copy"><span>{t('Profile completion','اكتمال الملف')}</span><strong>{completion}%</strong></div>
          <div className="pb-ref-progress-track"><span style={{width:completion+'%'}}/></div>
          <button type="button" onClick={()=>openEditor('overview')}>{t('Complete your profile','أكمل ملفك')}</button>
        </div>
      </section>

      <div className="pb-ref-username-row">
        <span className="pb-ref-username-label">{draft.public_profile_slug?t('Profile link','رابط الملف الشخصي'):t('Account username','معرّف الحساب')}</span>
        <b dir="ltr">@{accountHandle}</b>
        <button type="button" onClick={copyPublicProfileLink} aria-label={t('Copy profile link','نسخ رابط الملف الشخصي')}><ProfileActionIcon name="copy" size={16}/></button>
        {draft.public_profile_slug&&<a href={'/profile/'+encodeURIComponent(draft.public_profile_slug)}>{t('View profile','عرض الملف')}<AdminIcon name="external" size={13}/></a>}
        {!draft.public_profile_slug&&<button type="button" className="pb-ref-username-setup" onClick={()=>openEditor('privacy')}>{t('Set up','إعداد')}</button>}
      </div>

      {message&&<div className="pb-ref-message" role="status">{message}</div>}

      <section className="pb-ref-card pb-ref-about">
        <div className="pb-ref-card-heading">
          <div className="pb-ref-heading-title"><span className="pb-ref-heading-mark"/><h2>{t('About me','عني')}</h2></div>
          <span className="pb-ref-heading-icon"><AdminIcon name="user" size={20}/></span>
        </div>
        <div className="pb-ref-about-email">
          <AdminIcon name="mail" size={18}/>
          <span dir="ltr">{user?.email||t('Email not available','البريد الإلكتروني غير متاح')}</span>
        </div>
        {draft.summary
          ? <p className="pb-ref-summary">{draft.summary}</p>
          : <button type="button" className="pb-ref-inline-add" onClick={()=>openEditor('overview')}>{t('Add a short introduction about yourself','أضف نبذة مختصرة عن نفسك')}</button>}
      </section>

      <section className="pb-ref-card pb-ref-quick-info">
        <div className="pb-ref-card-heading">
          <div className="pb-ref-heading-title"><span className="pb-ref-heading-mark"/><h2>{t('Quick information','معلومات سريعة')}</h2></div>
        </div>
        <div className="pb-ref-info-list">
          {quickInformation.map(item=><div className={'pb-ref-info-row tone-'+item.tone} key={item.key}>
            <span className="pb-ref-info-icon"><AdminIcon name={item.icon} size={21}/></span>
            <span className="pb-ref-info-copy"><small>{item.label}</small><strong>{item.value}</strong></span>
          </div>)}
        </div>
      </section>

      <section className="pb-ref-card pb-ref-skills">
        <div className="pb-ref-card-heading">
          <div className="pb-ref-heading-title"><span className="pb-ref-heading-mark"/><h2>{t('Skills','المهارات')}</h2></div>
          <button type="button" className="pb-ref-view-all" onClick={()=>openEditor('skills')}>{t('View all','عرض الكل')}<AdminIcon name="arrow" size={15}/></button>
        </div>
        {collections.skills.length>0
          ? <div className="pb-ref-skill-list">{collections.skills.slice(0,12).map(item=><span className="pb-ref-skill-chip" key={item.id||item.skill_name}>{item.skill_name}</span>)}{collections.skills.length>12&&<button type="button" className="pb-ref-more-skills" onClick={()=>openEditor('skills')}>+{collections.skills.length-12} {t('more','المزيد')}</button>}</div>
          : <div className="pb-ref-empty"><span>{t('Add the skills that best describe your abilities.','أضف المهارات التي تعبّر عن قدراتك.')}</span><button type="button" onClick={()=>openEditor('skills')}><ProfileActionIcon name="plus" size={15}/>{t('Add your first skill','أضف أول مهارة')}</button></div>}
      </section>
<section className="pb-ref-card pb-ref-groups">
        <div className="pb-ref-card-heading">
          <div className="pb-ref-heading-title"><span className="pb-ref-heading-mark"/><h2>{t('Profile sections','أقسام الملف')}</h2></div>
        </div>
        <div className="pb-ref-group-list">
          {groupItems.map(item=><button type="button" className="pb-ref-group-row" key={item.key} onClick={()=>openEditor(item.section)} aria-label={t('Open ','فتح ')+item.title}>
            <span className={'pb-ref-group-icon tone-'+item.tone}><AdminIcon name={item.icon} size={20}/></span>
            <span className="pb-ref-group-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
            {item.count>0&&<span className="pb-ref-group-count">{item.count}</span>}
            <span className="pb-ref-group-arrow"><AdminIcon name="arrow" size={17}/></span>
          </button>)}
        </div>
      </section>
      <section className="pb-ref-card pb-ref-workspace" aria-label={t('Your workspace','مساحة عملك')}>
        <div className="pb-ref-card-heading">
          <div className="pb-ref-heading-title"><span className="pb-ref-heading-mark"/><h2>{t('Your workspace','مساحة عملك')}</h2></div>
          <span className="pb-ref-heading-icon"><AdminIcon name="grid" size={20}/></span>
        </div>
        <p className="pb-ref-workspace-intro">{t('All your essential tools, clearly organized in one place.','كل أدواتك الأساسية مرتبة وواضحة في مكان واحد.')}</p>
        {workspaceGroups.map(group=><section className="pb-ref-workspace-group" key={group.key}>
          <h3>{group.title}</h3>
          <div className="pb-ref-workspace-grid">
            {group.items.map(([id,icon,label,description])=><button type="button" key={id} className="pb-ref-workspace-link" onClick={()=>go?.(id)}>
              <span className="pb-ref-workspace-icon"><AdminIcon name={icon} size={18}/></span>
              <span className="pb-ref-workspace-copy"><strong>{label}</strong><small>{description}</small></span>
              <span className="pb-ref-workspace-arrow"><AdminIcon name="arrow" size={15}/></span>
            </button>)}
          </div>
        </section>)}
      </section>
      <section className="pb-ref-card pb-ref-about-forrsa">
        <button type="button" className="pb-ref-workspace-link" onClick={()=>go?.('about')}>
          <span className="pb-ref-workspace-icon"><ProfileActionIcon name="info" size={18}/></span>
          <span className="pb-ref-workspace-copy"><strong>{t('About FORSA','عن فرصة')}</strong><small>{t('Learn about the platform, its mission and how it works','تعرف على المنصة ورسالتها وكيف تعمل')}</small></span>
          <span className="pb-ref-workspace-arrow"><AdminIcon name="arrow" size={15}/></span>
        </button>
      </section>
      <section className="pb-ref-card pb-ref-app-version"><div className="pb-ref-workspace-link"><span className="pb-ref-workspace-icon"><AdminIcon name="download" size={18}/></span><span className="pb-ref-workspace-copy"><strong>{t('App version','إصدار التطبيق')}</strong><small>FORSA v{appVersion}</small></span></div></section>
    </div>;
  }

  return <div className={'profile-builder '+(mobileViewport&&editorOpen&&!onboarding?'pb-mobile-editor-mode ':'')+(activeSection==='privacy'?'pb-privacy-mode':'')} dir={ar?'rtl':'ltr'}>
    {mobileViewport&&editorOpen&&!onboarding&&activeSection!=='privacy'&&<div className="pb-mobile-editor-head"><button type="button" onClick={closeEditor}><span aria-hidden="true">‹</span>{t('Back to profile','العودة للملف')}</button><div><small>{t('PROFILE EDITOR','محرر الملف الشخصي')}</small><strong>{sectionTitle}</strong></div></div>}
    <section className="pb-hero">
      <div className="pb-hero-main">
        <div className="pb-avatar-wrap">
          {avatarUrl?<img src={avatarUrl} alt={t('Profile picture','الصورة الشخصية')}/>:<span>{(draft.full_name||user?.email||'F').trim().charAt(0).toUpperCase()}</span>}
          <label className="pb-avatar-edit" title={t('Change profile picture','تغيير الصورة الشخصية')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>runSave(()=>uploadAsset('avatar',event.target.files?.[0]),t('Profile picture updated.','تم تحديث الصورة الشخصية.'))}/></label>
        </div>
        <div className="pb-hero-copy">
          <span className="pb-eyebrow">{t('YOUR PROFESSIONAL PROFILE','ملفك المهني')}</span>
          <h1>{draft.full_name||user?.email?.split('@')[0]||t('Your name','اسمك')}</h1>
          <p>{draft.headline||t('Add a professional headline that describes you.','أضف عنوانًا مهنيًا يعرّف الآخرين بك.')}</p>
          <div className="pb-hero-meta"><span>{userTypeLabel(draft.user_type,ar)||t('Choose your current status','حدد حالتك الحالية')}</span>{draft.country&&<span>{draft.country}</span>}{draft.city&&<span>{draft.city}</span>}</div>
        </div>
      </div>
      <div className="pb-completion"><div className="pb-completion-top"><span>{t('Profile strength','اكتمال الملف')}</span><strong>{completion}%</strong></div><div className="pb-progress"><span style={{width:`${completion}%`}}/></div><small>{t('A complete profile helps us find more relevant opportunities.','الملف المكتمل يساعدنا في ترشيح فرص أكثر ملاءمة لك.')}</small></div>
    </section>

    <div className="pb-workspace">
      <aside className="pb-sidebar" aria-label={t('Profile sections','أقسام الملف')}>
        {sectionDefinitions.map(([key,en,arLabel,icon])=><button type="button" key={key} className={`pb-nav-item ${activeSection===key?'active':''}`} onClick={()=>{setActiveSection(key);setMessage('')}}><span className="pb-nav-icon" aria-hidden="true"><AdminIcon name={icon} size={18}/></span><span>{t(en,arLabel)}</span>{sectionCounts[key]>0&&<small>{sectionCounts[key]}</small>}</button>)}
        <div className="pb-sidebar-note"><strong>{t('Your next step','خطوتك القادمة')}</strong><p>{t('Add your skills and projects to improve opportunity matching.','أضف مهاراتك ومشاريعك لتحسين ترشيحات الفرص.')}</p></div>
      </aside>

      <section className="pb-main">
        {activeSection==='privacy'?<div className="pb-privacy-page-heading">
          <div className="pb-privacy-heading-copy">
            <div className="pb-privacy-breadcrumb"><span>{t('Profile settings','إعدادات الملف الشخصي')}</span><span aria-hidden="true">›</span><strong>{t('Privacy & sharing','الخصوصية والمشاركة')}</strong></div>
            <div className="pb-privacy-title-row"><span className="pb-privacy-title-icon"><PrivacyIcon name="shield" size={29}/></span><div><h2>{t('Privacy & sharing','الخصوصية والمشاركة')}</h2><p>{t('Control who can see your profile and information.','تحكم في من يمكنه رؤية معلوماتك ومشاركتها.')}</p></div></div>
          </div>
          <div className="pb-privacy-header-actions">
            <button type="button" className="pb-privacy-header-button" onClick={()=>{setPreview(false);setPrivacySlugEditing(false);if(mobileViewport&&!onboarding&&editorOpen){closeEditor();return;}setActiveSection('overview');setMessage('');}}><PrivacyIcon name="back" size={17}/>{t('Back','العودة')}</button>
            <button type="button" className="pb-privacy-header-button is-primary" onClick={()=>setPreview(value=>!value)}><PrivacyIcon name="eye" size={17}/>{preview?t('Edit settings','تعديل الإعدادات'):t('Preview profile','معاينة الملف')}</button>
          </div>
        </div>:<div className="pb-section-heading"><div><span className="pb-eyebrow">{t('PROFILE BUILDER','منشئ الملف الشخصي')}</span><h2>{sectionTitle}</h2></div><div className="pb-heading-actions"><button type="button" className="pb-button pb-button-ghost" onClick={()=>setPreview(value=>!value)}>{preview?t('Edit profile','تعديل الملف'):t('Preview profile','معاينة الملف')}</button></div></div>}
        {message&&<div className={`pb-message ${/error|could not|تعذر|خطأ/i.test(message)?'is-error':'is-success'}`} role="status">{message}</div>}

        {preview?<section className="pb-card pb-preview-card"><div className="pb-preview-top">{avatarUrl?<img src={avatarUrl} alt=""/>:<span className="pb-preview-avatar">{(draft.full_name||'F').charAt(0)}</span>}<div><h3>{draft.full_name||t('Your name','اسمك')}</h3><p>{draft.headline}</p><small>{[draft.city,draft.country].filter(Boolean).join(' · ')}</small></div></div><p className="pb-preview-summary">{draft.summary||t('Your professional summary will appear here.','ستظهر نبذتك المهنية هنا.')}</p><h4>{t('Top skills','أهم المهارات')}</h4><div className="pb-chip-list">{collections.skills.filter(item=>item.is_featured).map(item=><span className="pb-chip" key={item.id}>{item.skill_name}</span>)}</div><h4>{t('Featured projects','المشاريع المميزة')}</h4><div className="pb-preview-projects">{collections.projects.filter(item=>item.is_featured).map(item=><article key={item.id}><strong>{item.title}</strong><p>{item.description}</p></article>)}</div><h4>{t('Education','التعليم')}</h4>{collections.education.map(item=><p className="pb-preview-line" key={item.id}>{item.degree_level} · {item.institution_name} · {item.field_of_study}</p>)}<h4>{t('Experience','الخبرات')}</h4>{collections.experience.map(item=><p className="pb-preview-line" key={item.id}>{item.role_title}{item.organization_name?` · ${item.organization_name}`:''}</p>)}<h4>{t('Professional links','الروابط المهنية')}</h4><div className="pb-project-links">{collections.links.map(item=><a key={item.id} href={item.url} target="_blank" rel="noreferrer">{item.label||item.platform} ↗</a>)}</div><p className="pb-preview-private">{t('This is a private preview. Your profile is not publicly listed.','هذه معاينة خاصة. ملفك غير منشور للعامة.')}</p></section>:<>

        {activeSection==='overview'&&<>
          <form className="pb-card" onSubmit={saveOverview}>
            <div className="pb-card-heading"><div><h3>{t('Basic information','المعلومات الأساسية')}</h3><p>{t('Tell us who you are and what you do.','عرّفنا بنفسك وبالمجال الذي تعمل أو تدرس فيه.')}</p></div><span className="pb-step-tag">01</span></div>
            <div className="pb-form-grid">
              {textField(t('Full name','الاسم الكامل'),'full_name',t('Your full name','اكتب اسمك بالكامل'),{maxLength:120,required:true})}
              <Field label={t('Current status','حالتك الحالية')}><select value={draft.user_type||''} onChange={event=>updateDraft('user_type',event.target.value)} required><option value="">{t('Choose your status','اختر حالتك')}</option>{taxonomy.userTypes.map(item=><option key={item.value} value={item.value}>{item[ar?'ar':'en']}</option>)}</select></Field>
              {draft.user_type==='other'&&textField(t('Please specify','حدد حالتك'),'other_user_type',t('Write your status','اكتب حالتك'),{maxLength:100,required:true})}
              <Field label={t('Country','الدولة')}><CountryInput value={draft.country} code={draft.country_code} onChange={updateCountry} ar={ar} t={t}/></Field>
              {textField(t('City','المدينة'),'city',t('Your city','مدينتك'),{maxLength:120})}
              <Field label={t('Professional headline','المسمى أو العنوان المهني')} className="pb-field-wide"><input value={draft.headline||''} maxLength={180} onChange={event=>updateDraft('headline',event.target.value)} placeholder={t('e.g. Computer Science Student | Aspiring Data Analyst','مثال: طالب علوم حاسب | مهتم بتحليل البيانات')}/><small>{t('A short line that appears under your name.','جملة قصيرة تظهر أسفل اسمك.')}</small></Field>
              <Field label={t('Professional summary','نبذة تعريفية')} className="pb-field-wide"><textarea rows="5" maxLength={3000} value={draft.summary||''} onChange={event=>updateDraft('summary',event.target.value)} placeholder={t('Write about your background, strengths and ambitions…','اكتب نبذة عن خلفيتك ونقاط قوتك وطموحاتك…')}/><small>{(draft.summary||'').length}/3000</small></Field>
              <Field label={t('Current university or institution (optional)','الجامعة أو المؤسسة الحالية (اختياري)')} className="pb-field-wide"><InstitutionPicker value={draft.institution_name} countryCode={draft.institution_country_code||draft.country_code} onSelect={item=>selectInstitution('overview',item)} ar={ar} t={t} onSuggest={(name,country)=>setSuggestionForm({...emptySuggestion,name,country_code:country||draft.institution_country_code||draft.country_code||'EG'})}/><small>{t('Search official Egyptian institutions and global academic directories.','ابحث في المؤسسات المصرية الرسمية والدليل الأكاديمي العالمي.')}</small></Field>
              <Field label={t('Education level','المرحلة التعليمية')}><select value={draft.education_level||''} onChange={event=>updateDraft('education_level',event.target.value)}><option value="">{t('Select education level','اختر المرحلة التعليمية')}</option>{educationOptions.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
              <Field label={t('Major / Field of study','التخصص الدراسي')}><input list="pb-major-options" value={draft.major||''} onChange={event=>updateDraft('major',event.target.value)} placeholder={t('Search or enter your major','ابحث أو اكتب تخصصك')}/><datalist id="pb-major-options">{majorOptions.map(value=><option key={value} value={value}/>)}</datalist></Field>
              <Field label={t('Graduation year','سنة التخرج')}><input type="number" min="1950" max="2200" value={draft.graduation_year??''} onChange={event=>updateDraft('graduation_year',event.target.value===''?null:Number(event.target.value))} placeholder="2027"/></Field>
              <Field label={t('Years of experience','سنوات الخبرة')}><input type="number" min="0" max="80" value={draft.experience_years??''} onChange={event=>updateDraft('experience_years',event.target.value===''?null:Number(event.target.value))} placeholder="0"/></Field>
            </div>
            <div className="pb-card-footer"><span>{t('Your information is private by default.','بياناتك خاصة افتراضيًا.')}</span><button className="pb-button" disabled={saving}>{saving?t('Saving…','جاري الحفظ…'):t('Save changes','حفظ التعديلات')}</button></div>
          </form>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Your CV / Resume','السيرة الذاتية')}</h3><p>{t('Keep a recent CV ready for applications. PDF, DOC or DOCX · max 8 MB.','احتفظ بسيرة ذاتية محدثة للتقديم. PDF أو DOC أو DOCX · بحد أقصى 8 ميجابايت.')}</p></div><span className="pb-step-tag">02</span></div><div className="pb-upload-row"><div className="pb-upload-icon">PDF</div><div className="pb-upload-copy"><strong>{draft.resume_path?t('Resume uploaded','تم رفع السيرة الذاتية'):t('No resume uploaded yet','لم ترفع سيرة ذاتية بعد')}</strong><small>{draft.resume_path?t('Your file is stored privately and only you can access it.','ملفك محفوظ بشكل خاص ولا يمكن لأحد غيرك الوصول إليه.'):t('Upload your latest CV to keep it ready.','ارفع أحدث نسخة من سيرتك الذاتية لتكون جاهزة.')}</small></div><div className="pb-upload-actions">{resumeUrl&&<a className="pb-button pb-button-secondary" href={resumeUrl} target="_blank" rel="noreferrer">{t('View CV','عرض السيرة')}</a>}<label className="pb-button pb-button-secondary">{t('Upload CV','رفع السيرة')}<input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event=>runSave(()=>uploadAsset('resume',event.target.files?.[0]),t('Resume uploaded successfully.','تم رفع السيرة الذاتية بنجاح.'))}/></label></div></div></section>
        </>}

        {activeSection==='education'&&<>
          <section className="pb-card">
            <div className="pb-card-heading"><div><h3>{t('Education history','المؤهلات التعليمية')}</h3><p>{t('Your university and academic qualifications.','جامعتك ومؤهلاتك الأكاديمية.')}</p></div><span className="pb-step-tag">{collections.education.length}</span></div>
            {collections.education.length?collections.education.map(item=><article className="pb-record pb-education-record" key={item.id}>
              <div className="pb-institution-mark">
                <span className="pb-institution-mark-fallback" style={{display:item.institution_logo_url?'none':'grid'}}>{(item.institution_name_en||item.institution_name||'U').trim().charAt(0).toUpperCase()}</span>
                {item.institution_logo_url&&<img src={item.institution_logo_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={event=>{event.currentTarget.hidden=true;const fallback=event.currentTarget.previousElementSibling;if(fallback)fallback.style.display='grid';}}/>}
              </div>
              <div className="pb-record-body">
                <strong>{item.degree_level||t('Education','التعليم')} {item.field_of_study&&'· '+item.field_of_study}</strong>
                <p>{item.institution_name||t('Institution not specified','لم تحدد المؤسسة')}</p>
                {(item.institution_city||item.institution_country_code)&&<small className="pb-education-location">{item.institution_city&&<span>{item.institution_city}</span>}{item.institution_country_code&&<span className="pb-education-country"><img className="pb-country-flag" src={countryFlag(item.institution_country_code)} alt="" loading="lazy"/> {displayCountry(item.institution_country_code)}</span>}</small>}
                {item.institution_website&&<a className="pb-record-link" href={item.institution_website} target="_blank" rel="noreferrer">{t('Official website','الموقع الرسمي')}</a>}
                <small>{[item.start_year,item.is_current?t('Present','حتى الآن'):item.end_year].filter(Boolean).join(' – ')}{(item.gpa??item.grade)!==''&&(item.gpa??item.grade)!=null?' · '+t('GPA','المعدل')+': '+(item.gpa??item.grade)+'/4':''}</small>
                {item.description&&<p className="pb-record-description">{item.description}</p>}
              </div>
              <div className="pb-record-actions">
                <button type="button" className="pb-icon-button" aria-label={t('Edit education','تعديل المؤهل')} title={t('Edit','تعديل')} onClick={()=>editEducation(item)}><ProfileActionIcon name="edit" size={15}/></button>
                <button type="button" className="pb-icon-button danger" aria-label={t('Delete education','حذف المؤهل')} title={t('Delete','حذف')} onClick={()=>setEducationDeleteTarget(item)}><AdminIcon name="trash" size={15}/></button>
              </div>
            </article>):<EmptyState title={t('Add your education','أضف مؤهلاتك التعليمية')} description={t('Start with your current or most recent qualification.','ابدأ بمؤهلك الحالي أو الأحدث.')} />}
          </section>
          <section className="pb-card">
            <div className="pb-card-heading"><div><h3>{educationEditId?t('Edit education','تعديل المؤهل'):t('Add education','إضافة مؤهل تعليمي')}</h3><p>{t('Choose your country first, then select your university and available major. You can always enter a custom value.','اختر الدولة أولًا، ثم الجامعة والتخصص المتاح. ويمكنك إدخال قيمة مخصصة عند الحاجة.')}</p></div></div>
            <form className="pb-form-grid" onSubmit={event=>{event.preventDefault();const {degree_other,...educationData}=educationForm;const degreeLevel=educationForm.degree_level==='Other'?degree_other:educationForm.degree_level;const gpaValue=String(educationData.gpa??'').trim();if(!validGpa(gpaValue)){setMessage(t('GPA must be between 0 and 4.','يجب أن يكون المعدل بين 0 و4.'));return;}if(!educationForm.institution_country_code){setMessage(t('Choose the country of study first.','اختر دولة الدراسة أولًا.'));return;}if(!educationForm.institution_name?.trim()){setMessage(t('Choose or enter your university.','اختر الجامعة أو اكتب اسمها.'));return;}return saveCollection('profile_education',{...educationData,degree_level:degreeLevel||'',gpa:gpaValue===''?null:Number(gpaValue),grade:gpaValue===''?(educationData.grade||''):gpaValue,start_year:educationData.start_year?Number(educationData.start_year):null,end_year:educationData.is_current?null:(educationData.end_year?Number(educationData.end_year):null)},educationEditId,'education')}}>
              <Field label={t('Country of study','دولة الدراسة')} className="pb-field-wide">
                <div className="pb-country-field" ref={educationCountryPickerRef}>
                  <div className={'pb-country-picker'+(educationCountryOpen?' is-open':'')}>
                    <input id="pb-education-country" value={educationCountryQuery}
                      onFocus={()=>setEducationCountryOpen(true)}
                      onChange={event=>{setEducationCountryQuery(event.target.value);setEducationCountryOpen(true)}}
                      onKeyDown={event=>{
                        if(event.key==='ArrowDown'){event.preventDefault();event.currentTarget.closest('.pb-country-picker')?.querySelector('[role="option"]')?.focus();}
                        if(event.key==='Escape'){setEducationCountryOpen(false);}
                      }}
                      aria-label={t('Search for a country','ابحث عن دولة')}
                      aria-expanded={educationCountryOpen}
                      aria-controls="pb-education-country-results"
                      placeholder={t('Search by country name or ISO code…','ابحث باسم الدولة أو رمزها…')}
                      autoComplete="off"/>
                    {educationCountryOpen&&<div id="pb-education-country-results" className="pb-country-results" role="listbox">
                      {countries.filter(item=>{
                        const query=normalizeCountrySearch(educationCountryQuery);
                        return !query||[item.name_en,item.name_ar,item.code].some(value=>normalizeCountrySearch(value).includes(query));
                      }).sort((left,right)=>String(left[ar?'name_ar':'name_en']).localeCompare(String(right[ar?'name_ar':'name_en']),ar?'ar':'en')).map(item=>
                        <button type="button" className="pb-country-option" key={item.code} role="option" aria-selected={educationForm.institution_country_code===item.code}
                          onClick={()=>{
                            setEducationForm(current=>({...current,institution_country_code:item.code,institution_name:'',institution_name_en:'',institution_source_id:'',institution_logo_url:'',institution_website:'',institution_city:'',institution_classification:'',institution_ownership:'',field_of_study:''}));
                            setEducationCountryQuery('');
                            setEducationCountryOpen(false);
                            setProgramOptions([]);
                          }}>
                          <img className="pb-country-flag" src={countryFlag(item.code)} alt="" loading="lazy"/>
                          <span>{item[ar?'name_ar':'name_en']}</span><small>{item.code}</small>
                        </button>
                      )}
                      {!countries.some(item=>{
                        const query=normalizeCountrySearch(educationCountryQuery);
                        return !query||[item.name_en,item.name_ar,item.code].some(value=>normalizeCountrySearch(value).includes(query));
                      })&&<div className="pb-country-empty">{t('No matching country found.','لم نعثر على دولة مطابقة.')}</div>}
                    </div>}
                  </div>
                  {educationForm.institution_country_code&&<div className="pb-selected-country">
                    <span><img className="pb-country-flag" src={countryFlag(educationForm.institution_country_code)} alt="" loading="lazy"/> {displayCountry(educationForm.institution_country_code)} <small>{educationForm.institution_country_code}</small></span>
                    <button type="button" className="pb-selected-country-change" onClick={()=>{setEducationForm(current=>({...current,institution_country_code:'',institution_name:'',institution_name_en:'',institution_source_id:'',institution_logo_url:'',institution_website:'',institution_city:'',institution_classification:'',institution_ownership:'',field_of_study:''}));setProgramOptions([]);setEducationCountryQuery('');setEducationCountryOpen(true);}}>{t('Change','تغيير')}</button>
                  </div>}
                </div>
              </Field>
              <Field label={t('University / Institution','الجامعة أو المؤسسة التعليمية')} className="pb-field-wide">
                {educationForm.institution_country_code?<InstitutionPicker value={educationForm.institution_name} countryCode={educationForm.institution_country_code} onSelect={item=>selectInstitution('education',item)} ar={ar} t={t} onSuggest={(name,country)=>setSuggestionForm({...emptySuggestion,name,country_code:country||educationForm.institution_country_code})}/>:<div className="pb-inline-hint">{t('Select a country to search its universities.','اختر الدولة أولًا للبحث عن جامعاتها.')}</div>}
                {educationForm.institution_name&&<div className="pb-selected-institution">
                  <span className="pb-selected-institution-fallback" style={{display:educationForm.institution_logo_url?'none':'grid'}}>{(educationForm.institution_name_en||educationForm.institution_name).charAt(0).toUpperCase()}</span>
                  {educationForm.institution_logo_url&&<img src={educationForm.institution_logo_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={event=>{event.currentTarget.hidden=true;const fallback=event.currentTarget.previousElementSibling;if(fallback)fallback.style.display='grid';}}/>}
                  <div><strong>{educationForm.institution_name_en||educationForm.institution_name}</strong>
                    <small className="pb-education-location">{educationForm.institution_city&&<span>{educationForm.institution_city}</span>}<span className="pb-education-country"><img className="pb-country-flag" src={countryFlag(educationForm.institution_country_code)} alt="" loading="lazy"/> {displayCountry(educationForm.institution_country_code)}</span></small>
                    {educationForm.institution_website&&<a href={educationForm.institution_website} target="_blank" rel="noreferrer">{t('Official website','الموقع الرسمي')}</a>}
                  </div>
                </div>}
              </Field>
              <Field label={t('Major / Field of study','التخصص')} className="pb-field-wide">
                {educationForm.institution_name?<>
                  <input required list="pb-verified-program-options" value={educationForm.field_of_study} onChange={event=>setEducationForm(current=>({...current,field_of_study:event.target.value}))} placeholder={t('Choose a listed major or type your own','اختر تخصصًا من القائمة أو اكتبه بنفسك')} autoComplete="off"/>
                  <datalist id="pb-verified-program-options">{programOptions.filter(item=>!item.degree_level||!educationForm.degree_level||normalizeDegreeLevel(item.degree_level)===normalizeDegreeLevel(educationForm.degree_level)||String(educationForm.degree_level).toLowerCase()==='other').map((item,index)=><option key={item.program_name+index} value={item.program_name}>{item.program_name_ar||item.program_name}</option>)}</datalist>
                  {programLoading?<small role="status">{t('Loading verified programs for this university…','جارٍ تحميل تخصصات الجامعة الموثقة…')}</small>:programOptions.length===0?<small>{t('No verified program list is available for this university yet. You can enter the major manually.','لا توجد قائمة تخصصات موثقة لهذه الجامعة حتى الآن. يمكنك كتابة التخصص يدويًا.')}</small>:<small>{t('Suggestions are based on the selected university and degree. You can also enter a custom major.','الاقتراحات مرتبطة بالجامعة والدرجة المختارة، ويمكنك كتابة تخصص مخصص.')}</small>}
                </>:<div className="pb-inline-hint">{t('Choose a university first to load its available majors.','اختر الجامعة أولًا لعرض التخصصات المتاحة بها.')}</div>}
              </Field>
              <Field label={t('Degree / Qualification','الدرجة العلمية')}><select required value={educationForm.degree_level} onChange={event=>setEducationForm(current=>({...current,degree_level:event.target.value}))}><option value="">{t('Choose degree','اختر الدرجة')}</option>{taxonomy.degreeLevels.map(item=><option key={item.value} value={item.value}>{item[ar?'ar':'en']}</option>)}</select></Field>
              {educationForm.degree_level==='Other'&&<Field label={t('Specify qualification','حدد الدرجة العلمية')}><input required value={educationForm.degree_other} onChange={event=>setEducationForm(current=>({...current,degree_other:event.target.value}))} placeholder={t('Write your qualification','اكتب مؤهلك العلمي')}/></Field>}
              <Field label={t('Start year','سنة البداية')}><input type="number" min="1950" max="2200" value={educationForm.start_year} onChange={event=>setEducationForm(current=>({...current,start_year:event.target.value}))} placeholder="2022"/></Field>
              <Field label={t('End year / Expected graduation','سنة التخرج / المتوقعة')}><input type="number" min="1950" max="2200" value={educationForm.end_year} disabled={educationForm.is_current} onChange={event=>setEducationForm(current=>({...current,end_year:event.target.value}))} placeholder="2026"/></Field>
              <Field label={t('GPA (0–4)','المعدل (من 0 إلى 4)')} hint={t('Enter any decimal value from 0 to 4. Values outside this range are rejected.','أدخل أي قيمة عشرية من 0 إلى 4، وأي قيمة خارج النطاق مرفوضة.')}><input type="number" min="0" max="4" step="any" inputMode="decimal" value={educationForm.gpa} onChange={event=>setEducationForm(current=>({...current,gpa:event.target.value}))} placeholder="3.75"/></Field>
              <Field label={t('Additional details','تفاصيل إضافية')} className="pb-field-wide"><textarea rows="3" value={educationForm.description} onChange={event=>setEducationForm(current=>({...current,description:event.target.value}))} placeholder={t('Activities, achievements or relevant coursework…','أنشطة أو إنجازات أو مواد دراسية ذات صلة…')}/></Field>
              <label className="pb-check pb-field-wide"><input type="checkbox" checked={educationForm.is_current} onChange={event=>setEducationForm(current=>({...current,is_current:event.target.checked,end_year:event.target.checked?'':current.end_year}))}/><span>{t('I am currently studying here','ما زلت أدرس في هذه المؤسسة')}</span></label>
              <div className="pb-form-actions pb-field-wide"><button className="pb-button" disabled={saving}>{educationEditId?t('Update education','تحديث المؤهل'):t('Add education','إضافة المؤهل')}</button>{educationEditId&&<button type="button" className="pb-button pb-button-ghost" onClick={()=>{setEducationForm(emptyEducation);setEducationEditId('')}}>{t('Cancel','إلغاء')}</button>}</div>
            </form>
          </section>
        </>}

        {activeSection==='experience'&&<>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Experience','الخبرات العملية')}</h3><p>{t('Include jobs, internships, freelance work, volunteering and research.','أضف الوظائف والتدريبات والعمل الحر والتطوع والبحث العلمي.')}</p></div><span className="pb-step-tag">{collections.experience.length}</span></div>
            {collections.experience.length?collections.experience.map(item=><article className="pb-record" key={item.id}><div className="pb-record-mark">▣</div><div className="pb-record-body"><strong>{item.role_title}</strong><p>{item.organization_name||labelOption([{value:'job',en:'Work',ar:'عمل'},{value:'internship',en:'Internship',ar:'تدريب'}],item.experience_type)}</p><small>{[item.start_date,item.is_current?t('Present','حتى الآن'):item.end_date].filter(Boolean).join(' – ')}{item.location?` · ${item.location}`:''}</small>{item.description&&<p className="pb-record-description">{item.description}</p>}{safeArray(item.skills_used).length>0&&<div className="pb-record-tags">{item.skills_used.map(skill=><span key={skill}>{skill}</span>)}</div>}</div><div className="pb-record-actions"><button type="button" className="pb-icon-button" aria-label={t('Edit experience','تعديل الخبرة')} onClick={()=>editExperience(item)}><ProfileActionIcon name="edit" size={15}/></button><button type="button" className="pb-icon-button danger" aria-label={t('Delete experience','حذف الخبرة')} onClick={()=>deleteCollection('profile_experiences',item.id,'experience')}><AdminIcon name="trash" size={15}/></button></div></article>):<EmptyState title={t('Add your first experience','أضف أول خبرة لك')} description={t('Experience can include internships, volunteering and student activities.','الخبرة تشمل التدريبات والتطوع والأنشطة الطلابية أيضًا.')} />}
          </section>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{experienceEditId?t('Edit experience','تعديل الخبرة'):t('Add experience','إضافة خبرة')}</h3></div></div>
            <form className="pb-form-grid" onSubmit={event=>{event.preventDefault();saveCollection('profile_experiences',{...experienceForm,end_date:experienceForm.is_current?null:experienceForm.end_date||null,start_date:experienceForm.start_date||null},experienceEditId,'experience')}}>
              <Field label={t('Experience type','نوع الخبرة')}><select value={experienceForm.experience_type} onChange={event=>setExperienceForm(current=>({...current,experience_type:event.target.value}))}>{[['job','Job','وظيفة'],['internship','Internship','تدريب'],['freelance','Freelance','عمل حر'],['volunteering','Volunteering','تطوع'],['student_activity','Student activity','نشاط طلابي'],['research','Research','بحث علمي'],['apprenticeship','Apprenticeship','تدريب مهني']].map(([value,en,arLabel])=><option key={value} value={value}>{t(en,arLabel)}</option>)}</select></Field>
              <Field label={t('Role / Job title','المسمى الوظيفي')}><input required value={experienceForm.role_title} onChange={event=>setExperienceForm(current=>({...current,role_title:event.target.value}))} placeholder={t('e.g. Software Engineering Intern','مثال: متدرب هندسة برمجيات')}/></Field>
              <Field label={t('Company / Organization','الشركة / المؤسسة')}><input value={experienceForm.organization_name} onChange={event=>setExperienceForm(current=>({...current,organization_name:event.target.value}))}/></Field>
              <Field label={t('Location','الموقع')}><input value={experienceForm.location} onChange={event=>setExperienceForm(current=>({...current,location:event.target.value}))}/></Field>
              <Field label={t('Employment type','نوع العمل')}><select value={experienceForm.employment_type} onChange={event=>setExperienceForm(current=>({...current,employment_type:event.target.value}))}><option value="">{t('Choose','اختر')}</option>{['Full-time','Part-time','Contract','Remote','Hybrid','On-site','Volunteer'].map(value=><option key={value}>{value}</option>)}</select></Field>
              <Field label={t('Start date','تاريخ البداية')}><input type="date" value={experienceForm.start_date||''} onChange={event=>setExperienceForm(current=>({...current,start_date:event.target.value}))}/></Field>
              <Field label={t('End date','تاريخ النهاية')}><input type="date" value={experienceForm.end_date||''} disabled={experienceForm.is_current} onChange={event=>setExperienceForm(current=>({...current,end_date:event.target.value}))}/></Field>
              <Field label={t('Skills used in this experience','المهارات المستخدمة في هذه الخبرة')} className="pb-field-wide"><ChipPicker options={collections.skills.map(item=>item.skill_name)} values={safeArray(experienceForm.skills_used)} onChange={value=>setExperienceForm(current=>({...current,skills_used:value}))} ar={ar} t={t} allowCustom/></Field>
              <Field label={t('Description and achievements','الوصف والإنجازات')} className="pb-field-wide"><textarea rows="4" maxLength="3000" value={experienceForm.description} onChange={event=>setExperienceForm(current=>({...current,description:event.target.value}))} placeholder={t('Describe your responsibilities and measurable impact…','اكتب مسؤولياتك والنتائج التي حققتها…')}/></Field>
              <label className="pb-check pb-field-wide"><input type="checkbox" checked={experienceForm.is_current} onChange={event=>setExperienceForm(current=>({...current,is_current:event.target.checked,end_date:event.target.checked?'':current.end_date}))}/><span>{t('I currently work here','ما زلت أعمل هنا')}</span></label>
              <div className="pb-form-actions pb-field-wide"><button className="pb-button" disabled={saving}>{experienceEditId?t('Update experience','تحديث الخبرة'):t('Add experience','إضافة الخبرة')}</button>{experienceEditId&&<button type="button" className="pb-button pb-button-ghost" onClick={()=>{setExperienceForm(emptyExperience);setExperienceEditId('')}}>{t('Cancel','إلغاء')}</button>}</div>
            </form>
          </section>
        </>}

        {activeSection==='skills'&&<>
          <section className="pb-card">
            <div className="pb-card-heading"><div><h3>{t('Your skills','مهاراتك')}</h3><p>{t('Keep your skills in one consistent list. Pin up to three strengths and remove the rest with one tap.','احتفظ بمهاراتك في قائمة موحدة، وثبّت أهم ثلاث مهارات واحذف أي مهارة بضغطة واحدة.')}</p></div><span className="pb-step-tag">{collections.skills.length}</span></div>
            {collections.skills.length?<div className="pb-selected-skill-list">{collections.skills.map(item=><div className="pb-selected-skill" key={item.id}>
              <span className="pb-selected-skill-copy"><strong>{item.skill_name}</strong><small>{labelOption(taxonomy.proficiency,item.proficiency)}</small></span>
              <button type="button" className={'pb-skill-pin-button '+(item.is_featured?'active':'')} disabled={!item.is_featured&&collections.skills.filter(skill=>skill.is_featured).length>=3} aria-label={item.is_featured?t('Unpin skill','إلغاء تثبيت المهارة'):t('Pin skill','تثبيت المهارة')} title={item.is_featured?t('Featured skill','مهارة مثبتة'):t('Pin in top skills','تثبيت ضمن أهم المهارات')} onClick={()=>saveCollection('profile_skills',{skill_name:item.skill_name,skill_id:item.skill_id||null,is_custom:item.is_custom===true,proficiency:item.proficiency,is_featured:!item.is_featured,sort_order:item.sort_order},item.id,'skills')}><AdminIcon name="bookmark" size={13}/></button>
              <button type="button" className="pb-chip-remove" aria-label={t('Remove skill','حذف المهارة')} title={t('Remove','حذف')} onClick={()=>deleteCollection('profile_skills',item.id,'skills')}><ProfileActionIcon name="close" size={14}/></button>
            </div>)}</div>:<EmptyState title={t('No skills added yet','لم تضف مهارات بعد')} description={t('Add skills you can demonstrate through your study, work or projects.','أضف المهارات التي تستطيع إثباتها من خلال الدراسة أو العمل أو المشاريع.')}/>}
          </section>
          <section className="pb-card">
            <div className="pb-card-heading"><div><h3>{t('Discover skills','اكتشف المهارات')}</h3><p>{t('Search the catalog, explore related suggestions, or add a skill that is not listed.','ابحث في قائمة المهارات، واستكشف الاقتراحات المرتبطة، أو أضف مهارة غير موجودة.')}</p></div></div>
            <div className="pb-skill-search">
              <Field label={t('Search skills','ابحث عن مهارة')}><input type="search" value={skillQuery} onChange={event=>setSkillQuery(event.target.value)} placeholder={t('e.g. Computer Science, Python, Data Analysis…','مثال: علوم الحاسب، Python، تحليل البيانات…')} autoComplete="off"/></Field>
              <Field label={t('Proficiency','مستوى الإتقان')}><select value={skillForm.proficiency} onChange={event=>setSkillForm(current=>({...current,proficiency:event.target.value}))}>{taxonomy.proficiency.map(item=><option key={item.value} value={item.value}>{item[ar?'ar':'en']}</option>)}</select></Field>
            </div>
            {skillSearchLoading&&<p className="pb-skill-no-results">{t('Searching the skill catalogue…','جاري البحث في قاموس المهارات…')}</p>}
            {skillSearchError&&<p className="pb-skill-no-results" role="status">{skillSearchError}</p>}
            {skillQuery.trim()&&visibleSkillSuggestions.length>0&&<div className="pb-skill-result-group"><small>{t('Search results','نتائج البحث')}</small><div className="pb-suggestion-cloud">{visibleSkillSuggestions.map(skill=><button type="button" className="pb-suggested-skill" key={skill.id} onClick={()=>addSkillRecord(skill)}><ProfileActionIcon name="plus" size={14}/>{ar?skill.name_ar||skill.name_en:skill.name_en}</button>)}</div></div>}
            {!skillQuery.trim()&&visibleSkillRecommendations.length>0&&<div className="pb-skill-result-group"><small>{t('Recommended from your skills and study field','مهارات مقترحة بناءً على مهاراتك وتخصصك')}</small><div className="pb-suggestion-cloud">{visibleSkillRecommendations.map(skill=><button type="button" className="pb-suggested-skill" key={skill.id} onClick={()=>addSkillRecord(skill)}><ProfileActionIcon name="plus" size={14}/>{ar?skill.name_ar||skill.name_en:skill.name_en}</button>)}</div></div>}
            {skillQuery.trim()&&visibleSkillSuggestions.length===0&&!skillSearchLoading&&<p className="pb-skill-no-results">{t('No matching skill in the catalogue. You can add it as a custom skill.','لا توجد مهارة مطابقة في القاموس. يمكنك إضافتها كمهارة مخصصة.')}</p>}
            {skillQuery.trim()&&visibleSkillSuggestions.length===0&&!skillSearchLoading&&!collections.skills.some(item=>normalizedSkill(item.skill_name)===normalizedSkill(skillQuery))&&<div className="pb-custom-skill-row"><span>{t('Custom skill','مهارة مخصصة')}: <strong>{skillQuery.trim()}</strong></span><button type="button" className="pb-button" disabled={saving||skillSearchLoading} onClick={()=>saveCollection('profile_skills',{skill_name:skillQuery.trim(),skill_id:null,is_custom:true,proficiency:skillForm.proficiency,is_featured:false,sort_order:collections.skills.length},null,'skills')}><ProfileActionIcon name="plus" size={15}/>{t('Add skill','إضافة المهارة')}</button></div>}
          </section>
        </>}

        {activeSection==='projects'&&<>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Projects portfolio','معرض المشاريع')}</h3><p>{t('Show what you have built, your contribution and the tools you used.','اعرض ما أنجزته ودورك والتقنيات التي استخدمتها.')}</p></div><span className="pb-step-tag">{collections.projects.length}</span></div>
            {collections.projects.length?<div className="pb-project-grid">{collections.projects.map(item=><article className="pb-project-card" key={item.id}>{item.cover_image_url?<img src={item.cover_image_url} alt=""/>:<div className="pb-project-cover">{(item.title||'P').charAt(0)}</div>}<div className="pb-project-body"><div className="pb-project-title"><strong>{item.title}</strong>{item.is_featured&&<span>{t('Featured','مميز')}</span>}</div>{item.role&&<small>{item.role}</small>}<p>{item.description||t('No description added.','لم تتم إضافة وصف.')}</p><div className="pb-project-tech">{(item.technologies||[]).slice(0,6).map(value=><span key={value}>{value}</span>)}</div><div className="pb-project-links">{item.repository_url&&<a href={item.repository_url} target="_blank" rel="noreferrer">GitHub ↗</a>}{item.live_url&&<a href={item.live_url} target="_blank" rel="noreferrer">{t('Live demo','معاينة مباشرة')} ↗</a>}</div><div className="pb-record-actions"><button type="button" onClick={()=>editProject(item)}>{t('Edit','تعديل')}</button><button type="button" onClick={()=>deleteCollection('profile_projects',item.id,'projects')}>{t('Delete','حذف')}</button></div></div></article>)}</div>:<EmptyState title={t('Showcase your work','اعرض أعمالك')} description={t('Personal, academic, freelance and team projects all count.','المشاريع الشخصية والأكاديمية والعمل الحر ومشاريع الفرق كلها مهمة.')}/>}
          </section>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{projectEditId?t('Edit project','تعديل المشروع'):t('Add project','إضافة مشروع')}</h3></div></div>
            <form className="pb-form-grid" onSubmit={event=>{event.preventDefault();saveCollection('profile_projects',{...projectForm,technologies:projectForm.technologies.split(/[,،]/).map(value=>value.trim()).filter(Boolean),repository_url:normalizeUrl(projectForm.repository_url),live_url:normalizeUrl(projectForm.live_url),cover_image_url:normalizeUrl(projectForm.cover_image_url),start_date:projectForm.start_date||null,end_date:projectForm.end_date||null},projectEditId,'projects')}}>
              <Field label={t('Project name','اسم المشروع')}><input required value={projectForm.title} onChange={event=>setProjectForm(current=>({...current,title:event.target.value}))} placeholder={t('Project title','اسم المشروع')}/></Field>
              <Field label={t('Your role','دورك في المشروع')}><input value={projectForm.role} onChange={event=>setProjectForm(current=>({...current,role:event.target.value}))} placeholder={t('e.g. Backend developer','مثال: مطور Backend')}/></Field>
              <Field label={t('Technologies / Skills','التقنيات والمهارات')} className="pb-field-wide"><input value={projectForm.technologies} onChange={event=>setProjectForm(current=>({...current,technologies:event.target.value}))} placeholder={t('Python, React, PostgreSQL…','Python, React, PostgreSQL…')}/></Field>
              <Field label="GitHub / Repository URL"><input type="url" value={projectForm.repository_url} onChange={event=>setProjectForm(current=>({...current,repository_url:event.target.value}))} placeholder="https://github.com/username/project"/></Field>
              <Field label={t('Live demo URL','رابط المعاينة المباشرة')}><input type="url" value={projectForm.live_url} onChange={event=>setProjectForm(current=>({...current,live_url:event.target.value}))} placeholder="https://example.com"/></Field>
              <Field label={t('Cover image URL (optional)','رابط صورة الغلاف (اختياري)')} className="pb-field-wide"><input type="url" value={projectForm.cover_image_url} onChange={event=>setProjectForm(current=>({...current,cover_image_url:event.target.value}))} placeholder="https://…"/></Field>
              <Field label={t('Start date','تاريخ البداية')}><input type="date" value={projectForm.start_date} onChange={event=>setProjectForm(current=>({...current,start_date:event.target.value}))}/></Field>
              <Field label={t('End date','تاريخ النهاية')}><input type="date" value={projectForm.end_date} onChange={event=>setProjectForm(current=>({...current,end_date:event.target.value}))}/></Field>
              <Field label={t('Project description','وصف المشروع')} className="pb-field-wide"><textarea rows="4" maxLength="4000" value={projectForm.description} onChange={event=>setProjectForm(current=>({...current,description:event.target.value}))} placeholder={t('What problem does it solve? What did you build?','ما المشكلة التي يحلها؟ وماذا أنجزت؟')}/></Field>
              <label className="pb-check pb-field-wide"><input type="checkbox" checked={projectForm.is_featured} onChange={event=>setProjectForm(current=>({...current,is_featured:event.target.checked}))}/><span>{t('Feature this project at the top of my profile','اجعل هذا المشروع مميزًا في أعلى الملف')}</span></label>
              <div className="pb-form-actions pb-field-wide"><button className="pb-button" disabled={saving}>{projectEditId?t('Update project','تحديث المشروع'):t('Add project','إضافة المشروع')}</button>{projectEditId&&<button type="button" className="pb-button pb-button-ghost" onClick={()=>{setProjectForm(emptyProject);setProjectEditId('')}}>{t('Cancel','إلغاء')}</button>}</div>
            </form>
          </section>
        </>}

        {activeSection==='certifications'&&<>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Certificates and courses','الشهادات والكورسات')}</h3><p>{t('Add professional certificates, training programs and verified achievements.','أضف الشهادات المهنية والبرامج التدريبية والإنجازات.')}</p></div><span className="pb-step-tag">{collections.certifications.length}</span></div>
            {collections.certifications.length?collections.certifications.map(item=><article className="pb-record" key={item.id}><div className="pb-record-mark">◇</div><div className="pb-record-body"><strong>{item.name}</strong><p>{item.issuing_organization}</p><small>{item.issue_date||''}{item.no_expiry?' · '+t('No expiry','بدون انتهاء'):item.expiry_date?' – '+item.expiry_date:''}</small>{item.credential_url&&<a href={item.credential_url} target="_blank" rel="noreferrer">{t('View credential','عرض الشهادة')} ↗</a>}</div><div className="pb-record-actions"><button type="button" className="pb-icon-button" aria-label={t('Edit certificate','تعديل الشهادة')} onClick={()=>editCertification(item)}><ProfileActionIcon name="edit" size={15}/></button><button type="button" className="pb-icon-button danger" aria-label={t('Delete certificate','حذف الشهادة')} onClick={()=>deleteCollection('profile_certifications',item.id,'certifications')}><AdminIcon name="trash" size={15}/></button></div></article>):<EmptyState title={t('Add a certificate','أضف شهادة')} description={t('Certificates help show your commitment to learning and development.','الشهادات تساعد في إبراز اهتمامك بالتعلم والتطوير.')}/>}
          </section>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{certEditId?t('Edit certificate','تعديل الشهادة'):t('Add certificate','إضافة شهادة')}</h3></div></div>
            <form className="pb-form-grid" onSubmit={event=>{event.preventDefault();saveCollection('profile_certifications',{...certForm,issue_date:certForm.issue_date||null,expiry_date:certForm.no_expiry?null:certForm.expiry_date||null,credential_url:certForm.credential_url?normalizeUrl(certForm.credential_url):''},certEditId,'certifications')}}>
              <Field label={t('Certificate / Course name','اسم الشهادة / الكورس')}><input required value={certForm.name} onChange={event=>setCertForm(current=>({...current,name:event.target.value}))}/></Field>
              <Field label={t('Issuing organization','الجهة المانحة')}><input value={certForm.issuing_organization} onChange={event=>setCertForm(current=>({...current,issuing_organization:event.target.value}))}/></Field>
              <Field label={t('Issue date','تاريخ الإصدار')}><input type="date" value={certForm.issue_date} onChange={event=>setCertForm(current=>({...current,issue_date:event.target.value}))}/></Field>
              <Field label={t('Expiry date','تاريخ الانتهاء')}><input type="date" disabled={certForm.no_expiry} value={certForm.expiry_date} onChange={event=>setCertForm(current=>({...current,expiry_date:event.target.value}))}/></Field>
              <Field label={t('Credential ID (optional)','رقم الشهادة (اختياري)')}><input value={certForm.credential_id} onChange={event=>setCertForm(current=>({...current,credential_id:event.target.value}))}/></Field>
              <Field label={t('Credential URL','رابط إثبات الشهادة')}><input value={certForm.credential_url} onChange={event=>setCertForm(current=>({...current,credential_url:event.target.value}))} placeholder="https://"/></Field>
              <Field label={t('Description','الوصف')} className="pb-field-wide"><textarea rows="3" value={certForm.description} onChange={event=>setCertForm(current=>({...current,description:event.target.value}))}/></Field>
              <label className="pb-check pb-field-wide"><input type="checkbox" checked={certForm.no_expiry} onChange={event=>setCertForm(current=>({...current,no_expiry:event.target.checked,expiry_date:event.target.checked?'':current.expiry_date}))}/><span>{t('This certificate does not expire','هذه الشهادة ليس لها تاريخ انتهاء')}</span></label>
              <div className="pb-form-actions pb-field-wide"><button className="pb-button" disabled={saving}>{certEditId?t('Update certificate','تحديث الشهادة'):t('Add certificate','إضافة الشهادة')}</button>{certEditId&&<button type="button" className="pb-button pb-button-ghost" onClick={()=>{setCertForm(emptyCertification);setCertEditId('')}}>{t('Cancel','إلغاء')}</button>}</div>
            </form>
          </section>
        </>}

        {activeSection==='languages'&&<>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Languages','اللغات')}</h3><p>{t('Choose the languages you can use and your proficiency level.','حدد اللغات التي تتقنها ومستوى إتقانك لكل لغة.')}</p></div><span className="pb-step-tag">{collections.languages.length}</span></div>
            {collections.languages.length?<div className="pb-language-list">{collections.languages.map(item=><div className="pb-language-row" key={item.id}><strong>{item.language_name}</strong><span>{labelOption(taxonomy.languageProficiency,item.proficiency)}</span><button type="button" onClick={()=>deleteCollection('profile_languages',item.id,'languages')}>{t('Remove','إزالة')}</button></div>)}</div>:<EmptyState title={t('Add your languages','أضف اللغات التي تتقنها')} description={t('Language information can help identify opportunities with language requirements.','معلومات اللغات تساعد في تحديد الفرص التي تتطلب مستوى لغويًا معينًا.')}/>}
          </section>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Add a language','إضافة لغة')}</h3></div></div><form className="pb-form-grid" onSubmit={event=>{event.preventDefault();saveCollection('profile_languages',{language_name:languageForm.language_name==='Other'?languageForm.language_other.trim():languageForm.language_name,proficiency:languageForm.proficiency},'','languages')}}>
            <Field label={t('Language','اللغة')}><select required value={languageForm.language_name} onChange={event=>setLanguageForm(current=>({...current,language_name:event.target.value}))}><option value="">{t('Choose language','اختر اللغة')}</option>{languageOptions.map(value=><option key={value}>{value}</option>)}</select></Field>
            {languageForm.language_name==='Other'&&<Field label={t('Specify language','حدد اللغة')}><input required value={languageForm.language_other} onChange={event=>setLanguageForm(current=>({...current,language_other:event.target.value}))} placeholder={t('Write the language name','اكتب اسم اللغة')}/></Field>}
            <Field label={t('Proficiency','مستوى الإتقان')}><select value={languageForm.proficiency} onChange={event=>setLanguageForm(current=>({...current,proficiency:event.target.value}))}>{taxonomy.languageProficiency.map(item=><option key={item.value} value={item.value}>{item[ar?'ar':'en']}</option>)}</select></Field>
            <div className="pb-form-actions"><button className="pb-button" disabled={saving||!languageForm.language_name}>{t('Add language','إضافة اللغة')}</button></div>
          </form></section>
        </>}

        {activeSection==='links'&&<>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Social and professional links','حسابات التواصل والروابط المهنية')}</h3><p>{t('Connect your professional presence and work samples. Use secure HTTPS links.','أضف روابط حضورك المهني وأعمالك. استخدم روابط HTTPS آمنة.')}</p></div><span className="pb-step-tag">{collections.links.length}</span></div>
            {collections.links.length?collections.links.map(item=><article className="pb-social-record" key={item.id}>
              <div className="pb-social-record-main"><span className="pb-social-icon" data-platform={item.platform}><SocialPlatformIcon platform={item.platform} size={22}/></span><div className="pb-social-record-copy"><strong>{item.label||socialPlatformLabel(item.platform,ar)}</strong><small>{socialPlatformLabel(item.platform,ar)}</small><a href={item.url} target="_blank" rel="noreferrer" dir="ltr">{item.url} ↗</a></div></div>
              <div className="pb-social-record-actions">
                <button type="button" className="pb-social-action" onClick={async()=>{try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(item.url);else{const field=document.createElement('textarea');field.value=item.url;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();document.execCommand('copy');field.remove()}setMessage(t('Profile link copied.','تم نسخ رابط الحساب.'))}catch{setMessage(t('Could not copy this link.','تعذر نسخ الرابط.'))}}} aria-label={t('Copy profile link','نسخ رابط الحساب')} title={t('Copy link','نسخ الرابط')}><ProfileActionIcon name="copy" size={15}/><span>{t('Copy link','نسخ الرابط')}</span></button>
                <button type="button" className="pb-icon-button" aria-label={t('Edit link','تعديل الرابط')} title={t('Edit link','تعديل الرابط')} onClick={()=>editSocial(item)}><ProfileActionIcon name="edit" size={15}/></button>
                <button type="button" className="pb-icon-button danger" aria-label={t('Delete link','حذف الرابط')} title={t('Delete link','حذف الرابط')} onClick={()=>deleteCollection('profile_social_links',item.id,'links')}><AdminIcon name="trash" size={15}/></button>
              </div>
            </article>):<EmptyState title={t('Connect your online presence','اربط حساباتك المهنية')} description={t('Add LinkedIn, GitHub, portfolio, Behance, YouTube and other links.','أضف LinkedIn وGitHub ومعرض أعمالك وBehance وYouTube وغيرها.')}/>}
          </section>
          <section className="pb-card"><div className="pb-card-heading"><div><h3>{socialEditId?t('Edit link','تعديل الرابط'):t('Add a link','إضافة رابط')}</h3></div></div><form className="pb-form-grid" onSubmit={event=>{event.preventDefault();saveCollection('profile_social_links',{...socialForm,url:normalizeUrl(socialForm.url),sort_order:collections.links.length},socialEditId,'links')}}>
            <Field label={t('Platform','المنصة')}><SocialPlatformPicker value={socialForm.platform} onChange={platform=>setSocialForm(current=>({...current,platform}))} t={t}/></Field>
            <Field label={t('Display label (optional)','اسم العرض (اختياري)')}><input value={socialForm.label} onChange={event=>setSocialForm(current=>({...current,label:event.target.value}))} placeholder={t('Personal website','موقعي الشخصي')}/></Field>
            <Field label={t('Profile URL','رابط الحساب')} className="pb-field-wide"><input required type="url" value={socialForm.url} onChange={event=>setSocialForm(current=>({...current,url:event.target.value}))} placeholder="https://"/></Field>
            <div className="pb-form-actions pb-field-wide"><button className="pb-button" disabled={saving||!socialForm.url.trim()}>{socialEditId?t('Update link','تحديث الرابط'):t('Add link','إضافة الرابط')}</button>{socialEditId&&<button type="button" className="pb-button pb-button-ghost" onClick={()=>{setSocialForm(emptySocial);setSocialEditId('')}}>{t('Cancel','إلغاء')}</button>}</div>
          </form></section>
        </>}
        
        {activeSection==='availability'&&<>
          <section className="pb-card">
            <div className="pb-card-heading"><div><h3>{t('Your availability','أوقات التفرغ')}</h3><p>{t('Set the days and time windows when employers can reach you. Add more than one window on a day if needed.','حدد الأيام والفترات التي تكون متاحًا فيها للتواصل. يمكنك إضافة أكثر من فترة في اليوم الواحد.')}</p></div><span className="pb-step-tag">{collections.availability.length}</span></div>
            {!availabilityAvailable?<div className="pb-private-profile-note"><ProfileActionIcon name="info" size={17}/><div><strong>{t('Availability scheduling needs a database update','جدولة أوقات التفرغ تحتاج إلى تحديث قاعدة البيانات')}</strong><span>{t('The profile availability migration must be applied before this section can save time windows.','يجب تطبيق تحديث أوقات التفرغ على قاعدة البيانات قبل حفظ الفترات الزمنية.')}</span></div></div>:collections.availability.length?collections.availability.map(item=><article className="pb-record pb-availability-record" key={item.id}><div className="pb-record-mark"><ProfileActionIcon name="calendar" size={17}/></div><div className="pb-record-body"><strong>{t(['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][Number(item.day_of_week)]||'Day','اليوم '+(Number(item.day_of_week)+1))}</strong><p>{String(item.start_time||'').slice(0,5)} – {String(item.end_time||'').slice(0,5)}</p><small>{item.timezone||'UTC'}</small></div><div className="pb-record-actions"><button type="button" className="pb-icon-button" aria-label={t('Edit availability','تعديل وقت التفرغ')} onClick={()=>editAvailability(item)}><ProfileActionIcon name="edit" size={15}/></button><button type="button" className="pb-icon-button danger" aria-label={t('Delete availability','حذف وقت التفرغ')} onClick={()=>deleteCollection('profile_availability',item.id,'availability')}><AdminIcon name="trash" size={15}/></button></div></article>):<EmptyState title={t('No availability added','لم تضف أوقات تفرغ بعد')} description={t('Add the days and hours when you are available for work or interviews.','أضف الأيام والساعات التي تكون متاحًا فيها للعمل أو المقابلات.')}/>}
          </section>
          {availabilityAvailable&&<section className="pb-card"><div className="pb-card-heading"><div><h3>{availabilityEditId?t('Edit time window','تعديل فترة التفرغ'):t('Add time window','إضافة فترة تفرغ')}</h3><p>{t('You can add multiple time windows for the same day.','يمكنك إضافة أكثر من فترة زمنية لليوم نفسه.')}</p></div></div>
            <form className="pb-form-grid" onSubmit={event=>{event.preventDefault();if(!availabilityForm.start_time||!availabilityForm.end_time||availabilityForm.end_time<=availabilityForm.start_time){setMessage(t('End time must be later than start time','يجب أن يكون وقت النهاية بعد وقت البداية'));return;}return saveCollection('profile_availability',{day_of_week:Number(availabilityForm.day_of_week),start_time:availabilityForm.start_time,end_time:availabilityForm.end_time,timezone:availabilityForm.timezone||'UTC'},availabilityEditId,'availability')}}>
              <Field label={t('Day of week','اليوم')}><select value={availabilityForm.day_of_week} onChange={event=>setAvailabilityForm(current=>({...current,day_of_week:event.target.value}))}>{[['0','Sunday','الأحد'],['1','Monday','الإثنين'],['2','Tuesday','الثلاثاء'],['3','Wednesday','الأربعاء'],['4','Thursday','الخميس'],['5','Friday','الجمعة'],['6','Saturday','السبت']].map(([value,en,arLabel])=><option key={value} value={value}>{t(en,arLabel)}</option>)}</select></Field>
              <Field label={t('Start time','وقت البداية')}><input required type="time" value={availabilityForm.start_time} onChange={event=>setAvailabilityForm(current=>({...current,start_time:event.target.value}))}/></Field>
              <Field label={t('End time','وقت النهاية')}><input required type="time" value={availabilityForm.end_time} onChange={event=>setAvailabilityForm(current=>({...current,end_time:event.target.value}))}/></Field>
              <Field label={t('Time zone (IANA)','المنطقة الزمنية')}><input required maxLength={80} value={availabilityForm.timezone} onChange={event=>setAvailabilityForm(current=>({...current,timezone:event.target.value}))}/></Field>
              <div className="pb-form-actions pb-field-wide"><button type="button" className="pb-button pb-button-ghost" onClick={()=>setAvailabilityForm(current=>({...current,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}))}>{t('Use device time zone','استخدم توقيت الجهاز')}</button><button className="pb-button" disabled={saving}>{availabilityEditId?t('Update availability','تحديث التفرغ'):t('Add availability','إضافة التفرغ')}</button>{availabilityEditId&&<button type="button" className="pb-button pb-button-ghost" onClick={()=>{setAvailabilityForm(emptyAvailability);setAvailabilityEditId('')}}>{t('Cancel','إلغاء')}</button>}</div>
            </form>
          </section>}
        </>}
        {activeSection==='preferences'&&<section className="pb-card"><div className="pb-card-heading"><div><h3>{t('Career goals and preferences','الأهداف والتفضيلات المهنية')}</h3><p>{t('Tell FORSA what you are looking for. Select more than one option.','حدد لفرصة نوع الفرص والمجالات التي تبحث عنها. يمكنك اختيار أكثر من خيار.')}</p></div><span className="pb-step-tag">09</span></div>
          <div className="pb-preference-group"><h4>{t('Opportunity types','أنواع الفرص')}</h4><ChipPicker options={taxonomy.opportunityTypes} values={draft.target_opportunity_types} onChange={value=>updateDraft('target_opportunity_types',value)} ar={ar} t={t}/></div>
          <div className="pb-preference-group"><h4>{t('Areas of interest','مجالات الاهتمام')}</h4><ChipPicker options={taxonomy.interestAreas} values={draft.interest_areas} onChange={value=>updateDraft('interest_areas',value)} ar={ar} t={t} allowCustom/></div>
          <div className="pb-preference-group"><h4>{t('Target roles / Job titles','الوظائف والمسميات المستهدفة')}</h4><ChipPicker options={taxonomy.targetRoles} values={draft.target_roles} onChange={value=>updateDraft('target_roles',value)} ar={ar} t={t} allowCustom/></div>
          <div className="pb-preference-group"><h4>{t('Target countries','الدول المستهدفة')}</h4><div className="pb-chip-list">{safeArray(draft.target_countries).map(code=><span className="pb-chip" key={code}>{displayCountry(code)}<button type="button" onClick={()=>toggleValue('target_countries',code)}>×</button></span>)}</div><select value="" onChange={event=>toggleValue('target_countries',event.target.value)}><option value="">{t('Add a country…','أضف دولة…')}</option>{countries.filter(item=>!safeArray(draft.target_countries).includes(item.code)).map(item=><option key={item.code} value={item.code}>{item[ar?'name_ar':'name_en']}</option>)}</select></div>
          <div className="pb-preference-group"><h4>{t('Preferred work modes','أنماط العمل المفضلة')}</h4><div className="pb-option-grid">{taxonomy.workModes.map(value=><label className="pb-check" key={value}><input type="checkbox" checked={safeArray(draft.preferred_work_modes).includes(value)} onChange={()=>toggleValue('preferred_work_modes',value)}/><span>{value}</span></label>)}</div></div>
          <div className="pb-card-footer"><span>{t('These preferences help rank recommendations; they do not determine eligibility.','تساعد هذه التفضيلات في ترتيب الترشيحات ولا تحدد الأهلية.')}</span><button className="pb-button" onClick={savePreferences} disabled={saving}>{t('Save preferences','حفظ التفضيلات')}</button></div>
        </section>}
        {activeSection==='privacy'&&<div className="pb-privacy-page">
          <section className="pb-privacy-panel pb-privacy-general">
            <div className="pb-privacy-panel-heading">
              <span className="pb-privacy-panel-icon"><PrivacyIcon name="lock" size={20}/></span>
              <div><h3>{t('General profile privacy','الخصوصية العامة للملف')}</h3><p>{t('Choose who can view your professional profile and the information you decide to share.','حدد من يمكنه رؤية ملفك المهني والمعلومات التي تختار مشاركتها.')}</p></div>
            </div>
            <div className="pb-privacy-choices">
              <label className={'pb-privacy-choice '+((draft.profile_visibility||'private')==='private'?'is-active':'')}>
                <input type="radio" name="profile-visibility" value="private" checked={(draft.profile_visibility||'private')==='private'} onChange={()=>updateDraft('profile_visibility','private')}/>
                <PrivacyChoiceIllustration kind="private"/>
                <span className="pb-privacy-choice-copy"><strong>{t('Private profile','ملف خاص')}</strong><small>{t('Only you and authorized FORSA administrators can view your profile details.','أنت وإدارة FORSA المصرح لها فقط يمكنكم رؤية تفاصيل ملفك.')}</small></span>
                <span className="pb-privacy-choice-radio" aria-hidden="true"><i/></span>
              </label>
              <label className={'pb-privacy-choice '+(draft.profile_visibility==='public'?'is-active':'')}>
                <input type="radio" name="profile-visibility" value="public" checked={draft.profile_visibility==='public'} onChange={()=>updateDraft('profile_visibility','public')}/>
                <PrivacyChoiceIllustration kind="public"/>
                <span className="pb-privacy-choice-copy"><strong>{t('Public profile','ملف عام')}</strong><small>{t('Anyone with your profile link can view only the sections you choose below.','يمكن لأي شخص لديه رابط ملفك رؤية الأقسام التي تختارها فقط.')}</small></span>
                <span className="pb-privacy-choice-radio" aria-hidden="true"><i/></span>
              </label>
            </div>
          </section>

          <section className="pb-privacy-panel pb-privacy-link-panel">
            <div className="pb-privacy-panel-heading">
              <span className="pb-privacy-panel-icon"><PrivacyIcon name="globe" size={20}/></span>
              <div><h3>{t('Your profile link','رابط ملفك الشخصي')}</h3><p>{t('Share your profile with others so they can discover your professional background.','شارك رابط ملفك مع الآخرين لعرض ملفك المهني.')}</p></div>
            </div>
            <div className="pb-privacy-link-row">
              <button type="button" className="pb-privacy-copy-action" disabled={draft.profile_visibility!=='public'||!draft.public_profile_slug} onClick={copyPublicProfileLink}><ProfileActionIcon name="copy" size={16}/>{t('Copy link','نسخ الرابط')}</button>
              {privacySlugEditing
                ? <div className="pb-privacy-slug-edit" dir="ltr"><span>{typeof window!=='undefined'?window.location.origin:''}/profile/</span><input aria-label={t('Profile link name','اسم رابط الملف')} value={draft.public_profile_slug||''} maxLength={90} onChange={event=>updateDraft('public_profile_slug',event.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-'))} placeholder={createProfileSlug(draft.full_name,user?.id)}/></div>
                : <div className="pb-privacy-link-value" dir="ltr">{draft.profile_visibility==='public'&&draft.public_profile_slug?<a href={publicProfileUrl()} target="_blank" rel="noreferrer">{publicProfileUrl()}</a>:<span>{publicProfileUrl()}</span>}</div>}
              <span className="pb-privacy-link-globe"><PrivacyIcon name="globe" size={19}/></span>
              <div className="pb-privacy-link-actions">
                <button type="button" className="pb-privacy-icon-action" aria-label={privacySlugEditing?t('Finish editing link','إنهاء تعديل الرابط'):t('Edit profile link','تعديل رابط الملف')} title={privacySlugEditing?t('Finish editing link','إنهاء تعديل الرابط'):t('Edit profile link','تعديل رابط الملف')} onClick={()=>setPrivacySlugEditing(value=>!value)}><PrivacyIcon name={privacySlugEditing?'check':'edit'} size={16}/></button>
                <button type="button" className="pb-privacy-icon-action" disabled={draft.profile_visibility!=='public'||!draft.public_profile_slug} aria-label={t('Share profile','مشاركة الملف')} title={t('Share profile','مشاركة الملف')} onClick={sharePublicProfileLink}><ProfileActionIcon name="share" size={16}/></button>
                {draft.profile_visibility==='public'&&draft.public_profile_slug
                  ? <a className="pb-privacy-icon-action" href={publicProfileUrl()} target="_blank" rel="noreferrer" aria-label={t('Open public profile','فتح الملف العام')} title={t('Open public profile','فتح الملف العام')}><PrivacyIcon name="external" size={16}/></a>
                  : <button type="button" className="pb-privacy-icon-action" disabled aria-label={t('Open public profile','فتح الملف العام')} title={t('Save and make your profile public to activate this link','احفظ واجعل ملفك عامًا لتفعيل الرابط')}><PrivacyIcon name="external" size={16}/></button>}
              </div>
            </div>
            {draft.profile_visibility!=='public'&&<div className="pb-privacy-link-status"><PrivacyIcon name="lock" size={16}/><span>{t('Your profile is private. Make it public and save your settings to activate this link.','ملفك خاص حاليًا. اجعله عامًا واحفظ الإعدادات لتفعيل الرابط.')}</span></div>}
            {draft.profile_visibility==='public'&&!draft.public_profile_slug&&<div className="pb-privacy-link-status"><PrivacyIcon name="info" size={16}/><span>{t('Save your privacy settings to activate this profile link.','احفظ إعدادات الخصوصية لتفعيل رابط الملف.')}</span></div>}
          </section>

          <section className="pb-privacy-panel pb-privacy-sections-panel">
            <div className="pb-privacy-panel-heading">
              <span className="pb-privacy-panel-icon"><PrivacyIcon name="eye" size={20}/></span>
              <div><h3>{t('Sections visible on your public profile','الأقسام الظاهرة في ملفك العام')}</h3><p>{t('Select only the sections you are comfortable sharing.','اختر فقط الأقسام التي ترغب في مشاركتها.')}</p></div>
            </div>
            <div className="pb-privacy-sections-grid">{[['overview','Profile overview','النبذة الأساسية','target'],['education','Education','التعليم','graduation'],['experience','Experience','الخبرات','briefcase'],['skills','Skills','المهارات','spark'],['projects','Projects','المشاريع','layers'],['certifications','Certificates','الشهادات','check-circle'],['languages','Languages','اللغات','language'],['links','Professional links','الروابط المهنية','external']].map(([value,en,arLabel,icon])=>{
              const selected=safeArray(draft.public_profile_sections).includes(value);
              return <label className={'pb-privacy-section-chip '+(selected?'is-selected':'')} key={value}>
                <input type="checkbox" checked={selected} onChange={()=>toggleValue('public_profile_sections',value)}/>
                <span className="pb-privacy-section-icon"><AdminIcon name={icon} size={18}/></span>
                <span className="pb-privacy-section-label">{t(en,arLabel)}</span>
                <span className="pb-privacy-section-check"><PrivacyIcon name="check" size={13}/></span>
              </label>;
            })}</div>
          </section>

          <section className="pb-privacy-panel pb-privacy-always-private">
            <div className="pb-privacy-always-copy">
              <span className="pb-privacy-always-icon"><PrivacyIcon name="shield" size={21}/></span>
              <div><h3>{t('Always private','تظل خاصة دائمًا')}</h3><p>{t('Your email address, uploaded CV, account identifiers and private application activity are never shown on your public profile.','لن يظهر بريدك الإلكتروني أو سيرتك الذاتية المرفوعة أو معرّفات حسابك أو نشاط التقديمات الخاصة على ملفك العام.')}</p></div>
            </div>
            <span className="pb-privacy-static-switch" role="switch" aria-checked="true" aria-label={t('Always private information protection is enabled','حماية المعلومات الخاصة مفعّلة')}><i/></span>
          </section>

          <div className="pb-privacy-footer">
            <div className="pb-privacy-footer-actions">
              <button type="button" className="pb-privacy-save-button" onClick={savePrivacy} disabled={saving}><PrivacyIcon name="check" size={17}/>{saving?t('Saving…','جارٍ الحفظ…'):t('Save privacy settings','حفظ إعدادات الخصوصية')}</button>
              <button type="button" className="pb-privacy-cancel-button" onClick={cancelPrivacyChanges} disabled={saving}><PrivacyIcon name="refresh" size={16}/>{t('Cancel changes','إلغاء التغييرات')}</button>
            </div>
            <div className="pb-privacy-footer-note"><PrivacyIcon name="info" size={17}/><span>{draft.profile_visibility==='public'?t('Your public profile will become available after saving.','سيصبح ملفك العام متاحًا بعد الحفظ.'):t('Your profile is currently private. Changes will be applied after saving.','ملفك خاص حاليًا. سيتم تطبيق التغييرات بعد الحفظ.')}</span></div>
          </div>
        </div>}
        </>}
      </section>
    </div>

    {suggestionForm&&<div className="pb-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSuggestionForm(null)}}><section className="pb-modal" role="dialog" aria-modal="true" aria-labelledby="pb-suggestion-title"><div className="pb-modal-heading"><div><h3 id="pb-suggestion-title">{t('Suggest an institution','اقتراح مؤسسة تعليمية')}</h3><p>{t('Your suggestion will be reviewed before it appears in the directory.','سيتم مراجعة اقتراحك قبل ظهوره في الدليل.')}</p></div><button type="button" onClick={()=>setSuggestionForm(null)}>×</button></div><div className="pb-form-grid">
      <Field label={t('Institution name','اسم المؤسسة')} className="pb-field-wide"><input required value={suggestionForm.name} onChange={event=>setSuggestionForm(current=>({...current,name:event.target.value}))}/></Field>
      <Field label={t('Country','الدولة')}><select value={suggestionForm.country_code} onChange={event=>setSuggestionForm(current=>({...current,country_code:event.target.value}))}>{countries.map(item=><option key={item.code} value={item.code}>{item[ar?'name_ar':'name_en']}</option>)}</select></Field>
      <Field label={t('City','المدينة')}><input value={suggestionForm.city} onChange={event=>setSuggestionForm(current=>({...current,city:event.target.value}))}/></Field>
      <Field label={t('Institution type','نوع المؤسسة')}><select value={suggestionForm.institution_type} onChange={event=>setSuggestionForm(current=>({...current,institution_type:event.target.value}))}>{[['university','University','جامعة'],['college','College','كلية'],['institute','Institute','معهد'],['academy','Academy','أكاديمية'],['technical','Technical institution','مؤسسة تكنولوجية'],['other','Other','أخرى']].map(([value,en,arLabel])=><option key={value} value={value}>{t(en,arLabel)}</option>)}</select></Field>
      <Field label={t('Ownership','الملكية')}><select value={suggestionForm.ownership} onChange={event=>setSuggestionForm(current=>({...current,ownership:event.target.value}))}>{[['unknown','Not sure','غير محدد'],['public','Government / Public','حكومية'],['private','Private','خاصة'],['national','National / Non-profit','أهلية'],['international','International','دولية'],['government_supervised','Government supervised','تحت إشراف حكومي'],['military','Military','عسكرية']].map(([value,en,arLabel])=><option key={value} value={value}>{t(en,arLabel)}</option>)}</select></Field>
      <Field label={t('Official website','الموقع الرسمي')} className="pb-field-wide"><input value={suggestionForm.website} onChange={event=>setSuggestionForm(current=>({...current,website:event.target.value}))} placeholder="https://"/></Field>
      <Field label={t('Additional information','معلومات إضافية')} className="pb-field-wide"><textarea rows="3" value={suggestionForm.notes} onChange={event=>setSuggestionForm(current=>({...current,notes:event.target.value}))}/></Field>
    </div><div className="pb-form-actions"><button type="button" className="pb-button pb-button-ghost" onClick={()=>setSuggestionForm(null)}>{t('Cancel','إلغاء')}</button><button type="button" className="pb-button" disabled={suggestionSaving||!suggestionForm.name.trim()} onClick={suggestInstitution}>{suggestionSaving?t('Sending…','جاري الإرسال…'):t('Send for review','إرسال للمراجعة')}</button></div></section></div>}
    {educationDeleteTarget&&<div className="pb-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!saving)setEducationDeleteTarget(null)}}>
      <section className="pb-modal pb-education-delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="pb-education-delete-title" aria-describedby="pb-education-delete-description">
        <div className="pb-modal-heading">
          <div className="pb-education-delete-icon"><AdminIcon name="trash" size={19}/></div>
          <div className="pb-education-delete-copy">
            <h3 id="pb-education-delete-title">{t('Delete education record?','حذف المؤهل التعليمي؟')}</h3>
            <p id="pb-education-delete-description">{t('This will permanently remove this education entry from your profile.','سيؤدي هذا إلى حذف المؤهل التعليمي من ملفك الشخصي نهائيًا.')}</p>
          </div>
          <button type="button" className="pb-modal-close" aria-label={t('Close','إغلاق')} disabled={saving} onClick={()=>setEducationDeleteTarget(null)}>×</button>
        </div>
        <div className="pb-education-delete-summary">
          <strong>{educationDeleteTarget.institution_name||educationDeleteTarget.institution_name_en}</strong>
          <small>{[educationDeleteTarget.degree_level,educationDeleteTarget.field_of_study].filter(Boolean).join(' · ')}</small>
        </div>
        <div className="pb-form-actions">
          <button type="button" className="secondary" disabled={saving} onClick={()=>setEducationDeleteTarget(null)}>{t('Cancel','إلغاء')}</button>
          <button type="button" className="pb-education-delete-confirm" disabled={saving} onClick={async()=>{const deleted=await deleteCollection('profile_education',educationDeleteTarget.id,'education',true);if(deleted)setEducationDeleteTarget(null);}}>
            {saving?t('Deleting…','جارٍ الحذف…'):t('Delete education','حذف المؤهل')}
          </button>
        </div>
      </section>
    </div>}
  </div>;
}

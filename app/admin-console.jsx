'use client';

import React,{useEffect,useId,useMemo,useState} from 'react';
import {evaluate as evaluateMatch,WEIGHTS} from '../lib/matching.mjs';

const PERMISSIONS=[
 ['dashboard.view','Dashboard','لوحة المعلومات'],
 ['opportunities.manage','Manage opportunities','إدارة الفرص'],
 ['opportunities.review','Review opportunities','مراجعة الفرص'],
 ['catalog.manage','Manage catalog','إدارة البيانات الأساسية'],
 ['sources.manage','Manage sources','إدارة المصادر'],
 ['eligibility.manage','Eligibility rules','قواعد الأهلية'],
 ['matching.manage','Matching engine','محرك المطابقة'],
 ['cms.manage','Homepage content','محتوى الرئيسية'],
 ['users.view','View users','عرض المستخدمين'],
 ['reports.manage','Manage reports','إدارة البلاغات'],
 ['audit.view','Audit log','سجل التدقيق'],
 ['analytics.view','Analytics','التحليلات'],
 ['notifications.manage','Notifications','الإشعارات'],
 ['system.view','System health','حالة النظام'],
 ['system.manage','System settings','إعدادات النظام'],
 ['quality.view','Data quality','جودة البيانات']
];
const WEIGHT_LABELS={academic:['Academic fit','التوافق الأكاديمي'],eligibility:['Eligibility','الأهلية'],skills:['Skills','المهارات'],language:['Language','اللغة'],experience:['Experience','الخبرة'],preferences:['Preferences','التفضيلات']};
const RULE_FIELDS=[
 {value:'country',label:['Country','الدولة'],operators:['eq','includes'],type:'text'},
 {value:'education_level',label:['Education level','المستوى التعليمي'],operators:['eq'],type:'text'},
 {value:'major',label:['Major','التخصص'],operators:['eq','includes'],type:'text'},
 {value:'languages',label:['Languages','اللغات'],operators:['includes','eq'],type:'text'},
 {value:'skills',label:['Skills','المهارات'],operators:['includes','eq'],type:'text'},
 {value:'experience_years',label:['Experience years','سنوات الخبرة'],operators:['gte','eq'],type:'number'},
 {value:'graduation_year',label:['Graduation year','سنة التخرج'],operators:['gte','eq'],type:'number'}
];
const PERMISSION_MAP=Object.fromEntries(PERMISSIONS);
const fmt=(value,ar=false)=>value==null?'—':new Intl.NumberFormat(ar?'ar-EG-u-nu-latn':'en-US').format(Number(value)||0);
const dateText=(value,ar=false)=>value?new Intl.DateTimeFormat(ar?'ar-EG':'en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'—';
const errorText=(e)=>e?.message||String(e||'Something went wrong');

export function AdminIcon({name='grid',size=18}){
 const common={fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round'};
 const shapes={
  home:<><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/></>,
  bars:<><path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/></>,
  bookmark:<path d="M6 4h12v17l-6-4-6 4z"/>,
  grid:<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  briefcase:<><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/></>,
  review:<><path d="m5 12 4 4L19 6"/><path d="M21 12a9 9 0 1 1-5.6-8.35"/></>,
  database:<><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></>,
  tags:<><path d="M20 13 11 22 2 13V4h9l9 9Z"/><circle cx="7" cy="9" r="1"/></>,
  building:<><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M10 21v-3h4v3"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></>,
  language:<><path d="M3 5h12M9 3v2m3 0c-.3 5-3.2 8.8-8 11m2-7c1.3 2.7 3.8 5.1 7 7"/><path d="m14 21 4-10 4 10m-6.5-3h5"/></>,
  key:<><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9 2 2-2 2-2-2-2 2 2 2-5 5"/></>,
  send:<><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
  save:<><path d="M4 3h14l3 3v15H3V3zM7 3v6h10V3M7 21v-8h10v8"/></>,
  'eye-off':<><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.2 3.8M6.2 6.2C3.5 8.1 2 12 2 12s3.6 7 10 7c1.1 0 2.1-.2 3-.5"/></>,
  eye:<><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></>,
  rocket:<><path d="M14 4c3-2 6-2 8-2 0 2 0 5-2 8l-7 7-6-6 7-7ZM7 11l-4 1-1 5 5-1m6 1-1 4-5 1 1-4M7 17l-3 3m11-13h.01"/></>,
  trash:<><path d="M3 6h18m-2 0-1 15H6L5 6m3 0V3h8v3M10 10v7m4-7v7"/></>,
  graduation:<><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c4 3 8 3 12 0v-5m4-2v7"/></>,
  book:<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M4 6v16m4-15h8m-8 4h8"/></>,
  archive:<><path d="M3 4h18v4H3z"/><path d="M5 8v12h14V8"/><path d="M10 12h4"/></>,
  copy:<><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  'chevron-down':<path d="m6 9 6 6 6-6"/>,
  'chevron-up':<path d="m6 15 6-6 6 6"/>,
  sliders:<><path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
  brain:<><path d="M12 4a3 3 0 0 0-5.8 1.2A3.5 3.5 0 0 0 4 11a3.5 3.5 0 0 0 2 6.1A3 3 0 0 0 12 19V4Zm0 0a3 3 0 0 1 5.8 1.2A3.5 3.5 0 0 1 20 11a3.5 3.5 0 0 1-2 6.1A3 3 0 0 1 12 19V4Z"/><path d="M8 9h2m4 3h2M8 15h2"/></>,
  users:<><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
  shield:<><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  flag:<><path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  panels:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M9 9h12"/></>,
  chart:<><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/></>,
  history:<><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5m4-1v5l4 2"/></>,
  activity:<><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8Z"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  refresh:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></>,
  check:<><path d="m5 12 4 4L19 6"/></>,
  alert:<><path d="M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></>,
  external:<><path d="M14 4h6v6m0-6-9 9"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
  close:<><path d="m18 6-12 12M6 6l12 12"/></>,
  chevron:<path d="m9 18 6-6-6-6"/>,
  filter:<><path d="M4 5h16M7 12h10m-7 7h4"/></>,
  headset:<><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.7-2 2.5-5 2.5"/></>,
  plus:<path d="M12 5v14M5 12h14"/>,
  download:<><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v3h16v-3"/></>,
  layers:<><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></>,
  loader:<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1"/>,
  'check-circle':<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
  user:<><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-1.5A5.5 5.5 0 0 1 10.5 14h3a5.5 5.5 0 0 1 5.5 5.5V21"/></>,
  sort:<path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/>,
  more:<><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  target:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  smile:<><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></>,
  trend:<path d="M7 17 17 7m0 0H9m8 0v8"/>,
  folder:<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>,
  phone:<><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/></>,
  send:<><path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4 18-7Z"/></>,
  file:<><path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></>,
  list:<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>,
  spark:<><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></>
 };
 shapes.help=<><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1-1.9 1.4-1.9 3"/><path d="M12 17.5h.01"/></>;
 shapes.system=<><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>;
 shapes.light=<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>;
 shapes.dark=<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>;
 shapes.sparkles=shapes.spark;
 shapes.edit=<><path d="m15 5 4 4"/><path d="M4 20l4.2-.8L20 7.4 16.6 4 4.8 15.8 4 20Z"/><path d="M13.5 6.5 17.5 10.5"/></>;
 shapes['map-pin']=<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>;
 shapes.trophy=<><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4M12 14v5m-4 2h8m-7-2h6"/></>;
 shapes.medal=<><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1 7 4.5-2.5 4.5 2.5-1-7"/><path d="m10 9 1.4 1.4L14.5 7"/></>;
 shapes.compass=<><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.3 5.2-4.7 1.8 1.8-4.7 5.2-2.3Z"/></>;
 shapes.chevron=<path d="m6 9 6 6 6-6"/>;
 shapes.graduate=shapes.graduation;
 shapes.logout=<><path d="M10 4H5v16h5m3-13 5 5-5 5m-5-5h13"/></>;
 shapes.arrow=<path d="M4 12h15m-6-6 6 6-6 6"/>;
 shapes.mail=<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></>;
 shapes.download=<><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>;
 shapes.circle=<circle cx="12" cy="12" r="9"/>;
 if(!Object.prototype.hasOwnProperty.call(shapes,name))return null;return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{shapes[name]}</svg>;
}

function PageHeading({eyebrow,icon,title,description,actions}){return <div className="admin-page-heading">{icon&&<span className="admin-heading-icon"><AdminIcon name={icon} size={24}/></span>}<div><span className="admin-eyebrow">{eyebrow||'FORSA ADMIN'}</span><h1>{title}</h1>{description&&<p>{description}</p>}</div>{actions&&<div className="admin-heading-actions">{actions}</div>}</div>}
function StatCard({icon,label,value,detail,tone='violet',onClick}){return <button type="button" className={'admin-stat-card '+tone} onClick={onClick} disabled={!onClick}><span className="admin-stat-icon"><AdminIcon name={icon} size={19}/></span><span className="admin-stat-copy"><small>{label}</small><strong dir="auto">{value??'—'}</strong>{detail&&<em>{detail}</em>}</span></button>}
function Notice({kind='info',children}){return <div className={'admin-notice '+kind}>{children}</div>}
function EmptyState({icon='grid',title,description}){return <div className="admin-empty"><AdminIcon name={icon} size={28}/><strong>{title}</strong>{description&&<p>{description}</p>}</div>}
function BarList({items=[],ar=false}){const max=Math.max(1,...items.map(x=>Number(x.count)||0));return <div className="admin-bar-list">{items.length?items.slice(0,8).map((x,i)=><div className="admin-bar-row" key={x.label||i}><div><span>{x.label||'—'}</span><b>{fmt(x.count,ar)}</b></div><i><span style={{width:((Number(x.count)||0)/max*100)+'%'}}/></i></div>):<EmptyState icon="chart" title={ar?'لا توجد بيانات كافية':'Not enough data yet'}/>}</div>}
export function TrendChart({rows=[],ar=false,series=['users','opportunities','applications'],smooth=false,height=170}){
 const id=useId(),[hover,setHover]=useState(null);
 const keys=series, palette={users:'#a75af8',opportunities:'#d7a653',applications:'#677cff'},colors=keys.map(key=>palette[key]);
 const max=Math.max(1,...rows.flatMap(r=>keys.map(k=>Number(r[k])||0)));
 const niceStep=v=>{const p=Math.pow(10,Math.floor(Math.log10(v)));return [1,2,2.5,5,10].map(m=>m*p).find(n=>n>=v)};
 const step=smooth?Math.max(1,niceStep(max/(6))):Math.max(1,Math.ceil(max/4)), lines=smooth?Math.max(1,Math.ceil(max/step)):4, ceiling=step*lines;
 const w=smooth?900:560,h=height,left=35,right=12,top=12,bottom=31,base=h-bottom;
 const flip=smooth&&ar;
 const x=i=>{const v=left+(rows.length<2?0:i*(w-left-right)/(rows.length-1));return flip?w-right-(v-left):v};
 const y=v=>base-(Number(v||0)/ceiling)*(base-top);
 const coordinates=k=>rows.map((r,i)=>({x:x(i),y:y(r[k])}));
 const linePath=k=>{
  const pts=coordinates(k);
  if(!pts.length)return '';
  if(pts.length===1)return 'M '+pts[0].x+' '+pts[0].y;
  return pts.reduce((path,point,i)=>{
   if(i===0)return 'M '+point.x+' '+point.y;
   const previous=pts[i-1],middle=(previous.x+point.x)/2;
   return path+' C '+middle+' '+previous.y+', '+middle+' '+point.y+', '+point.x+' '+point.y;
  },'');
 };
 const areaPath=k=>{
  const pts=coordinates(k);
  if(!pts.length)return '';
  return linePath(k)+' L '+pts[pts.length-1].x+' '+base+' L '+pts[0].x+' '+base+' Z';
 };
 const date=v=>v?new Intl.DateTimeFormat(ar?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(v)):'—';
 const names={users:ar?'مستخدمون جدد':'New users',opportunities:ar?'فرص مضافة':'New opportunities',applications:ar?'تحديثات التقديم':'Application updates'};
 const labels=keys.map(key=>names[key]);
 const active=hover!=null?rows[hover]:null;
 const ticks=rows.length?[...new Set(Array.from({length:Math.min(6,rows.length)},(_,i)=>Math.round(i*(rows.length-1)/Math.max(1,Math.min(6,rows.length)-1))))]:[];
 return <div className="admin-chart-wrap"><div className="admin-chart-legend">{keys.map((k,i)=><span key={k}><i style={{background:colors[i]}}/>{labels[i]}</span>)}</div>
 <div className="admin-chart-plot" dir="ltr">
 <svg className="admin-trend-chart" viewBox={'0 0 '+w+' '+h} preserveAspectRatio={smooth?'none':undefined} role="img" aria-label={ar?'نشاط المنصة حسب اليوم':'Daily platform activity'} onPointerLeave={()=>setHover(null)}>
 <defs>{keys.map((k,i)=><linearGradient key={k} id={id+'-'+k} x1="0%" x2="0%" y1="0%" y2="100%"><stop offset="0%" stopColor={colors[i]} stopOpacity={k==='users'?(smooth?'.55':'.34'):(smooth?'.28':'.17')}/><stop offset="100%" stopColor={colors[i]} stopOpacity=".015"/></linearGradient>)}</defs>
 {Array.from({length:lines+1},(_,i)=><g key={i}><line x1={left} x2={w-right} y1={y(i*step)} y2={y(i*step)} className="admin-chart-grid"/><text x={left-7} y={y(i*step)+3} textAnchor="end" className="admin-chart-label">{smooth?fmt(i*step,false):i*step}</text></g>)}
 {keys.map((k,i)=><path key={k+'-area'} d={areaPath(k)} fill={'url(#'+id+'-'+k+')'} stroke="none"/>)}
 {keys.map((k,i)=><path key={k} d={linePath(k)} fill="none" stroke={colors[i]} strokeWidth={k==='users'?'2.5':'2.1'} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>)}
 {ticks.map(i=>{const edge=i===0||i===rows.length-1,start=(i===0)!==flip;return <text key={i} x={x(i)} y={h-9} textAnchor={edge?(start?'start':'end'):'middle'} className="admin-chart-label">{date(rows[i].date)}</text>})}
 {active&&<g><line x1={x(hover)} x2={x(hover)} y1={top} y2={base} stroke="#a78bfa" strokeDasharray="3 3"/>{keys.map((k,i)=><circle key={k} cx={x(hover)} cy={y(active[k])} r="3.5" fill={colors[i]} stroke="var(--surface)" strokeWidth="1.5"/>)}</g>}
 {rows.map((r,i)=><rect key={r.date||i} x={Math.max(left,x(i)-(w-left-right)/Math.max(rows.length-1,1)/2)} y={top} width={Math.min((w-left-right)/Math.max(rows.length-1,1),w-right-Math.max(left,x(i)-(w-left-right)/Math.max(rows.length-1,1)/2))} height={base-top} fill="transparent" onPointerEnter={()=>setHover(i)}><title>{date(r.date)} · {keys.map((k,j)=>labels[j]+': '+(r[k]||0)).join(' · ')}</title></rect>)}
 </svg>
 {active&&<div className="admin-chart-tooltip" role="status" style={smooth?{left:Math.min(78,Math.max(2,x(hover)/w*100-(x(hover)/w>.5?24:-4)))+'%',right:'auto',top:'8px'}:undefined}><b>{date(active.date)}</b>{keys.map((k,i)=><span key={k}><i style={{background:colors[i]}}/>{labels[i]}: <strong>{fmt(active[k]||0,ar)}</strong></span>)}</div>}
 </div></div>
}
export function activityActionLabel(action,ar=false){
 const labels={
  CAMPAIGN_SCHEDULED:ar?'تمت جدولة حملة إشعارات':'Notification campaign scheduled',
  OPPORTUNITY_CREATED:ar?'تمت إضافة فرصة':'Opportunity created',
  OPPORTUNITY_UPDATED:ar?'تم تحديث فرصة':'Opportunity updated',
  OPPORTUNITY_APPROVED:ar?'تم اعتماد فرصة':'Opportunity approved',
  OPPORTUNITY_REJECTED:ar?'تم رفض فرصة':'Opportunity rejected',
  ROLE_UPDATED:ar?'تم تحديث صلاحية مستخدم':'User role updated',
  REPORT_ASSIGNED:ar?'تم تعيين بلاغ':'Report assigned',
  'INSERT:OPPORTUNITIES':ar?'تمت إضافة فرصة جديدة':'New opportunity created',
  'UPDATE:OPPORTUNITIES':ar?'تم تحديث فرصة':'Opportunity updated',
  USER_REGISTERED:ar?'تم تسجيل مستخدم جديد':'New user registered',
  OPPORTUNITY_SAVED:ar?'تم حفظ فرصة':'Opportunity saved',
  APPLICATION_UPDATED:ar?'تم تحديث حالة التقديم':'Application status updated'
 };
 const key=String(action||'').toUpperCase();
 return labels[key]||String(action||'Activity').replaceAll('_',' ').toLowerCase();
}
function ActivityFeed({items=[],ar=false,compact=false}){
 return <div className={'admin-activity-feed '+(compact?'compact':'')}>
  {items.length?items.map(x=><article key={x.id}><span className="admin-activity-dot"/><div><strong>{activityActionLabel(x.action,ar)}</strong><p>{x.entity_type==='notification_campaign'?(ar?'حملة إشعارات':'Notification campaign'):(x.entity_type||'system')}{x.details?.title?' · '+x.details.title:''}{x.actor_email?' · '+x.actor_email:''}</p><small>{dateText(x.created_at,ar)}</small></div></article>):<EmptyState icon="history" title={ar?'لا توجد عمليات مسجلة بعد':'No activity recorded yet'} description={ar?'ستظهر هنا العمليات الإدارية بعد تنفيذها.':'Administrative actions will appear here as they happen.'}/>}
 </div>
}

function OpportunityDonut({items=[],ar=false,t}){
 const colors={active:'#8B5CF6',pending_review:'#3B82F6',changes_requested:'#F59E0B',archived:'#64748B',draft:'#A78BFA',expired:'#EC4899',rejected:'#D65B72'};
 const labels={active:t('Active','نشطة'),pending_review:t('Pending review','قيد المراجعة'),changes_requested:t('Changes requested','مطلوب تعديل'),archived:t('Archived','مؤرشفة'),draft:t('Draft','مسودة'),expired:t('Expired','منتهية'),rejected:t('Rejected','مرفوضة')};
 const rows=(items||[]).map(x=>({key:x.label,count:Number(x.count)||0,label:labels[x.label]||x.label,color:colors[x.label]||'#8B63FF'})).filter(x=>x.count>0).sort((a,b)=>b.count-a.count);
 const total=rows.reduce((sum,x)=>sum+x.count,0);
 let cursor=0;
 const stops=rows.map(x=>{const from=cursor;cursor+=x.count/Math.max(total,1)*100;return x.color+' '+from+'% '+cursor+'%'}).join(',');
 const gradient=total?'conic-gradient('+stops+')':'conic-gradient(var(--line) 0 100%)';
 return <div className="admin-donut-layout">
  <div className="admin-donut" style={{background:gradient}} role="img" aria-label={t('Opportunities by status','توزيع الفرص حسب الحالة')}>
   <div className="admin-donut-center"><strong>{fmt(total,ar)}</strong><small>{t('Total opportunities','إجمالي الفرص')}</small></div>
  </div>
  <div className="admin-donut-legend">
   {(rows.length?rows:['active','pending_review','draft','expired'].map(key=>({key,label:labels[key],color:colors[key],count:0}))).map(x=><div key={x.key}><span className="admin-donut-key" style={{background:x.color}}/><span className="admin-donut-label">{x.label}</span><strong>{fmt(x.count,ar)}</strong><small>{total?(x.count/total*100).toFixed(1)+'%':'—'}</small></div>)}{!total&&<p className="admin-donut-note">{t('No opportunities yet','لا توجد فرص حتى الآن')}</p>}
  </div>
 </div>
}

function RecentOpportunitiesPanel({items=[],t,ar,go}){
 const statusLabels={active:t('Active','نشطة'),pending_review:t('Pending review','قيد المراجعة'),changes_requested:t('Changes requested','مطلوب تعديل'),archived:t('Archived','مؤرشفة'),draft:t('Draft','مسودة'),expired:t('Expired','منتهية'),rejected:t('Rejected','مرفوضة')};
 const statusTone={active:'success',pending_review:'warning',changes_requested:'warning',expired:'danger',rejected:'danger'};
 const categoryLabels={scholarship:t('Scholarship','منحة'),internship:t('Internship','تدريب'),job:t('Job','وظيفة'),course:t('Course','دورة'),program:t('Program','برنامج'),competition:t('Competition','مسابقة')};
 return <section className="admin-card admin-dashboard-recent-opps">
  <div className="admin-card-heading"><div><h2>{t('Latest opportunities and reviews','أحدث الفرص والمراجعات')}</h2><p>{t('Most recently added opportunity records','أحدث سجلات الفرص المضافة إلى قاعدة البيانات')}</p></div><button className="admin-link" onClick={()=>go('admin-opportunities')}>{t('View all','عرض الكل')} <AdminIcon name="external" size={13}/></button></div>
  {items.length?<div className="admin-dashboard-table-wrap"><table className="admin-dashboard-table"><thead><tr><th>{t('Opportunity','الفرصة')}</th><th>{t('Category','التصنيف')}</th><th>{t('Status','الحالة')}</th><th>{t('Added','تاريخ الإضافة')}</th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td><strong>{x.title||'—'}</strong><small>{x.organization||t('Organization not specified','لم تُحدد الجهة')}</small></td><td>{categoryLabels[x.category]||x.category||'—'}</td><td><span className={'admin-status '+(statusTone[x.status]||'')}>{statusLabels[x.status]||x.status||'—'}</span></td><td>{x.created_at?new Intl.DateTimeFormat(ar?'ar-EG':'en-GB',{day:'numeric',month:'short'}).format(new Date(x.created_at)):'—'}</td></tr>)}</tbody></table></div>:<div className="admin-dashboard-empty"><AdminIcon name="briefcase" size={23}/><strong>{t('No opportunities have been added yet','لم تتم إضافة فرص حتى الآن')}</strong><small>{t('Create the first opportunity to start building the public catalogue.','أضف أول فرصة لبدء بناء دليل الفرص المتاح للمستخدمين.')}</small><button className="admin-button primary small" onClick={()=>go('admin-opportunities')}>{t('Open opportunity management','فتح إدارة الفرص')}</button></div>}
 </section>
}

function AdminOperationsStatus({metrics={},notifications={},connected=false,loading=false,t,ar,go}){
 const rows=[
  {label:t('Database and dashboard','قاعدة البيانات ولوحة المؤشرات'),value:loading?t('Checking','جارٍ الفحص'):connected?t('Connected','متصلة'):t('Unavailable','غير متاحة'),tone:loading?'warning':connected?'success':'danger',icon:'database'},
  {label:t('Valid notification devices','أجهزة الإشعارات الصالحة'),value:fmt(notifications.valid_devices,ar),tone:Number(notifications.valid_devices)>0?'success':'warning',icon:'bell'},
  {label:t('Delivery queue · pending / failed','قائمة الإرسال · معلّق / فاشل'),value:fmt(notifications.pending,ar)+' / '+fmt(notifications.failed,ar),tone:Number(notifications.failed)>0?'danger':Number(notifications.pending)>0?'warning':'success',icon:'activity'},
  {label:t('Enabled opportunity sources','مصادر الفرص المفعّلة'),value:fmt(metrics.sources_total,ar),tone:Number(metrics.sources_total)>0?'success':'warning',icon:'globe'}
 ];
 return <section className="admin-card admin-dashboard-system">
  <div className="admin-card-heading"><div><h2>{t('System status','حالة النظام')}</h2><p>{t('Live indicators from connected services and records','مؤشرات مباشرة من الخدمات والسجلات المتصلة')}</p></div><AdminIcon name="activity" size={19}/></div>
  <div className="admin-system-list">{rows.map(x=><div key={x.label}><span className="admin-system-icon"><AdminIcon name={x.icon} size={15}/></span><span className="admin-system-copy"><strong>{x.label}</strong><small className={'admin-status '+x.tone}>{x.value}</small></span><i className={'admin-system-dot '+x.tone}/></div>)}</div>
  <div className="admin-system-footer"><span>{t('Accepted by provider','قبلها مزود الخدمة')}: <strong>{fmt(notifications.accepted,ar)}</strong></span><button className="admin-link" onClick={()=>go('admin-health')}>{t('Run full checks','فحوصات كاملة')} <AdminIcon name="external" size={13}/></button></div>
 </section>
}

export function AdminDashboard({db,user,t,ar,go,role,onAddOpportunity,canAccess=()=>true,onConnection}){
 const [days,setDays]=useState(30),[data,setData]=useState(null),[extras,setExtras]=useState(null),[activity,setActivity]=useState([]),[quality,setQuality]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 async function load(){
  setLoading(true);setError('');onConnection?.('checking');
  try{
   const [d,x,a,q]=await Promise.all([
    db.rpc('forsa_admin_dashboard',{p_days:days}),
    db.rpc('forsa_admin_dashboard_extras',{p_days:days}),
    db.rpc('forsa_admin_activity',{p_limit:6}),
    db.rpc('forsa_admin_quality_report')
   ]);
   if(d.error)throw d.error;
   if(x.error)throw x.error;
   if(a.error)throw a.error;
   setData(d.data||null);setExtras(x.data||null);setActivity(a.data||[]);setQuality(q.error?null:q.data||null);onConnection?.(q.error?'partial':'connected');
  }catch(e){setError(errorText(e));onConnection?.('error')}
  finally{setLoading(false)}
 }
 useEffect(()=>{load()},[user?.id,days]);
 const m=data?.metrics||{},n=data?.notifications||{};
 const qualityCount=quality?['missing_official_url','missing_source','missing_deadline','missing_organization','unverified_active','possible_duplicates'].reduce((sum,key)=>sum+(Number(quality[key])||0),0):null;
 const outcomes=Number(n.accepted||0)+Number(n.failed||0)+Number(n.uncertain||0);
 const acceptanceRate=outcomes?Math.round(Number(n.accepted||0)/outcomes*1000)/10:null;
 const actions=[
  {key:'review',icon:'review',label:t('Opportunities awaiting review','فرص تنتظر المراجعة'),count:m.opportunities_pending||0,to:'admin-review',tone:'warning'},
  {key:'changes',icon:'review',label:t('Opportunities awaiting corrections','فرص بانتظار التعديلات'),count:m.opportunities_changes_requested||0,to:'admin-opportunities',tone:'warning'},
  {key:'reports',icon:'flag',label:t('Open user reports','بلاغات المستخدمين المفتوحة'),count:m.reports_open||0,to:'admin-reports',tone:'danger'},
  {key:'sources',icon:'database',label:t('Sources needing manual review','مصادر تحتاج مراجعة يدوية'),count:m.sources_need_review||0,to:'admin-sources',tone:'warning'},
  {key:'quality',icon:'alert',label:t('Data quality flags','ملاحظات جودة البيانات'),count:qualityCount,to:'admin-quality',tone:'info'},
  {key:'push',icon:'bell',label:t('Failed notification deliveries','إشعارات فشل توصيلها'),count:m.notification_failed||0,to:'admin-notifications',tone:'danger'}
 ];
 const visibleActions=actions.filter(x=>canAccess(x.to));
 const openActions=visibleActions.filter(x=>x.count===null?false:Number(x.count)>0);
 return <div className="admin-page admin-dashboard-page">
  <PageHeading eyebrow={role==='super_admin'?'FORSA SUPER ADMIN':'FORSA ADMIN'} title={t('Platform overview','نظرة عامة على فرصة')} description={t('The live control center for platform growth, opportunity operations and service health.','مركز التحكم المباشر لنمو المنصة وإدارة الفرص ومتابعة حالة الخدمات.')} actions={<div className="admin-dashboard-quick-actions"><button className="admin-button secondary" onClick={()=>go('admin-roles')}><AdminIcon name="users"/> {t('Manage roles','إدارة الأدوار')}</button><button className="admin-button secondary" onClick={()=>go('admin-notifications')}><AdminIcon name="bell"/> {t('Send notification','إرسال إشعار')}</button><button className="admin-button secondary" onClick={()=>go('admin-review')}><AdminIcon name="review"/> {t('Review queue','مراجعة المعلق')}</button>{onAddOpportunity&&<button className="admin-button primary" onClick={onAddOpportunity}><AdminIcon name="briefcase"/> {t('Add opportunity','إضافة فرصة')}</button>}</div>}/>
  {error&&<Notice kind="danger">{error}</Notice>}
  <div className="admin-section-title admin-dashboard-kpi-heading"><div><h2>{t('Platform at a glance','المؤشرات الرئيسية للمنصة')}</h2><p>{t('Live counts and rates calculated from production records','أعداد ونسب مباشرة محسوبة من سجلات قاعدة البيانات')}</p></div><div className="admin-dashboard-kpi-tools"><span className={'admin-live '+(loading||error?'checking':'')}><i/> {loading?t('Updating','جارٍ التحديث'):error?t('Unavailable','تعذر التحديث'):t('Live data','بيانات مباشرة')}</span><div className="admin-dashboard-period"><div className="admin-period-field"><label htmlFor="admin-report-period">{t('Reporting period','الفترة الزمنية')}</label><div className="admin-period-select"><AdminIcon name="calendar" size={15}/><select id="admin-report-period" value={days} onChange={e=>setDays(Number(e.target.value))}><option value="7">{t('Last 7 days','آخر 7 أيام')}</option><option value="30">{t('Last 30 days','آخر 30 يومًا')}</option><option value="90">{t('Last 90 days','آخر 90 يومًا')}</option></select><AdminIcon name="chevron-down" size={13}/></div></div><button type="button" className="admin-button secondary admin-period-refresh" onClick={load} disabled={loading}><AdminIcon name="refresh" size={15}/> {t('Refresh','تحديث')}</button></div></div></div>
  <div className="admin-stats-grid admin-dashboard-stats">
   <StatCard icon="review" label={t('Pending review','قيد المراجعة')} value={loading?'…':fmt(m.opportunities_pending,ar)} detail={t('Changes requested: ','تعديلات مطلوبة: ')+fmt(m.opportunities_changes_requested,ar)} tone="amber" onClick={()=>go('admin-review')}/>
   <StatCard icon="users" label={t('Active users','المستخدمون النشطون')} value={loading?'…':fmt(extras?.users_active,ar)} detail={t('Of ','من إجمالي ')+fmt(m.users_total,ar)+' '+t('registered users','مستخدم مسجل')} onClick={()=>go('admin-users')}/>
   <StatCard icon="database" label={t('Enabled sources','المصادر المفعّلة')} value={loading?'…':fmt(m.sources_total,ar)} detail={t('Need review: ','تحتاج مراجعة: ')+fmt(m.sources_need_review,ar)} onClick={()=>go('admin-sources')}/>
   <StatCard icon="users" label={t('Profile completion','اكتمال الملفات الشخصية')} value={loading?'…':fmt(m.profile_completion_rate,ar)+'%'} detail={t('Complete: ','مكتملة: ')+fmt(m.profiles_complete,ar)+' / '+fmt(m.profiles_total,ar)} onClick={()=>go('admin-analytics')}/>
   <StatCard icon="briefcase" label={t('Active opportunities','الفرص النشطة')} value={loading?'…':fmt(m.opportunities_active,ar)} detail={t('Total records: ','إجمالي السجلات: ')+fmt(m.opportunities_total,ar)} onClick={()=>go('admin-opportunities')}/>
   <StatCard icon="flag" label={t('Open reports','البلاغات المفتوحة')} value={loading?'…':fmt(m.reports_open,ar)} detail={t('Open and in progress','مفتوحة وقيد المعالجة')} tone="rose" onClick={()=>go('admin-reports')}/>
   <StatCard icon="bell" label={t('Provider acceptance rate','نسبة قبول مزود الإشعارات')} value={loading?'…':acceptanceRate===null?'—':fmt(acceptanceRate,ar)+'%'} detail={t('Accepted: ','مقبولة: ')+fmt(n.accepted,ar)+' · '+t('Failed: ','فاشلة: ')+fmt(n.failed,ar)} tone="green" onClick={()=>go('admin-notifications')}/>
   <StatCard icon="shield" label={t('Data connection','اتصال البيانات')} value={loading?'…':error?t('Unavailable','غير متاح'):data?t('Connected','متصل'):'—'} detail={t('Dashboard database checks','فحوصات بيانات لوحة الإدارة')} tone={error?'rose':'green'} onClick={()=>go('admin-health')}/>
  </div>
  <div className="admin-dashboard-main-grid">
   <section className="admin-card admin-dashboard-actions-card"><div className="admin-card-heading"><div><h2>{t('Action center','مركز المهام')}</h2><p>{t('Items that need an administrator response','عناصر تحتاج إلى تدخل الإدارة')}</p></div><span className="admin-count">{fmt(openActions.length,ar)} {t('open','مفتوحة')}</span></div>
    {loading?<div className="admin-skeleton"/>:<div className="admin-action-list">{visibleActions.map(item=><button type="button" key={item.key} onClick={()=>go(item.to)} disabled={!!error}><span className="admin-action-icon"><AdminIcon name={item.icon} size={15}/></span><span className="admin-action-number">{error?'—':fmt(item.count,ar)}</span><span className="admin-action-copy"><strong>{item.label}</strong></span><span className={'admin-task-priority '+(!item.count?'clear':item.tone)}>{error?'—':item.count===null?t('Unknown','غير معروف'):!item.count?t('Clear','لا يوجد'):item.tone==='danger'?t('High','عالي'):item.tone==='warning'?t('Medium','متوسط'):t('Review','مراجعة')}</span><AdminIcon name="chevron" size={12}/></button>)}</div>}
   </section>
   <section className="admin-card admin-trend-card"><div className="admin-card-heading"><div><h2>{t('Platform activity','نشاط المنصة')}</h2><p>{t('Daily registrations, new opportunities and application updates','التسجيلات اليومية والفرص الجديدة وتحديثات التقديم')}</p></div><span className="admin-card-period">{fmt(days,ar)} {t('days','يومًا')}</span></div>{loading?<div className="admin-skeleton"/>:<TrendChart rows={data?.daily||[]} ar={ar}/>}</section>
   <section className="admin-card admin-dashboard-distribution"><div className="admin-card-heading"><div><h2>{t('Opportunity distribution','توزيع الفرص')}</h2><p>{t('Current records by workflow status','السجلات الحالية حسب حالة سير العمل')}</p></div><AdminIcon name="chart" size={19}/></div>{loading?<div className="admin-skeleton"/>:<OpportunityDonut items={data?.opportunities_by_status||[]} ar={ar} t={t}/>}</section>
  </div>
  <div className="admin-dashboard-bottom-grid">
   <AdminOperationsStatus metrics={m} notifications={n} connected={!!data&&!error} loading={loading} t={t} ar={ar} go={go}/>
   <section className="admin-card admin-dashboard-activity"><div className="admin-card-heading"><div><h2>{t('Recent administrative activity','آخر العمليات الإدارية')}</h2><p>{t('Latest actions recorded in the audit log','أحدث العمليات المسجلة في سجل التدقيق')}</p></div><button className="admin-link" onClick={()=>go('admin-audit')}>{t('View all','عرض الكل')} <AdminIcon name="external" size={13}/></button></div>{loading?<div className="admin-skeleton"/>:<ActivityFeed items={activity} ar={ar}/>}</section>
   <RecentOpportunitiesPanel items={extras?.recent_opportunities||[]} t={t} ar={ar} go={go}/>
  </div>
  <p className="admin-footnote">{t('Last updated: ','آخر تحديث: ')}{dateText(data?.generated_at,ar)} · {t('All displayed metrics are database-backed.','جميع المؤشرات المعروضة مرتبطة ببيانات قاعدة البيانات.')}</p>
 </div>
}
export function AdminAnalytics({db,user,t,ar,go}){
 const [days,setDays]=useState(30),[data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 async function load(){setLoading(true);setError('');const r=await db.rpc('forsa_admin_dashboard',{p_days:days});if(r.error)setError(errorText(r.error));else setData(r.data);setLoading(false)}
 useEffect(()=>{load()},[user?.id,days]);
 const m=data?.metrics||{};
 return <div className="admin-page"><PageHeading title={t('Platform analytics','تحليلات المنصة')} description={t('Understand growth, opportunity supply and user engagement using database-backed metrics.','افهم نمو المنصة وحجم الفرص وتفاعل المستخدمين من خلال مؤشرات قاعدة البيانات.')} actions={<select value={days} onChange={e=>setDays(Number(e.target.value))}><option value="7">{t('7 days','7 أيام')}</option><option value="30">{t('30 days','30 يومًا')}</option><option value="90">{t('90 days','90 يومًا')}</option></select>}/>{error&&<Notice kind="danger">{error}</Notice>}
 <div className="admin-stats-grid compact"><StatCard icon="users" label={t('Total users','إجمالي المستخدمين')} value={loading?'…':fmt(m.users_total,ar)} detail={t('New in period: ','جدد خلال الفترة: ')+fmt(m.users_new,ar)}/><StatCard icon="briefcase" label={t('Opportunities','الفرص')} value={loading?'…':fmt(m.opportunities_total,ar)} detail={t('Active: ','نشطة: ')+fmt(m.opportunities_active,ar)}/><StatCard icon="activity" label={t('Applications','التقديمات')} value={loading?'…':fmt(m.applications_total,ar)} detail={t('Saved: ','محفوظة: ')+fmt(m.saved_total,ar)}/><StatCard icon="bell" label={t('Notification clicks','نقرات الإشعارات')} value={loading?'…':fmt(data?.notifications?.clicks,ar)} detail={t('Provider accepted: ','قبلها مزود الخدمة: ')+fmt(data?.notifications?.accepted,ar)}/><StatCard icon="check" label={t('Verified users','المستخدمون المؤكدون')} value={loading?'…':fmt((m.users_total||0)-(m.users_unverified||0),ar)} detail={t('Email confirmed','تم تأكيد البريد')} /></div>
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Activity over time','النشاط عبر الزمن')}</h2><p>{t('Daily counts for the selected period','الأعداد اليومية خلال الفترة المختارة')}</p></div></div>{loading?<div className="admin-skeleton"/>:<TrendChart rows={data?.daily||[]} ar={ar}/>}</section>
 <div className="admin-dashboard-grid two"><section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Opportunity categories','تصنيفات الفرص')}</h2><p>{t('Total records by category','إجمالي السجلات حسب التصنيف')}</p></div></div><BarList items={data?.categories||[]} ar={ar}/></section><section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Countries','الدول')}</h2><p>{t('Top locations by opportunity count','أبرز الدول حسب عدد الفرص')}</p></div></div><BarList items={data?.countries||[]} ar={ar}/></section></div>
 <div className="admin-dashboard-grid two"><section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Opportunities by status','الفرص حسب الحالة')}</h2><p>{t('Draft, review, published and closed records','المسودات والمراجعة والمنشورة والمنتهية')}</p></div></div><BarList items={data?.opportunities_by_status||[]} ar={ar}/></section><section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Application status funnel','مراحل التقديم')}</h2><p>{t('Tracked application statuses','حالات التقديم المسجلة')}</p></div></div><BarList items={data?.application_statuses||[]} ar={ar}/></section></div>
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Engagement indicators','مؤشرات التفاعل')}</h2><p>{t('Counts are totals unless a period is explicitly shown.','الأعداد إجمالية ما لم يُذكر أنها تخص فترة محددة.')}</p></div></div><div className="admin-metric-list">{[[t('Applications tracked','التقديمات المتابعة'),m.applications_total],[t('Saved opportunities','الفرص المحفوظة'),m.saved_total],[t('Profiles complete','الملفات المكتملة'),m.profiles_complete],[t('Average profile completion','متوسط اكتمال الملف'),(fmt(m.profile_completion_rate,ar)+'%')],[t('Push campaigns','حملات الإشعارات'),m.notification_campaigns],[t('Failed push attempts','محاولات الإرسال الفاشلة'),m.notification_failed],[t('Pending push attempts','محاولات الإرسال المعلقة'),m.notification_pending]].map(([label,value])=><div key={label}><span>{label}</span><strong>{fmt(value,ar)}</strong></div>)}</div></section>
 </div>
}

export function AdminSources({db,user,t,ar,catalog,onRefresh}){
 const [note,setNote]=useState({}),[busy,setBusy]=useState(''),[error,setError]=useState(''),[filter,setFilter]=useState('all'),[query,setQuery]=useState('');
 const rows=(catalog||[]).filter(x=>x.kind==='source');
 const needs=x=>!x.url||!x.last_reviewed_at||Date.now()-Date.parse(x.last_reviewed_at)>30*86400000;
 async function mark(x){setBusy(x.id);setError('');const r=await db.rpc('forsa_admin_mark_source_reviewed',{p_source_id:x.id,p_note:note[x.id]??x.last_review_note??''});if(r.error)setError(errorText(r.error));else await onRefresh?.();setBusy('')}
 const visible=rows.filter(x=>(filter==='all'||(filter==='needs'&&needs(x))||(filter==='reviewed'&&!needs(x))||filter===x.source_type)&&(!query||[x.name,x.description,x.url,x.source_owner].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase()))));
 return <div className="admin-page"><PageHeading icon="database" title={t('Source registry','سجل المصادر')} description={t('Maintain official source records and track manual verification. API, RSS and partner entries are registry records only until a secure ingestion connector is configured.','إدارة المصادر الرسمية ومتابعة التحقق اليدوي. سجلات API وRSS والشركاء تظل بيانات تعريفية حتى إعداد موصل جلب آمن.') } actions={<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{t('All sources','كل المصادر')}</option><option value="needs">{t('Needs review','تحتاج مراجعة')}</option><option value="reviewed">{t('Recently reviewed','تمت مراجعتها')}</option>{['manual','api','rss','partner'].map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select>}/>{error&&<Notice kind="danger">{error}</Notice>}
 <div className="admin-stats-grid compact"><StatCard icon="database" label={t('All sources','كل المصادر')} value={fmt(rows.length,ar)}/><StatCard icon="alert" label={t('Need review','تحتاج مراجعة')} value={fmt(rows.filter(needs).length,ar)} tone="amber"/><StatCard icon="check" label={t('Reviewed within 30 days','مراجعة خلال 30 يومًا')} value={fmt(rows.filter(x=>!needs(x)).length,ar)} tone="green"/></div>
 <section className="admin-card"><div className="admin-table-toolbar"><form onSubmit={e=>e.preventDefault()}><input aria-label={t('Search sources','ابحث في المصادر')} placeholder={t('Search name, owner or URL…','ابحث بالاسم أو المسؤول أو الرابط…')} value={query} onChange={e=>setQuery(e.target.value)}/></form><span className="admin-count">{fmt(visible.length,ar)} / {fmt(rows.length,ar)}</span></div>
 <div className="admin-card-heading"><div><h2>{t('Source records','سجلات المصادر')}</h2><p>{t('Edit metadata in the source catalog form below. Last review is an explicit human action.','عدّل البيانات من نموذج سجل المصادر بالأسفل. تسجيل المراجعة إجراء يدوي صريح.')}</p></div></div>
 {visible.length?<div className="admin-source-list">{visible.map(x=><article key={x.id}><div className="admin-source-main"><span className="admin-source-icon"><AdminIcon name="database"/></span><div><strong>{x.name}</strong><p>{x.source_type?.toUpperCase()||'MANUAL'} · {x.url?<a href={x.url} target="_blank" rel="noopener noreferrer">{x.url}</a>:t('No official URL','لا يوجد رابط رسمي')}</p>{x.source_owner&&<small>{t('Owner: ','المسؤول: ')}{x.source_owner}</small>}<small>{needs(x)?t('Review required','تحتاج مراجعة'):t('Reviewed','تمت المراجعة')} · {dateText(x.last_reviewed_at,ar)}</small>{x.source_type&&x.source_type!=='manual'&&<small>{t('Registry only · automated fetching is not configured','سجل تعريفي فقط · لم يتم إعداد الجلب الآلي')}</small>}{x.last_review_note&&<small>{t('Note: ','ملاحظة: ')}{x.last_review_note}</small>}</div></div><div className="admin-source-action"><textarea rows={2} maxLength={2000} value={note[x.id]??x.last_review_note??''} onChange={e=>setNote(v=>({...v,[x.id]:e.target.value}))} placeholder={t('Manual review note (optional)','ملاحظة المراجعة اليدوية (اختياري)')}/><button className="admin-button secondary" disabled={busy===x.id||!x.url} onClick={()=>mark(x)}>{busy===x.id?t('Saving…','جارٍ الحفظ'):t('Mark reviewed','تسجيل المراجعة')}</button></div></article>)}</div>:<EmptyState icon="database" title={t('No source records match this filter','لا توجد مصادر مطابقة')}/>}
 </section></div>
}
export function AdminEligibility({db,user,t,ar,opportunities,onRefresh}){
 const [selected,setSelected]=useState(''),[rules,setRules]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const records=opportunities||[];
 useEffect(()=>{const item=records.find(x=>x.id===selected)||records[0];if(item){setSelected(item.id);setRules(Array.isArray(item.eligibility_rules)?item.eligibility_rules:[])}},[records.length,selected]);
 const item=records.find(x=>x.id===selected);
 function add(){setRules(v=>[...v,{field:'country',operator:'eq',expected:'',mandatory:true}])}
 function patch(i,key,value){setRules(v=>v.map((x,n)=>n===i?{...x,[key]:value}:x))}
 async function save(){if(!item)return;setBusy(true);setError('');setNotice('');const normalized=rules.map(r=>({...r,expected: ['experience_years','graduation_year'].includes(r.field)?Number(r.expected):String(r.expected||'').trim()}));if(normalized.some(r=>!r.field||!r.operator||r.expected===''||r.expected==null||(['experience_years','graduation_year'].includes(r.field)&&(!Number.isFinite(r.expected)||r.expected<0)))){setError(t('Complete every rule with a valid value.','أكمل كل قاعدة بقيمة صحيحة.'));setBusy(false);return}const result=await db.from('opportunities').update({eligibility_rules:normalized}).eq('id',item.id);if(result.error)setError(errorText(result.error));else{setNotice(t('Eligibility rules saved.','تم حفظ قواعد الأهلية.'));await onRefresh?.()}setBusy(false)}
 const sample=useMemo(()=>item?evaluateMatch({country:'Egypt',education_level:'Bachelor',major:'Computer Science',skills:'Python, SQL',languages:'English',experience_years:2,graduation_year:2025}, {...item,eligibility_rules:rules}):null,[item,rules]);
 return <div className="admin-page"><PageHeading icon="sliders" title={t('Eligibility rule builder','منشئ قواعد الأهلية')} description={t('Create structured mandatory checks for each opportunity. Unknown profile data remains unknown; it is not treated as a pass.','أنشئ شروط أهلية إلزامية لكل فرصة. البيانات غير المعروفة تظل غير معروفة ولا تُعتبر اجتيازًا للشرط.')}/>
 {error&&<Notice kind="danger">{error}</Notice>}{notice&&<Notice kind="success">{notice}</Notice>}
 <section className="admin-card"><div className="admin-form-grid"><label>{t('Select opportunity','اختر الفرصة')}<select value={selected} onChange={e=>{const x=records.find(o=>o.id===e.target.value);setSelected(e.target.value);setRules(x?.eligibility_rules||[])}}><option value="">{t('Choose…','اختر…')}</option>{records.map(o=><option key={o.id} value={o.id}>{o.title}</option>)}</select></label><div><span className="admin-field-label">{t('Current status','الحالة الحالية')}</span><strong>{item?.status||'—'}</strong></div></div>
 {item?<><div className="admin-card-heading"><div><h2>{t('Eligibility conditions','شروط الأهلية')}</h2><p>{t('These rules are stored with this opportunity and evaluated by the matching engine.','تُحفظ هذه الشروط مع الفرصة ويقيّمها محرك المطابقة.')}</p></div><button className="admin-button secondary" onClick={add} ><AdminIcon name="plus" size={15}/> {t('Add rule','إضافة شرط')}</button></div>
 {rules.length?rules.map((r,i)=>{const field=RULE_FIELDS.find(x=>x.value===r.field)||RULE_FIELDS[0];return <div className="admin-rule-row" key={i}><label>{t('Field','الحقل')}<select value={r.field} onChange={e=>{const f=RULE_FIELDS.find(x=>x.value===e.target.value);patch(i,'field',e.target.value);patch(i,'operator',f.operators[0])}}>{RULE_FIELDS.map(f=><option key={f.value} value={f.value}>{t(...f.label)}</option>)}</select></label><label>{t('Condition','الشرط')}<select value={r.operator} onChange={e=>patch(i,'operator',e.target.value)}>{field.operators.map(o=><option key={o} value={o}>{o==='eq'?t('Equals','يساوي'):o==='gte'?t('At least','على الأقل'):t('Includes','يتضمن')}</option>)}</select></label><label>{t('Required value','القيمة المطلوبة')}<input type={field.type==='number'?'number':'text'} min={field.type==='number'?0:undefined} value={r.expected??''} onChange={e=>patch(i,'expected',e.target.value)}/></label><label className="admin-rule-required"><input type="checkbox" checked={r.mandatory!==false} onChange={e=>patch(i,'mandatory',e.target.checked)}/>{t('Mandatory','إلزامي')}</label><button className="admin-icon-button danger" onClick={()=>setRules(v=>v.filter((_,n)=>n!==i))} aria-label={t('Remove rule','حذف الشرط')}><AdminIcon name="close"/></button></div>}) : <EmptyState icon="sliders" title={t('No custom eligibility rules','لا توجد شروط أهلية مخصصة')} description={t('Add a condition to make eligibility checks more specific.','أضف شرطًا لجعل فحص الأهلية أكثر تحديدًا.')}/>}
 <div className="admin-rule-preview"><div><strong>{t('Test profile preview','معاينة ملف تجريبي')}</strong><p>{t('Sample: Egypt · Bachelor · Computer Science · 2 years experience','مثال: مصر · بكالوريوس · علوم حاسب · خبرة سنتان')}</p></div><span className={'admin-status '+(sample?.status==='Eligible (structured criteria only)'?'success':sample?.status==='Ineligible'?'danger':'warning')}>{sample?.status||'—'}</span></div><button className="admin-button primary" disabled={busy} onClick={save}>{busy?t('Saving…','جارٍ الحفظ'):t('Save eligibility rules','حفظ قواعد الأهلية')}</button></>:<Notice kind="info">{t('No opportunities are available to configure yet.','لا توجد فرص متاحة لإعدادها حاليًا.')}</Notice>}
 </section></div>
}

export function AdminMatching({db,user,t,ar}){
 const [data,setData]=useState(null),[weights,setWeights]=useState(WEIGHTS),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function load(){setLoading(true);setError('');const r=await db.rpc('forsa_admin_get_matching_config');if(r.error)setError(errorText(r.error));else{setData(r.data);setWeights(r.data?.current?.weights||WEIGHTS)}setLoading(false)}
 useEffect(()=>{load()},[user?.id]);
 const total=Object.values(weights).reduce((s,v)=>s+(Number(v)||0),0);
 const preview=useMemo(()=>evaluateMatch({country:'Egypt',education_level:'Bachelor',major:'Computer Science',skills:'Python, SQL',languages:'English',experience_years:2,preferred_category:'scholarship'},{category:'scholarship',required_education:'Bachelor',required_skills:'Python, SQL',required_languages:'English',minimum_experience_years:1},weights),[weights]);
 async function save(){if(total!==100){setError(t('The six weights must total exactly 100.','يجب أن يكون مجموع الأوزان الستة 100 بالضبط.'));return}setBusy(true);setError('');setNotice('');const r=await db.rpc('forsa_admin_update_matching_config',{p_weights:weights,p_rules:[]});if(r.error)setError(errorText(r.error));else{setNotice(t('Matching configuration published as version ','تم نشر إعدادات المطابقة بالإصدار ')+r.data.version);await load()}setBusy(false)}
 async function restore(id){if(!window.confirm(t('Restore this version? A new version will be created.','استعادة هذا الإصدار؟ سيتم إنشاء إصدار جديد.')))return;setBusy(true);const r=await db.rpc('forsa_admin_restore_matching_config',{p_version_id:id});if(r.error)setError(errorText(r.error));else{setNotice(t('Previous configuration restored.','تمت استعادة الإعدادات السابقة.'));await load()}setBusy(false)}
 return <div className="admin-page"><PageHeading icon="brain" title={t('Matching engine','محرك المطابقة')} description={t('Tune the six weighted dimensions, preview the result and keep a version history. Eligibility remains separate from match score.','اضبط أوزان عناصر المطابقة الستة، وعاين النتيجة واحتفظ بسجل للإصدارات. تظل الأهلية منفصلة عن درجة التطابق.')}/>{error&&<Notice kind="danger">{error}</Notice>}{notice&&<Notice kind="success">{notice}</Notice>}
 <div className="admin-dashboard-grid two"><section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Score weights','أوزان التقييم')}</h2><p>{t('All values are percentages and must total 100%.','كل القيم نسب مئوية ويجب أن يكون مجموعها 100%.')}</p></div><span className={'admin-total '+(total===100?'valid':'invalid')}>{total}%</span></div>{loading?<div className="admin-skeleton"/>:Object.entries(weights).map(([key,value])=><div className="admin-weight-row" key={key}><div><strong>{t(...(WEIGHT_LABELS[key]||[key,key]))}</strong><b>{value}%</b></div><input type="range" min="0" max="100" step="1" value={value} onChange={e=>setWeights(v=>({...v,[key]:Number(e.target.value)}))}/></div>)}<button className="admin-button primary" disabled={busy||loading||total!==100} onClick={save}>{busy?t('Saving…','جارٍ الحفظ'):t('Publish new version','نشر إصدار جديد')}</button></section>
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Live score preview','معاينة درجة التطابق')}</h2><p>{t('Illustrative profile and opportunity; not a probability of acceptance.','ملف وفرصة توضيحيان؛ وليست نسبة احتمال للقبول.')}</p></div><AdminIcon name="spark"/></div><div className="admin-score-preview"><strong>{preview.score===null?'—':preview.score+'%'}</strong><span>{t('Match score','درجة التطابق')}</span><small>{preview.status} · {preview.scoreCoverage}% {t('weight coverage','تغطية الأوزان')}</small></div>{Object.entries(preview.breakdown).map(([key,value])=><div className="admin-preview-row" key={key}><span>{t(...(WEIGHT_LABELS[key]||[key,key]))}</span><b>{value===null?'—':Math.round(value)+'%'}</b></div>)}</section></div>
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Version history','سجل الإصدارات')}</h2><p>{t('Restore any previous version without deleting history.','استعد أي إصدار سابق دون حذف السجل.')}</p></div><span className="admin-count">{t('Current version','الإصدار الحالي')} {data?.current?.version||'—'}</span></div><div className="admin-version-list">{(data?.versions||[]).map(v=><article key={v.id}><div><strong>v{v.version}</strong><small>{dateText(v.created_at,ar)}</small></div><button className="admin-button secondary" disabled={busy||v.version===data?.current?.version} onClick={()=>restore(v.id)}>{t('Restore','استعادة')}</button></article>)}</div></section>
 </div>
}

export function AdminHomepageCMS({db,user,t,ar,onRefresh}){
 const keys=['hero_eyebrow','hero_title','hero_accent','hero_description','hero_search_placeholder','seo_title','seo_description'];
 const labels={hero_eyebrow:['Hero eyebrow','النص التمهيدي'],hero_title:['Hero title','العنوان الرئيسي'],hero_accent:['Hero accent','العبارة المميزة'],hero_description:['Hero description','وصف الرئيسية'],hero_search_placeholder:['Search placeholder','نص البحث'],seo_title:['SEO title','عنوان محركات البحث'],seo_description:['SEO description','وصف محركات البحث']};
 const defaults={hero_eyebrow:['DISCOVER. CONNECT. GROW.','اكتشف. تواصل. تطور.'],hero_title:['Discover the right opportunities for your','اكتشف أفضل الفرص التعليمية والمهنية'],hero_accent:['next chapter.','لمستقبلك.'],hero_description:['Explore verified scholarships, internships, jobs and learning opportunities from official sources — all in one place.','اكتشف المنح الدراسية والتدريبات والوظائف والفرص التعليمية الموثقة من مصادرها الرسمية، في مكان واحد.'],hero_search_placeholder:['Search scholarships, jobs, courses, organizations…','ابحث عن منح، وظائف، دورات، جهات…'],seo_title:['FORSA — Discover verified opportunities','فرصة — اكتشف الفرص الموثقة'],seo_description:['Explore verified scholarships, internships, jobs and learning opportunities from official sources.','اكتشف المنح والتدريبات والوظائف والفرص التعليمية من مصادرها الرسمية.']};
 const [values,setValues]=useState({}),[versions,setVersions]=useState([]),[previewDevice,setPreviewDevice]=useState('desktop'),[hasDraft,setHasDraft]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function load(){
  setLoading(true);setError('');
  const [c,d,v]=await Promise.all([db.from('homepage_content').select('*'),db.rpc('forsa_admin_get_homepage_draft'),db.rpc('forsa_admin_homepage_versions',{p_limit:30})]);
  if(c.error){setError(errorText(c.error));setLoading(false);return}
  if(d.error){setError(errorText(d.error));setLoading(false);return}
  if(v.error){setError(errorText(v.error));setLoading(false);return}
  const published={};for(const k of keys){const row=c.data?.find(x=>x.content_key===k);published[k]={en:row?.value_en??defaults[k][0],ar:row?.value_ar??defaults[k][1]}}
  const draft=d.data||{};const merged={...published};for(const k of keys)if(draft[k])merged[k]={en:draft[k].en??published[k].en,ar:draft[k].ar??published[k].ar};
  setValues(merged);setHasDraft(Object.keys(draft).length>0);setVersions(v.data||[]);setLoading(false);
 }
 useEffect(()=>{load()},[user?.id]);
 function patch(key,lang,value){setValues(v=>({...v,[key]:{...(v[key]||{}),[lang]:value}}))}
 async function saveDraft(){
  setBusy(true);setError('');setNotice('');
  const r=await db.rpc('forsa_admin_save_homepage_draft',{p_content:values});
  if(r.error)setError(errorText(r.error));else{setNotice(t('Draft saved. It is not public until you publish it.','تم حفظ المسودة. لن تظهر للعامة قبل النشر.'));await load()}
  setBusy(false);
 }
 async function publish(){
  if(!hasDraft)return;
  if(!window.confirm(t('Publish the current homepage draft?','هل تريد نشر مسودة الصفحة الرئيسية؟')))return;
  setBusy(true);setError('');setNotice('');
  const r=await db.rpc('forsa_admin_publish_homepage');
  if(r.error)setError(errorText(r.error));else{setNotice(t('Homepage content published.','تم نشر محتوى الصفحة الرئيسية.'));await onRefresh?.();await load()}
  setBusy(false);
 }
 async function discard(){
  if(!hasDraft||!window.confirm(t('Discard all unpublished homepage changes?','هل تريد حذف كل تغييرات الرئيسية غير المنشورة؟')))return;
  setBusy(true);setError('');setNotice('');
  const r=await db.rpc('forsa_admin_discard_homepage_drafts');
  if(r.error)setError(errorText(r.error));else{setNotice(t('Unpublished changes discarded.','تم تجاهل التغييرات غير المنشورة.'));await load()}
  setBusy(false);
 }
 async function restore(id){
  if(!window.confirm(t('Restore this field version as a draft?','استعادة إصدار هذا الحقل كمسودة؟')))return;
  setBusy(true);setError('');setNotice('');
  const r=await db.rpc('forsa_admin_restore_homepage_version',{p_version_id:id});
  if(r.error)setError(errorText(r.error));else{setNotice(t('Version restored to the draft workspace.','تمت استعادة الإصدار إلى مساحة المسودات.'));await load()}
  setBusy(false);
 }
 const previewTitle=values.hero_title?.[ar?'ar':'en']||'',previewAccent=values.hero_accent?.[ar?'ar':'en']||'',previewDescription=values.hero_description?.[ar?'ar':'en']||'';
 return <div className="admin-page"><PageHeading icon="panels" title={t('Homepage content studio','استوديو محتوى الرئيسية')} description={t('Edit bilingual hero copy and SEO metadata. Changes move through Draft → Publish and remain versioned.','عدّل نصوص الواجهة الرئيسية وبيانات SEO باللغتين. تمر التغييرات بمسار مسودة ثم نشر مع الاحتفاظ بالإصدارات.')} actions={<span className={'admin-status '+(hasDraft?'warning':'success')}>{hasDraft?t('Unpublished draft','مسودة غير منشورة'):t('Published content','المحتوى المنشور')}</span>}/>{error&&<Notice kind="danger">{error}</Notice>}{notice&&<Notice kind="success">{notice}</Notice>}
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Live preview','معاينة المحتوى')}</h2><p>{t('Preview uses the selected language and current draft values.','تعرض المعاينة اللغة المختارة وقيم المسودة الحالية.')}</p></div><div className="admin-heading-actions"><button className={'admin-button small '+(previewDevice==='desktop'?'primary':'secondary')} onClick={()=>setPreviewDevice('desktop')}>{t('Desktop','سطح المكتب')}</button><button className={'admin-button small '+(previewDevice==='mobile'?'primary':'secondary')} onClick={()=>setPreviewDevice('mobile')}>{t('Mobile','موبايل')}</button><span className="admin-count">{ar?'AR':'EN'}</span></div></div><div className={'admin-cms-preview '+(previewDevice==='mobile'?'mobile':'')} dir={ar?'rtl':'ltr'}><small>{values.hero_eyebrow?.[ar?'ar':'en']||'FORSA'}</small><h2>{previewTitle} <em>{previewAccent}</em></h2><p>{previewDescription}</p><span>{values.hero_search_placeholder?.[ar?'ar':'en']||''}</span></div></section>
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Bilingual content','المحتوى باللغتين')}</h2><p>{t('Saving stores a draft only. Publishing is a separate explicit action.','الحفظ ينشئ مسودة فقط. النشر إجراء منفصل وصريح.')}</p></div><span className="admin-count">{keys.length} {t('fields','حقول')}</span></div>{loading?<div className="admin-skeleton"/>:<div className="admin-cms-grid">{keys.map(k=><div className="admin-cms-field" key={k}><strong>{t(...labels[k])}</strong><label>English{k.includes('description')?<textarea rows={3} maxLength={2000} value={values[k]?.en||''} onChange={e=>patch(k,'en',e.target.value)}/>:<input maxLength={2000} value={values[k]?.en||''} onChange={e=>patch(k,'en',e.target.value)}/>}</label><label dir="rtl">العربية{k.includes('description')?<textarea rows={3} maxLength={2000} value={values[k]?.ar||''} onChange={e=>patch(k,'ar',e.target.value)}/>:<input maxLength={2000} value={values[k]?.ar||''} onChange={e=>patch(k,'ar',e.target.value)}/>}</label></div>)}</div>}<div className="admin-heading-actions"><button className="admin-button secondary" disabled={busy||loading} onClick={saveDraft}>{busy?t('Saving…','جارٍ الحفظ'):t('Save draft','حفظ المسودة')}</button><button className="admin-button primary" disabled={busy||loading||!hasDraft} onClick={publish}>{t('Publish homepage','نشر الرئيسية')}</button><button className="admin-button danger" disabled={busy||loading||!hasDraft} onClick={discard}>{t('Discard draft','تجاهل المسودة')}</button></div></section>
 <section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Content version history','سجل إصدارات المحتوى')}</h2><p>{t('Restore any previous field version into the draft workspace.','استعد أي إصدار سابق إلى مساحة المسودات.')}</p></div></div>{versions.length?<div className="admin-version-list">{versions.map(v=><article key={v.id}><div><strong>{v.content_key} · v{v.version}</strong><small>{dateText(v.created_at,ar)}</small><p>{v.value_en}</p><p dir="rtl">{v.value_ar}</p></div><button className="admin-button secondary" disabled={busy} onClick={()=>restore(v.id)}>{t('Restore as draft','استعادة كمسودة')}</button></article>)}</div>:<EmptyState icon="history" title={t('No content changes recorded yet','لا توجد تغييرات مسجلة بعد')}/>}</section>
 </div>
}
export function AdminAudit({db,user,t,ar}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[query,setQuery]=useState(''),[kind,setKind]=useState('all');
 async function load(){setLoading(true);setError('');const r=await db.rpc('forsa_admin_activity',{p_limit:100});if(r.error)setError(errorText(r.error));else setRows(r.data||[]);setLoading(false)}
 useEffect(()=>{load()},[user?.id]);
 const kinds=[...new Set(rows.map(x=>x.entity_type).filter(Boolean))];
 const visible=rows.filter(x=>(kind==='all'||x.entity_type===kind)&&(!query||[x.actor_email,x.action,x.entity_type,x.entity_id].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase()))));
 return <div className="admin-page"><PageHeading icon="history" title={t('Audit trail','سجل التدقيق')} description={t('Unified history of opportunity, catalog, homepage, report, permission and notification campaign actions.','سجل موحد لتغييرات الفرص والبيانات الأساسية والرئيسية والبلاغات والصلاحيات وحملات الإشعارات.')} actions={<button className="admin-button secondary" onClick={load} disabled={loading}><AdminIcon name="refresh"/> {t('Refresh','تحديث')}</button>}/>{error&&<Notice kind="danger">{error}</Notice>}<div className="admin-table-toolbar"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Search actor, action or record ID…','ابحث عن المسؤول أو الإجراء أو رقم السجل…')}/><select value={kind} onChange={e=>setKind(e.target.value)}><option value="all">{t('All activity','كل العمليات')}</option>{kinds.map(x=><option key={x} value={x}>{x.replaceAll('_',' ')}</option>)}</select><span className="admin-count">{fmt(visible.length,ar)} / {fmt(rows.length,ar)}</span></div>{loading?<div className="admin-skeleton"/>:<section className="admin-card"><ActivityFeed items={visible} ar={ar}/>{!visible.length&&<EmptyState icon="history" title={t('No matching activity','لا توجد عمليات مطابقة')}/>}</section>}<p className="muted">{t('The audit feed shows the latest 100 records. Sensitive authentication and personal data are not exposed here.','يعرض سجل التدقيق أحدث 100 عملية فقط، ولا يكشف بيانات المصادقة أو المعلومات الشخصية الحساسة.')}</p></div>
}
export function AdminQuality({db,user,t,ar,go}){
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 async function load(){setLoading(true);const r=await db.rpc('forsa_admin_quality_report');if(r.error)setError(errorText(r.error));else setData(r.data);setLoading(false)}
 useEffect(()=>{load()},[user?.id]);
 const metrics=[['missing_official_url','Missing official URLs','روابط رسمية مفقودة','alert'],['missing_source','Missing source references','مصادر غير مرتبطة','database'],['missing_deadline','Missing deadlines','مواعيد نهائية مفقودة','history'],['missing_organization','Missing organization links','جهات غير مرتبطة','building'],['unverified_active','Unverified active opportunities','فرص نشطة غير موثقة','shield'],['possible_duplicates','Possible duplicate groups','مجموعات مكررة محتملة','copy']];
 return <div className="admin-page"><PageHeading icon="alert" title={t('Data quality center','مركز جودة البيانات')} description={t('Identify incomplete opportunity records before they affect discovery and matching.','اكتشف سجلات الفرص غير المكتملة قبل أن تؤثر على الاستكشاف والمطابقة.')} actions={<button className="admin-button secondary" onClick={load} disabled={loading}><AdminIcon name="refresh"/> {t('Refresh','تحديث')}</button>}/>{error&&<Notice kind="danger">{error}</Notice>}<div className="admin-stats-grid">{metrics.map(([key,en,arLabel,icon])=><StatCard key={key} icon={icon} label={t(en,arLabel)} value={loading?'…':fmt(data?.[key],ar)} tone={data?.[key]>0?'amber':'green'}/>)}</div><section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Records requiring attention','سجلات تحتاج إلى مراجعة')}</h2><p>{t('Up to 50 recent records with one or more missing fields.','حتى 50 سجلًا حديثًا به حقل واحد أو أكثر ناقص.')}</p></div></div>{data?.items?.length?<div className="admin-quality-list">{data.items.map(x=><article key={x.id}><div><strong>{x.title}</strong><small>{x.status}</small></div><div className="admin-quality-tags">{x.issues.map(k=><span key={k}>{k.replaceAll('_',' ')}</span>)}</div><button className="admin-button secondary" onClick={()=>go('admin-opportunities')}>{t('Open opportunities','فتح إدارة الفرص')}</button></article>)}</div>:<EmptyState icon="check" title={t('No incomplete records found','لم يتم العثور على سجلات ناقصة')}/>}</section></div>
}

export function AdminPermissions({db,user,t,ar}){
 const [rows,setRows]=useState([]),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function load(){const r=await db.rpc('forsa_admin_role_permissions');if(r.error)setError(errorText(r.error));else setRows(r.data||[])}
 useEffect(()=>{load()},[user?.id]);
 async function toggle(role,permission,enabled){setBusy(role+permission);setError('');const r=await db.rpc('forsa_admin_set_role_permission',{p_role:role,p_permission:permission,p_enabled:enabled});if(r.error)setError(errorText(r.error));else{setRows(v=>v.map(x=>x.role===role&&x.permission===permission?{...x,enabled}:x));setNotice(t('Permission updated.','تم تحديث الصلاحية.'))}setBusy('')}
 const get=(role,permission)=>rows.find(x=>x.role===role&&x.permission===permission)?.enabled??false;
 return <div className="admin-page"><PageHeading icon="key" title={t('Role permission matrix','مصفوفة صلاحيات الأدوار')} description={t('Control which admin workspace modules the Admin and Editor roles can access. Super Admin privileges are immutable.','تحكم في الأقسام التي يمكن للمدير والمحرر الوصول إليها. صلاحيات المدير الأعلى ثابتة ولا يمكن تعديلها.')}/>{error&&<Notice kind="danger">{error}</Notice>}{notice&&<Notice kind="success">{notice}</Notice>}<section className="admin-card"><div className="admin-permission-table-wrap"><table className="admin-permission-table"><thead><tr><th>{t('Permission','الصلاحية')}</th><th>Admin</th><th>Editor</th></tr></thead><tbody>{PERMISSIONS.filter(([p])=>p!=='roles.manage').map(([permission,en,arLabel])=><tr key={permission}><th><strong>{t(en,arLabel)}</strong><small>{permission}</small></th>{['admin','editor'].map(role=><td key={role}><label className="admin-switch"><input type="checkbox" checked={get(role,permission)} disabled={busy===role+permission} onChange={e=>toggle(role,permission,e.target.checked)}/><span/></label></td>)}</tr>)}</tbody></table></div><Notice kind="info">{t('Role changes and permission updates are enforced by database policies and protected RPC functions. The Super Admin can always manage roles and permissions.','تغييرات الأدوار والصلاحيات تُفرض من خلال سياسات قاعدة البيانات والدوال المحمية. المدير الأعلى يحتفظ دائمًا بصلاحية إدارة الأدوار والصلاحيات.')}</Notice></section></div>
}

export function AdminSystemHealth({db,user,t,ar}){
 const [checks,setChecks]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
 async function run(){setLoading(true);setError('');const next=[];try{const r=await db.from('homepage_sections').select('section_key').limit(1);next.push({name:t('Supabase database','قاعدة بيانات Supabase'),ok:!r.error,detail:r.error?.message||t('Authenticated read succeeded','نجحت القراءة بحساب الإدارة')});const d=await db.rpc('forsa_admin_dashboard',{p_days:7});next.push({name:t('Admin analytics RPC','دالة تحليلات الإدارة'),ok:!d.error,detail:d.error?.message||t('Dashboard aggregation is available','تجميع مؤشرات لوحة الإدارة متاح')});const n=await db.functions.invoke('forsa-notifications',{body:{action:'admin-summary'}});next.push({name:t('Notification service','خدمة الإشعارات'),ok:!n.error&&!!n.data?.configured&&!!n.data?.workerSecretConfigured,detail:n.error?.message||((n.data?.configured?t('Push credentials configured','مفاتيح Push مهيأة'):t('Push credentials missing','مفاتيح Push غير مهيأة'))+' · '+(n.data?.workerSecretConfigured?t('Worker secret configured','مفتاح العامل مهيأ'):t('Worker secret missing','مفتاح العامل غير مهيأ')))});next.push({name:t('Service worker support','دعم Service Worker'),ok:typeof navigator!=='undefined'&&'serviceWorker' in navigator,detail:typeof navigator!=='undefined'&&'serviceWorker' in navigator?t('Browser supports service workers','المتصفح يدعم Service Worker'):t('Not supported in this browser','غير مدعوم في هذا المتصفح')});}catch(e){setError(errorText(e))}setChecks(next);setLoading(false)}
 useEffect(()=>{run()},[user?.id]);
 return <div className="admin-page"><PageHeading icon="activity" title={t('System health','حالة النظام')} description={t('Run live checks against the database, admin analytics, notification service and browser capabilities.','نفّذ اختبارات مباشرة لقاعدة البيانات وتحليلات الإدارة وخدمة الإشعارات وإمكانات المتصفح.')} actions={<button className="admin-button secondary" onClick={run} disabled={loading}><AdminIcon name="refresh"/> {t('Run checks','تشغيل الاختبارات')}</button>}/>{error&&<Notice kind="danger">{error}</Notice>}<section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Service checks','فحوصات الخدمات')}</h2><p>{t('Checks run when this page opens and can be repeated manually.','تعمل الفحوصات عند فتح الصفحة ويمكن تكرارها يدويًا.')}</p></div><span className={'admin-live '+(loading?'checking':'')}><i/> {loading?t('Checking','جارٍ الفحص'):t('Completed','اكتمل الفحص')}</span></div>{loading&&!checks.length?<div className="admin-skeleton"/>:<div className="admin-health-list">{checks.map(x=><article key={x.name}><span className={'admin-health-state '+(x.ok?'ok':'bad')}><AdminIcon name={x.ok?'check':'close'}/></span><div><strong>{x.name}</strong><small>{x.detail}</small></div><span className={'admin-status '+(x.ok?'success':'danger')}>{x.ok?t('Healthy','سليم'):t('Needs attention','يحتاج متابعة')}</span></article>)}</div>}</section></div>
}


export function AdminOpportunityTable({db,user,t,ar,reviewOnly=false,categoryOnly='',canManage=false,onEdit,onRefresh,categories=null}){
 const pageSize=25;
 const [rows,setRows]=useState([]),[total,setTotal]=useState(0),[offset,setOffset]=useState(0),[reloadKey,setReloadKey]=useState(0),[status,setStatus]=useState(''),[category,setCategory]=useState(categoryOnly||''),[searchInput,setSearchInput]=useState(''),[search,setSearch]=useState(''),[selected,setSelected]=useState([]),[expanded,setExpanded]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[review,setReview]=useState(null),[reviewNote,setReviewNote]=useState('');
 useEffect(()=>{const timer=window.setTimeout(()=>{setSearch(searchInput.trim());setOffset(0)},250);return()=>window.clearTimeout(timer)},[searchInput]);
 useEffect(()=>{setOffset(0);setCategory(categoryOnly||'');setSelected([])},[categoryOnly,reviewOnly]);
 useEffect(()=>{setSelected([])},[status,category,search,offset]);
 async function load(){
  setLoading(true);setError('');
  const r=await db.rpc('forsa_admin_opportunities',{p_limit:pageSize,p_offset:offset,p_status:reviewOnly?null:(status||null),p_category:categoryOnly||category||null,p_query:search,p_review_only:reviewOnly});
  if(r.error){setError(errorText(r.error));setRows([]);setTotal(0)}else{const result=r.data||{};setRows(Array.isArray(result.items)?result.items:[]);setTotal(Number(result.total)||0)}
  setSelected([]);setLoading(false);
 }
 useEffect(()=>{let live=true;async function run(){setLoading(true);setError('');const r=await db.rpc('forsa_admin_opportunities',{p_limit:pageSize,p_offset:offset,p_status:reviewOnly?null:(status||null),p_category:categoryOnly||category||null,p_query:search,p_review_only:reviewOnly});if(!live)return;if(r.error){setError(errorText(r.error));setRows([]);setTotal(0)}else{const result=r.data||{};setRows(Array.isArray(result.items)?result.items:[]);setTotal(Number(result.total)||0)}setSelected([]);setLoading(false)}run();return()=>{live=false}},[db,user?.id,offset,status,category,search,reviewOnly,categoryOnly,reloadKey]);
 async function bulk(action){
  if(!selected.length||!window.confirm(t('Apply this action to the selected opportunities?','تأكيد تنفيذ الإجراء على الفرص المحددة؟')))return;
  setBusy('bulk');setError('');setNotice('');
  const r=await db.rpc('forsa_admin_bulk_opportunities',{p_ids:selected,p_action:action});
  if(r.error)setError(errorText(r.error));else{setSelected([]);setNotice(t('Updated records: ','السجلات التي تم تحديثها: ')+fmt(r.data,ar));await load();await onRefresh?.()}
  setBusy(''); 
 }
 async function submitReview(){
  if(!review)return;
  if(review.decision!=='approve'&&!reviewNote.trim()){setError(t('Add a review note before rejecting or requesting changes.','أضف ملاحظة قبل الرفض أو طلب التعديلات.'));return}
  setBusy(review.row.id);setError('');
  const r=await db.rpc('forsa_admin_review_opportunity',{p_id:review.row.id,p_decision:review.decision,p_note:reviewNote.trim()});
  if(r.error)setError(errorText(r.error));else{setReview(null);setReviewNote('');setNotice(t('Review decision saved.','تم حفظ قرار المراجعة.'));await onRefresh?.();setReloadKey(v=>v+1)}
  setBusy('');
 }
 const allSelected=rows.length>0&&rows.every(x=>selected.includes(x.id));
 const toggleAll=checked=>setSelected(checked?rows.map(x=>x.id):[]);
 const statusTone=s=>s==='active'?'success':s==='pending_review'||s==='changes_requested'?'warning':s==='rejected'||s==='suspended'?'danger':'';const statusLabel=s=>({draft:t('Draft','مسودة'),pending_review:t('Pending review','قيد المراجعة'),active:t('Active','نشطة'),rejected:t('Rejected','مرفوضة'),suspended:t('Suspended','موقوفة'),expired:t('Expired','منتهية'),changes_requested:t('Changes requested','مطلوب تعديل'),archived:t('Archived','مؤرشفة')})[s]||s||'—';
 const categoryName=c=>({scholarship:t('Scholarship','منحة'),internship:t('Internship','تدريب'),job:t('Job','وظيفة'),course:t('Course','دورة'),program:t('Program','برنامج'),competition:t('Competition','مسابقة')})[c]||c;
 return <section className="admin-card admin-opportunity-table"><div className="admin-table-toolbar"><form onSubmit={e=>{e.preventDefault();setSearch(searchInput.trim());setOffset(0)}}><input value={searchInput} onChange={e=>setSearchInput(e.target.value)} placeholder={t('Search title, organization or country…','ابحث بالعنوان أو الجهة أو الدولة…')} aria-label={t('Search opportunities','ابحث عن الفرص')}/><button className="admin-button secondary" disabled={loading}>{t('Search','بحث')}</button></form><div>{!reviewOnly&&<><select value={status} onChange={e=>{setStatus(e.target.value);setOffset(0)}}><option value="">{t('All statuses','كل الحالات')}</option>{['draft','pending_review','active','changes_requested','rejected','suspended','expired','archived'].map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select>{!categoryOnly&&<select value={category} onChange={e=>{setCategory(e.target.value);setOffset(0)}}><option value="">{t('All categories','كل التصنيفات')}</option>{(categories||['scholarship','internship','job','course','program','competition']).map(x=><option key={x} value={x}>{categoryName(x)}</option>)}</select>}</>}</div></div>
 {error&&<Notice kind="danger">{error}</Notice>}{notice&&<Notice kind="success">{notice}</Notice>}
 {!reviewOnly&&canManage&&selected.length>0&&<div className="admin-bulk-toolbar"><strong>{fmt(selected.length,ar)} {t('selected','محدد')}</strong><div><button className="admin-button secondary" disabled={busy==='bulk'} onClick={()=>bulk('request_review')}>{t('Send to review','إرسال للمراجعة')}</button><button className="admin-button secondary" disabled={busy==='bulk'} onClick={()=>bulk('suspend')}>{t('Suspend','إيقاف')}</button><button className="admin-button danger" disabled={busy==='bulk'} onClick={()=>bulk('expire')}>{t('Expire','إنهاء')}</button><button className="admin-button secondary" disabled={busy==='bulk'} onClick={()=>bulk('archive')}>{t('Archive','أرشفة')}</button><button className="admin-button secondary" disabled={busy==='bulk'} onClick={()=>bulk('restore')}>{t('Restore to draft','استعادة كمسودة')}</button></div></div>}
 <div className="admin-card-heading"><div><h2>{reviewOnly?t('Review queue','قائمة المراجعة'):t('Opportunity records','سجلات الفرص')}</h2><p>{reviewOnly?t('Verify the official source and record a decision for each submitted opportunity.','تحقق من المصدر الرسمي وسجّل قرار المراجعة لكل فرصة مرسلة.'):t('Search, filter, inspect and manage records using server-side pagination.','ابحث وصفّ وراجع وأدر السجلات باستخدام تقسيم صفحات من قاعدة البيانات.')}</p></div><span className="admin-count">{fmt(total,ar)} {t('records','سجل')}</span></div>
 {loading?<div className="admin-skeleton"/>:rows.length?<div className="admin-table-scroll"><table className="admin-data-table"><thead><tr>{!reviewOnly&&canManage&&<th><input type="checkbox" aria-label={t('Select current page','تحديد الصفحة الحالية')} checked={allSelected} onChange={e=>toggleAll(e.target.checked)}/></th>}<th>{t('Opportunity','الفرصة')}</th><th>{t('Category','التصنيف')}</th><th>{t('Status','الحالة')}</th><th>{t('Deadline','الموعد النهائي')}</th><th>{t('Last verified','آخر تحقق')}</th><th>{t('Actions','الإجراءات')}</th></tr></thead><tbody>{rows.map(row=><React.Fragment key={row.id}><tr>{!reviewOnly&&canManage&&<td><input type="checkbox" checked={selected.includes(row.id)} aria-label={t('Select opportunity','تحديد الفرصة')} onChange={e=>setSelected(v=>e.target.checked?[...v,row.id]:v.filter(id=>id!==row.id))}/></td>}<td><div className="admin-opportunity-cell"><strong>{row.title}</strong><small>{row.organization} · {row.country||'—'}</small></div></td><td>{categoryName(row.category)}</td><td><span className={'admin-status '+statusTone(row.status)}>{statusLabel(row.status)}</span></td><td>{dateText(row.deadline_at,ar)||'—'}</td><td>{dateText(row.last_verified_at,ar)||'—'}</td><td><div className="admin-row-actions"><button className="admin-button secondary small" onClick={()=>setExpanded(v=>v===row.id?'':row.id)}>{expanded===row.id?t('Hide details','إخفاء التفاصيل'):t('Details','التفاصيل')}</button>{reviewOnly?<><button className="admin-button primary small" disabled={busy===row.id} onClick={()=>{setReview({row,decision:'approve'});setReviewNote('')}}>{t('Approve','موافقة')}</button><button className="admin-button secondary small" disabled={busy===row.id} onClick={()=>{setReview({row,decision:'request_changes'});setReviewNote('')}}>{t('Request changes','طلب تعديلات')}</button><button className="admin-button danger small" disabled={busy===row.id} onClick={()=>{setReview({row,decision:'reject'});setReviewNote('')}}>{t('Reject','رفض')}</button></>:onEdit?<button className="admin-button secondary small" onClick={()=>onEdit(row)}>{t('Edit','تعديل')}</button>:null}</div></td></tr>{expanded===row.id&&<tr className="admin-expanded-row"><td colSpan={reviewOnly||!canManage?6:7}><div className="admin-opportunity-details"><p>{row.summary||t('No summary provided.','لا يوجد ملخص.')}</p><div><span>{t('Official source','المصدر الرسمي')}: {row.official_url?<a href={row.official_url} target="_blank" rel="noopener noreferrer">{row.official_url}</a>:'—'}</span><span>{t('Review note','ملاحظة المراجعة')}: {row.review_note||'—'}</span><span>{t('Created','تاريخ الإضافة')}: {dateText(row.created_at,ar)||'—'}</span></div></div></td></tr>}</React.Fragment>)}</tbody></table></div>:<EmptyState icon={reviewOnly?'review':'briefcase'} title={reviewOnly?t('No opportunities awaiting review','لا توجد فرص تنتظر المراجعة'):t('No opportunities match these filters','لا توجد فرص مطابقة للفلاتر')}/>}
 <div className="admin-pagination"><span>{t('Page','صفحة')} {Math.floor(offset/pageSize)+1} · {fmt(total,ar)} {t('total','إجمالي')}</span><div><button className="admin-button secondary small" disabled={offset===0||loading} onClick={()=>setOffset(v=>Math.max(0,v-pageSize))}>{t('Previous','السابق')}</button><button className="admin-button secondary small" disabled={offset+pageSize>=total||loading} onClick={()=>setOffset(v=>v+pageSize)}>{t('Next','التالي')}</button></div></div>
 {review&&<div className="overlay" onClick={()=>setReview(null)}><article className="dialog panel" role="dialog" aria-modal="true" aria-label={t('Review opportunity','مراجعة الفرصة')} onClick={e=>e.stopPropagation()}><div className="spread"><h2>{t('Confirm review decision','تأكيد قرار المراجعة')}</h2><button className="ghost" onClick={()=>setReview(null)} aria-label={t('Close','إغلاق')}>✕</button></div><strong>{review.row.title}</strong><p className="muted">{review.row.organization} · {review.row.country}</p><label>{t('Review note','ملاحظة المراجعة')}<textarea rows={4} maxLength={4000} value={reviewNote} onChange={e=>setReviewNote(e.target.value)} placeholder={t('Explain the decision. Required for rejection or requested changes.','اشرح القرار. الملاحظة مطلوبة عند الرفض أو طلب التعديلات.')}/></label><div className="actions"><button className="admin-button secondary" onClick={()=>setReview(null)}>{t('Cancel','إلغاء')}</button><button className="admin-button primary" disabled={!!busy} onClick={submitReview}>{busy?t('Saving…','جارٍ الحفظ'):t('Confirm decision','تأكيد القرار')}</button></div></article></div>}
 </section>
}

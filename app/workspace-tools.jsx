'use client';
import {useEffect,useState} from 'react';
export const sectionKeys=['intro','latest','steps','career','categories','countries','destinations','matching','learn','courses','category_rows','numbers','community','faq','cta'];
export const sectionLabels={intro:'Hero & organizations',latest:'Latest opportunities',steps:'How it works',career:'Career profile',categories:'Categories',countries:'Countries',destinations:'Destinations',matching:'Personalized matching',learn:'Learn',courses:'Courses',category_rows:'Category rows',numbers:'Statistics',community:'Community',faq:'FAQ',cta:'Call to action'};
export function HomeOrder({children,config}){const rows=Array.isArray(config)?config:[];const items=(Array.isArray(children)?children:[children]).flat().filter(Boolean);const lookup=new Map(rows.map(r=>[r.section_key,r]));return <div className="home-content">{items.map((child,i)=>({child,i,key:child.props?.['data-section']||'category_rows'})).filter(x=>lookup.get(x.key)?.visible!==false).sort((a,b)=>(lookup.get(a.key)?.position??sectionKeys.indexOf(a.key))-(lookup.get(b.key)?.position??sectionKeys.indexOf(b.key))||a.i-b.i).map(x=><div key={x.key+'-'+x.i} className="home-ordered">{x.child}</div>)}</div>}
export function CatalogEditor({db,kind,t,entries,onRefresh}){
 const blank={name:'',description:'',url:'',enabled:true,source_type:'manual',source_owner:''};
 const [draft,D]=useState(blank),[id,I]=useState(null),[msg,M]=useState(''),[busy,B]=useState(false);
 useEffect(()=>{D(blank);I(null);M('')},[kind]);
 async function save(e){e.preventDefault();B(true);M('');try{
  const data={kind,name:draft.name.trim(),description:draft.description,url:draft.url.trim()||null,enabled:draft.enabled};
  if(kind==='source'){data.source_type=draft.source_type||'manual';data.source_owner=draft.source_owner.trim()||null}
  const r=id?await db.from('catalog_entries').update(data).eq('id',id).select('id').single():await db.from('catalog_entries').insert(data).select('id').single();
  if(r.error)throw r.error;D(blank);I(null);await onRefresh();M(t('Saved','تم الحفظ'))
 }catch(e){M(e.message)}finally{B(false)}}
 return <><form className="panel formgrid" onSubmit={save}>
  <label>{t('Name','الاسم')}<input required maxLength={200} value={draft.name} disabled={kind==='category'&&!!id} onChange={e=>D({...draft,name:e.target.value})}/></label>
  {kind==='source'&&<><label>{t('Source type','نوع المصدر')}<select value={draft.source_type||'manual'} onChange={e=>D({...draft,source_type:e.target.value})}>{[['manual','Manual'],['api','API'],['rss','RSS'],['partner','Partner']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>{t('Source owner / team','المسؤول عن المصدر')}<input maxLength={160} value={draft.source_owner||''} onChange={e=>D({...draft,source_owner:e.target.value})} placeholder={t('Team or contact','الفريق أو جهة التواصل')}/></label></>}
  <label>{t('Official URL (optional)','الرابط الرسمي (اختياري)')}<input type="url" value={draft.url} onChange={e=>D({...draft,url:e.target.value})}/></label>
  <label className="wide">{t('Description','الوصف')}<textarea maxLength={4000} value={draft.description} onChange={e=>D({...draft,description:e.target.value})}/></label>
  <label className="check"><input type="checkbox" checked={draft.enabled} onChange={e=>D({...draft,enabled:e.target.checked})}/>{t('Enabled','مفعّل')}</label>
  <button disabled={busy}>{t('Save','حفظ')}</button>{id&&<button type="button" className="secondary" onClick={()=>{D(blank);I(null)}}>{t('Cancel','إلغاء')}</button>}
 </form>{msg&&<p role="status">{msg}</p>}<div className="management-list">{entries.filter(x=>x.kind===kind).map(x=><div className="panel spread" key={x.id}><div><b>{x.name}</b><p className="muted">{x.enabled?t('Enabled','مفعّل'):t('Disabled','موقوف')} · {x.description}</p>{kind==='source'&&<small className="muted">{(x.source_type||'manual').toUpperCase()} · {x.source_owner||t('No owner assigned','لم يتم تحديد مسؤول')} · {t('Last manual review: ','آخر مراجعة يدوية: ')}{x.last_reviewed_at?new Date(x.last_reviewed_at).toLocaleDateString():t('Not reviewed','لم تتم المراجعة')}</small>}</div><button className="secondary" onClick={()=>{I(x.id);D({...x,url:x.url||'',source_type:x.source_type||'manual',source_owner:x.source_owner||''})}}>{t('Edit','تعديل')}</button></div>)}</div></>
}
export function HomepageEditor({db,config,t,onRefresh}){const [rows,R]=useState([]),[msg,M]=useState(''),[busy,B]=useState(false);useEffect(()=>R(sectionKeys.map((k,i)=>config.find(x=>x.section_key===k)||{section_key:k,position:i,visible:true}).sort((a,b)=>a.position-b.position)),[config]);function move(i,delta){R(old=>{const a=[...old];[a[i],a[i+delta]]=[a[i+delta],a[i]];return a})}async function save(){B(true);M('');try{const r=await db.from('homepage_sections').upsert(rows.map((x,i)=>({section_key:x.section_key,position:i,visible:x.visible})));if(r.error)throw r.error;await onRefresh();M(t('Homepage updated','تم تحديث الرئيسية'))}catch(e){M(e.message)}finally{B(false)}}return <div className="panel"><p className="muted">{t('Reorder sections and control their visibility.','رتّب الأقسام وتحكّم في ظهورها.')}</p>{rows.map((x,i)=><div className="setting-row" key={x.section_key}><span>{i+1}. {sectionLabels[x.section_key]}</span><div className="actions"><button className="secondary" disabled={i===0} onClick={()=>move(i,-1)} aria-label="Move up">↑</button><button className="secondary" disabled={i===rows.length-1} onClick={()=>move(i,1)} aria-label="Move down">↓</button><label className="check"><input type="checkbox" checked={x.visible} onChange={e=>R(v=>v.map(y=>y.section_key===x.section_key?{...y,visible:e.target.checked}:y))}/>{t('Visible','ظاهر')}</label></div></div>)}<button disabled={busy} onClick={save}>{t('Save homepage','حفظ الرئيسية')}</button>{msg&&<p role="status">{msg}</p>}</div>}
export function UserDirectory({db,role,user,t,rolesOnly}){
 const [rows,R]=useState([]),[msg,M]=useState(''),[q,Q]=useState(''),[search,S]=useState(''),[page,P]=useState(0),[busy,B]=useState(false),[hasMore,H]=useState(false),[selected,Select]=useState(null);
 const pageSize=25;
 async function load(preserveMessage=false){
  B(true);if(!preserveMessage)M('');
  try{
   const r=await db.rpc('forsa_admin_user_directory',{p_limit:pageSize+1,p_offset:page*pageSize,p_query:search,p_role:rolesOnly?'staff':''});
   if(r.error)M(r.error.message);
   else{const all=r.data||[];H(all.length>pageSize);R(all.slice(0,pageSize))}
  }catch(e){M(e.message||t('Unable to load accounts','تعذر تحميل الحسابات'))}
  finally{B(false)}
 }
 useEffect(()=>{load()},[page,search,rolesOnly]);
 async function change(x,value){
  if(!window.confirm(t('Change this account role?','تأكيد تغيير صلاحية الحساب؟')))return;
  B(true);M('');
  try{
   const r=await db.rpc('forsa_set_role',{target_id:x.user_id,new_role:value});
   if(r.error){M(r.error.message);return}
   M(t('Role updated successfully','تم تحديث الصلاحية بنجاح'));
   Select(v=>v?.user_id===x.user_id?{...v,role:value}:v);
   await load(true);
  }catch(e){M(e.message||t('Unable to update role','تعذر تحديث الصلاحية'))}
  finally{B(false)}
 }
 const visible=rows;
 return <div className="admin-page">
  <div className="admin-table-toolbar"><form onSubmit={e=>{e.preventDefault();P(0);S(q.trim())}}><input placeholder={t('Search name or email','ابحث بالاسم أو البريد')} value={q} onChange={e=>Q(e.target.value)}/><button className="admin-button secondary" disabled={busy}><span>⌕</span>{t('Search','بحث')}</button>{search&&<button type="button" className="admin-button secondary" onClick={()=>{Q('');S('');P(0)}}>{t('Clear','مسح')}</button>}</form><span className="admin-count">{t('Page','صفحة')} {page+1} · {t('25 accounts per page','25 حسابًا في الصفحة')}</span></div>
  {msg&&<div className="admin-notice" role="status">{msg}</div>}
  <p className="muted">{t('Search and review account profiles, registration, last sign-in and engagement. Only a Super Admin can change roles.','ابحث وراجع ملفات الحسابات وتاريخ التسجيل وآخر دخول ومستوى النشاط. المدير الأعلى وحده يستطيع تغيير الأدوار.')}</p>
  {visible.length?<div className="admin-table-scroll"><table className="admin-data-table"><thead><tr><th>{t('Account','الحساب')}</th><th>{t('Profile','الملف')}</th><th>{t('Joined','تاريخ التسجيل')}</th><th>{t('Activity','النشاط')}</th><th>{t('Role','الدور')}</th><th>{t('Verification','التحقق')}</th><th>{t('Details','التفاصيل')}</th></tr></thead><tbody>{visible.map(x=><tr key={x.user_id}>
   <td><div className="admin-opportunity-cell"><strong>{x.full_name||x.email||x.user_id}</strong><small>{x.email||x.user_id}</small></div></td>
   <td>{[x.country,x.education_level,x.major].filter(Boolean).join(' · ')||'—'}</td>
   <td>{x.created_at?new Date(x.created_at).toLocaleDateString(): '—'}</td>
   <td>{t('Applications: ','التقديمات: ')}{x.applications_count||0} · {t('Saved: ','المحفوظة: ')}{x.saved_count||0}</td>
   <td>{role==='super_admin'&&x.user_id!==user.id&&x.confirmed?<select aria-label={t('Change account role','تغيير صلاحية الحساب')} disabled={busy} value={x.role} onChange={e=>change(x,e.target.value)}><option value="user">User</option><option value="editor">Editor</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option></select>:<span className="admin-status">{x.role}</span>}</td>
   <td><span className={'admin-status '+(x.confirmed?'success':'warning')}>{x.confirmed?t('Verified','مؤكد'):t('Unverified','غير مؤكد')}</span></td>
   <td><button className="admin-button secondary small" onClick={()=>Select(x)}>{t('View','عرض')}</button></td>
  </tr>)}</tbody></table></div>:<div className="admin-empty"><strong>{t('No accounts found','لم يتم العثور على حسابات')}</strong><p>{t('Try another search or clear the current filter.','جرّب بحثًا آخر أو امسح عامل التصفية الحالي.')}</p></div>}
  <div className="admin-pagination"><span>{t('Page','صفحة')} {page+1}</span><div><button className="admin-button secondary small" disabled={page===0||busy} onClick={()=>P(v=>v-1)}>{t('Previous','السابق')}</button><button className="admin-button secondary small" disabled={!hasMore||busy} onClick={()=>P(v=>v+1)}>{t('Next','التالي')}</button></div></div>
  {selected&&<div className="overlay" onClick={()=>Select(null)}><article className="dialog panel admin-user-dialog" role="dialog" aria-modal="true" aria-label={t('Account details','تفاصيل الحساب')} onClick={e=>e.stopPropagation()}>
   <div className="spread"><div><span className="admin-eyebrow">USER PROFILE</span><h2>{selected.full_name||selected.email}</h2></div><button className="ghost" onClick={()=>Select(null)} aria-label={t('Close','إغلاق')}>✕</button></div>
   <p className="muted">{selected.email}</p>
   <div className="admin-user-detail-grid">
    <div><small>{t('Account role','صلاحية الحساب')}</small><strong>{selected.role}</strong></div>
    <div><small>{t('Email verification','تأكيد البريد')}</small><strong>{selected.confirmed?t('Verified','مؤكد'):t('Not verified','غير مؤكد')}</strong></div>
    <div><small>{t('Joined','تاريخ التسجيل')}</small><strong>{selected.created_at?new Date(selected.created_at).toLocaleString(): '—'}</strong></div>
    <div><small>{t('Last sign-in','آخر تسجيل دخول')}</small><strong>{selected.last_sign_in_at?new Date(selected.last_sign_in_at).toLocaleString():t('Never signed in','لم يسجل الدخول بعد')}</strong></div>
    <div><small>{t('Country','الدولة')}</small><strong>{selected.country||'—'}</strong></div>
    <div><small>{t('Education level','المرحلة التعليمية')}</small><strong>{selected.education_level||'—'}</strong></div>
    <div><small>{t('Major','التخصص')}</small><strong>{selected.major||'—'}</strong></div>
    <div><small>{t('Preferred category','الفئة المفضلة')}</small><strong>{selected.preferred_category||'—'}</strong></div>
    <div><small>{t('Experience','سنوات الخبرة')}</small><strong>{selected.experience_years??'—'}</strong></div>
    <div><small>{t('Graduation year','سنة التخرج')}</small><strong>{selected.graduation_year??'—'}</strong></div>
    <div><small>{t('Profile updated','آخر تحديث للملف')}</small><strong>{selected.profile_updated_at?new Date(selected.profile_updated_at).toLocaleString():'—'}</strong></div>
    <div><small>{t('Applications','التقديمات')}</small><strong>{selected.applications_count||0}</strong></div>
    <div><small>{t('Saved opportunities','الفرص المحفوظة')}</small><strong>{selected.saved_count||0}</strong></div>
    <div><small>{t('Skills','المهارات')}</small><strong>{selected.skills||'—'}</strong></div>
    <div><small>{t('Languages','اللغات')}</small><strong>{selected.languages||'—'}</strong></div>
   </div>
   <p className="muted">{t('Last sign-in is the latest authentication timestamp available; this workspace does not expose a full session history or account suspension controls.','آخر دخول هو أحدث وقت مصادقة متاح؛ مساحة العمل لا تعرض سجل جلسات كاملًا أو أدوات إيقاف الحساب.')}</p>
  </article></div>}
 </div>
}

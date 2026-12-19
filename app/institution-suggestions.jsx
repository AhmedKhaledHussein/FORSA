'use client';

import {useEffect,useMemo,useState} from 'react';
import {AdminIcon} from './admin-icon';
import {GlassSelect} from './glass-menu';

const statusOptions=['pending','approved','rejected'];

export default function InstitutionSuggestions({db,user,t}) {
  const [status,setStatus]=useState('pending');
  const [search,setSearch]=useState('');
  const [rows,setRows]=useState([]);
  const [loading,setLoading]=useState(true);
  const [busyId,setBusyId]=useState('');
  const [message,setMessage]=useState('');
  const [notes,setNotes]=useState({});
  useEffect(()=>{
    let active=true;
    async function load(){
      setLoading(true);setMessage('');
      let query=db.from('institution_suggestions').select('id,user_id,name,country_code,city,institution_type,ownership,website,notes,status,review_note,created_at').order('created_at',{ascending:false}).limit(250);
      if(status!=='all')query=query.eq('status',status);
      const {data,error}=await query;
      if(!active)return;
      if(error)setMessage(error.message);
      else{setRows(data||[]);setNotes(Object.fromEntries((data||[]).map(item=>[item.id,item.review_note||''])))}
      setLoading(false);
    }
    load();
    return()=>{active=false};
  },[db,status]);
  const visible=useMemo(()=>rows.filter(item=>[item.name,item.city,item.country_code,item.notes].join(' ').toLowerCase().includes(search.trim().toLowerCase())),[rows,search]);
  async function review(item,nextStatus){
    if(!window.confirm(nextStatus==='approved'?t('Approve this institution and add it to the directory?','اعتماد المؤسسة وإضافتها إلى الدليل؟'):t('Reject this institution suggestion?','رفض اقتراح المؤسسة؟')))return;
    setBusyId(item.id);setMessage('');
    try{
      const {data,error}=await db.from('institution_suggestions').update({
        status:nextStatus,
        review_note:(notes[item.id]||'').trim(),
        reviewed_by:user.id,
        reviewed_at:new Date().toISOString()
      }).eq('id',item.id).select('id,status,review_note,reviewed_at').single();
      if(error)throw error;
      setRows(current=>status==='all'?current.map(row=>row.id===item.id?{...row,...data}:row):current.filter(row=>row.id!==item.id));
      setMessage(nextStatus==='approved'?t('Institution approved. It is now searchable in the profile directory.','تم اعتماد المؤسسة وأصبحت متاحة في دليل الملف الشخصي.'):t('Suggestion rejected.','تم رفض الاقتراح.'));
    }catch(error){setMessage(error.message||t('Unable to review this suggestion.','تعذرت مراجعة الاقتراح.'))}
    finally{setBusyId('')}
  }
  return <section className="admin-page admin-institution-suggestions">
    <div className="admin-page-heading"><span className="admin-heading-icon"><AdminIcon name="building" size={20}/></span><div><span className="admin-eyebrow">DIRECTORY GOVERNANCE</span><h2>{t('Institution suggestions','اقتراحات المؤسسات التعليمية')}</h2><p>{t('Review user-submitted universities, institutes and academies before they become searchable.','راجع الجامعات والمعاهد والأكاديميات التي يقترحها المستخدمون قبل إتاحتها في البحث.')}</p></div></div>
    <div className="admin-table-toolbar admin-suggestion-toolbar">
      <input value={search} onChange={event=>setSearch(event.target.value)} placeholder={t('Search name, city or country','ابحث بالاسم أو المدينة أو الدولة')}/>
      <GlassSelect value={status} onChange={event=>setStatus(event.target.value)} aria-label={t('Suggestion status','حالة الاقتراح')}>{['pending','approved','rejected','all'].map(value=><option key={value} value={value}>{t(value[0].toUpperCase()+value.slice(1),value==='pending'?'قيد المراجعة':value==='approved'?'معتمد':value==='rejected'?'مرفوض':'الكل')}</option>)}</GlassSelect>
    </div>
    {message&&<div className="admin-notice" role="status">{message}</div>}
    {loading?<div className="admin-skeleton"/>:visible.length===0?<div className="admin-empty"><strong>{t('No institution suggestions found','لا توجد اقتراحات مؤسسات')}</strong></div>:<div className="admin-suggestion-list">{visible.map(item=><article className="admin-suggestion-card" key={item.id}>
      <div className="admin-suggestion-top"><div><strong>{item.name}</strong><p>{[item.city,item.country_code,item.institution_type,item.ownership].filter(Boolean).join(' · ')}</p></div><span className={'admin-status '+(item.status==='approved'?'success':item.status==='rejected'?'danger':'warning')}>{t(item.status[0].toUpperCase()+item.status.slice(1),item.status==='pending'?'قيد المراجعة':item.status==='approved'?'معتمد':'مرفوض')}</span></div>
      {item.notes&&<p className="admin-suggestion-notes">{item.notes}</p>}
      <div className="admin-suggestion-meta"><span>{t('Submitted','تاريخ الإرسال')}: {new Date(item.created_at).toLocaleString()}</span>{item.website&&<a href={item.website} target="_blank" rel="noreferrer">{t('Institution website','موقع المؤسسة')} <AdminIcon name="external" size={13}/></a>}</div>
      <label className="admin-suggestion-review"><span>{t('Review note','ملاحظة المراجعة')}</span><input value={notes[item.id]??item.review_note??''} onChange={event=>setNotes(current=>({...current,[item.id]:event.target.value}))} maxLength={1000} placeholder={t('Optional note for the audit trail','ملاحظة اختيارية لسجل المراجعة')}/></label>
      <div className="admin-suggestion-actions"><button className="admin-button primary small" disabled={busyId===item.id||item.status==='approved'} onClick={()=>review(item,'approved')}>{busyId===item.id?t('Saving…','جارٍ الحفظ…'):t('Approve & publish','اعتماد وإتاحة')}</button><button className="admin-button secondary small" disabled={busyId===item.id||item.status==='rejected'} onClick={()=>review(item,'rejected')}>{t('Reject','رفض')}</button></div>
    </article>)}</div>}
    <p className="admin-suggestion-footnote">{t('Approved records are labelled as FORSA-reviewed community submissions. They are not presented as government accreditation unless supported by an official source.','تُعرض السجلات المعتمدة باعتبارها اقتراحات راجعتها FORSA، ولا تُقدَّم كاعتماد حكومي إلا بوجود مصدر رسمي.')}</p>
  </section>;
}

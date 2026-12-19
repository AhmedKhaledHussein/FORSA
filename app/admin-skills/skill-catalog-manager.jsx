'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {GlassSelect} from '../glass-menu';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const db = url && key ? createClient(url, key) : null;
const RELATION_TYPES = [
  'related_to','commonly_used_with','part_of','requires_or_commonly_uses',
  'prerequisite','advanced_to','alternative_to','specialization_of','progression'
];
const emptySkill = { id:'', name_en:'', name_ar:'', domain_id:'', category_id:'', aliases:'', concept_type:'skill', active:true };
const slug = value => String(value || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'') || 'item';
const chunk = (rows, size=100) => Array.from({length:Math.ceil(rows.length/size)},(_,i)=>rows.slice(i*size,(i+1)*size));

export default function SkillCatalogManager() {
  const [ar,setAr] = useState(false);
  const [user,setUser] = useState(null);
  const [authorized,setAuthorized] = useState(false);
  const [checking,setChecking] = useState(true);
  const [busy,setBusy] = useState(false);
  const [progress,setProgress] = useState('');
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [tab,setTab] = useState('skills');
  const [domains,setDomains] = useState([]);
  const [categories,setCategories] = useState([]);
  const [skills,setSkills] = useState([]);
  const [relations,setRelations] = useState([]);
  const [search,setSearch] = useState('');
  const [domainFilter,setDomainFilter] = useState('');
  const [categoryFilter,setCategoryFilter] = useState('');
  const [skillForm,setSkillForm] = useState(emptySkill);
  const [editingSkill,setEditingSkill] = useState(false);
  const [domainForm,setDomainForm] = useState({id:'',name_en:'',name_ar:'',description_en:''});
  const [categoryForm,setCategoryForm] = useState({id:'',domain_id:'',name_en:'',name_ar:''});
  const [relationForm,setRelationForm] = useState({source_skill_id:'',target_skill_id:'',relation_type:'related_to',weight:'0.75'});

  const t = (en,arText) => ar ? arText : en;
  const refresh = useCallback(async () => {
    if(!db) return;
    setBusy(true); setError('');
    try {
      const [d,c,s,r] = await Promise.all([
        db.from('skill_domains').select('*').order('sort_order').order('name_en'),
        db.from('skill_categories').select('*').order('sort_order').order('name_en'),
        db.from('skill_catalog').select('*').order('name_en').limit(2000),
        db.from('skill_relations').select('*').order('weight',{ascending:false}).limit(2000)
      ]);
      for(const result of [d,c,s,r]) if(result.error) throw result.error;
      setDomains(d.data||[]); setCategories(c.data||[]); setSkills(s.data||[]); setRelations(r.data||[]);
    } catch(e) { setError(e.message || 'Could not load the skill catalogue.'); }
    finally { setBusy(false); }
  },[]);

  useEffect(() => {
    const sync = () => setAr(document.documentElement.lang === 'ar' || document.documentElement.dir === 'rtl');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
    return () => observer.disconnect();
  },[]);

  useEffect(() => {
    let live=true;
    async function checkAccess() {
      setChecking(true);
      if(!db){setError('Supabase configuration is missing.');setChecking(false);return;}
      try {
        const {data:{user:current},error:authError}=await db.auth.getUser();
        if(authError) throw authError;
        if(!current) throw new Error(t('Sign in to manage the skill catalogue.','سجّل الدخول لإدارة قاموس المهارات.'));
        const {data:membership,error:membershipError}=await db.from('admin_members').select('role').eq('user_id',current.id).maybeSingle();
        if(membershipError) throw membershipError;
        if(!membership) throw new Error(t('You do not have access to this page.','ليس لديك صلاحية الوصول إلى هذه الصفحة.'));
        let allowed = membership.role === 'super_admin' || membership.role === 'admin';
        if(!allowed) {
          const permissions=await db.rpc('forsa_admin_my_permissions');
          if(permissions.error) throw permissions.error;
          allowed=Array.isArray(permissions.data) && permissions.data.includes('catalog.manage');
        }
        if(!allowed) throw new Error(t('Your account does not have catalogue management permission.','حسابك لا يملك صلاحية إدارة القاموس.'));
        if(live){setUser(current);setAuthorized(true);}
      } catch(e) { if(live) setError(e.message || 'Access check failed.'); }
      finally { if(live) setChecking(false); }
    }
    checkAccess();
    return ()=>{live=false;};
  },[]);

  useEffect(()=>{if(authorized)refresh();},[authorized,refresh]);

  const filteredSkills = useMemo(() => {
    const q=search.trim().toLocaleLowerCase();
    return skills.filter(skill =>
      (!domainFilter || skill.domain_id===domainFilter) &&
      (!categoryFilter || skill.category_id===categoryFilter) &&
      (!q || [skill.name_en,skill.name_ar,...(skill.aliases||[])].some(v=>String(v||'').toLocaleLowerCase().includes(q)))
    );
  },[skills,search,domainFilter,categoryFilter]);

  const domainName = id => {
    const item=domains.find(x=>x.id===id);
    return item ? (ar ? item.name_ar||item.name_en : item.name_en) : '—';
  };
  const categoryName = id => {
    const item=categories.find(x=>x.id===id);
    return item ? (ar ? item.name_ar||item.name_en : item.name_en) : '—';
  };
  const skillName = id => {
    const item=skills.find(x=>x.id===id);
    return item ? (ar ? item.name_ar||item.name_en : item.name_en) : id;
  };
  const setSkill = (key,value) => setSkillForm(v=>({...v,[key]:value}));

  async function saveSkill(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if(!skillForm.name_en.trim()) throw new Error(t('Enter the canonical English skill name.','أدخل الاسم الإنجليزي الأساسي للمهارة.'));
      const id=skillForm.id.trim() || ('manual.'+slug(skillForm.name_en)+'_'+crypto.randomUUID().slice(0,8));
      const payload={
        id,name_en:skillForm.name_en.trim(),name_ar:skillForm.name_ar.trim()||null,
        domain_id:skillForm.domain_id||null,category_id:skillForm.category_id||null,
        aliases:skillForm.aliases.split(/[,،;؛]/).map(x=>x.trim()).filter(Boolean),
        concept_type:skillForm.concept_type,source_status:'manual',source_ids:[],tags:[],active:skillForm.active,
        updated_at:new Date().toISOString()
      };
      const result=await db.from('skill_catalog').upsert(payload,{onConflict:'id'});
      if(result.error) throw result.error;
      setNotice(t('Skill saved.','تم حفظ المهارة.'));
      setSkillForm(emptySkill);setEditingSkill(false);await refresh();
    } catch(e){setError(e.message||'Could not save skill.');}
    finally{setBusy(false);}
  }

  function editSkill(item) {
    setSkillForm({
      id:item.id,name_en:item.name_en||'',name_ar:item.name_ar||'',domain_id:item.domain_id||'',
      category_id:item.category_id||'',aliases:(item.aliases||[]).join(', '),
      concept_type:item.concept_type||'skill',active:item.active!==false
    });
    setEditingSkill(true);setTab('skills');
    window.scrollTo({top:0,behavior:'smooth'});
  }

  async function toggleSkill(item) {
    setBusy(true);setError('');setNotice('');
    const result=await db.from('skill_catalog').update({active:!item.active,updated_at:new Date().toISOString()}).eq('id',item.id);
    if(result.error)setError(result.error.message);else{setNotice(item.active?t('Skill archived.','تمت أرشفة المهارة.'):t('Skill reactivated.','تم تفعيل المهارة.'));await refresh();}
    setBusy(false);
  }

  async function saveDomain(event) {
    event.preventDefault();setBusy(true);setError('');setNotice('');
    const id=domainForm.id.trim()||('domain.'+slug(domainForm.name_en));
    const result=await db.from('skill_domains').upsert({...domainForm,id,updated_at:new Date().toISOString()},{onConflict:'id'});
    if(result.error)setError(result.error.message);else{setNotice(t('Domain saved.','تم حفظ المجال.'));setDomainForm({id:'',name_en:'',name_ar:'',description_en:''});await refresh();}
    setBusy(false);
  }

  async function saveCategory(event) {
    event.preventDefault();setBusy(true);setError('');setNotice('');
    const id=categoryForm.id.trim()||('category.'+slug(categoryForm.name_en));
    const result=await db.from('skill_categories').upsert({...categoryForm,id,updated_at:new Date().toISOString()},{onConflict:'id'});
    if(result.error)setError(result.error.message);else{setNotice(t('Specialization saved.','تم حفظ التخصص الفرعي.'));setCategoryForm({id:'',domain_id:'',name_en:'',name_ar:''});await refresh();}
    setBusy(false);
  }

  async function saveRelation(event) {
    event.preventDefault();setBusy(true);setError('');setNotice('');
    if(!relationForm.source_skill_id||!relationForm.target_skill_id||relationForm.source_skill_id===relationForm.target_skill_id){setError(t('Choose two different skills.','اختر مهارتين مختلفتين.'));setBusy(false);return;}
    const result=await db.from('skill_relations').upsert({
      ...relationForm,weight:Number(relationForm.weight),source:'admin_curated',reviewed:true,enabled:true,updated_at:new Date().toISOString()
    },{onConflict:'source_skill_id,target_skill_id,relation_type'});
    if(result.error)setError(result.error.message);else{setNotice(t('Relationship saved.','تم حفظ العلاقة.'));await refresh();}
    setBusy(false);
  }

  async function removeRelation(item) {
    if(!window.confirm(t('Remove this relationship?','هل تريد حذف هذه العلاقة؟')))return;
    setBusy(true);const result=await db.from('skill_relations').delete().eq('source_skill_id',item.source_skill_id).eq('target_skill_id',item.target_skill_id).eq('relation_type',item.relation_type);
    if(result.error)setError(result.error.message);else{setNotice(t('Relationship removed.','تم حذف العلاقة.'));await refresh();}
    setBusy(false);
  }

  async function importCatalogue() {
    if(!window.confirm(t('Import the FORSA bilingual starter taxonomy? Existing records and user profiles will be preserved.','استيراد قاموس فرصة التأسيسي ثنائي اللغة؟ سيتم الحفاظ على السجلات الحالية وملفات المستخدمين.')))return;
    setBusy(true);setError('');setNotice('');
    try {
      const response=await fetch('/api/skills/catalog',{cache:'no-store'});
      if(!response.ok)throw new Error(t('Could not load the bundled taxonomy.','تعذر تحميل قاموس المهارات المرفق.'));
      const taxonomy=await response.json();
      const upsertChunks=async(table,rows,onConflict='id')=>{
        let completed=0;
        for(const batch of chunk(rows,500)){
          completed+=batch.length;
          setProgress(table+' '+completed+' / '+rows.length);
          const result=await db.from(table).upsert(batch,{onConflict});
          if(result.error)throw result.error;
        }
      };
      await upsertChunks('skill_domains',taxonomy.domains.map((d,i)=>({
        id:d.id,name_en:d.name_en,name_ar:d.name_ar||null,description_en:d.description_en||'',sort_order:i,source_status:'forrsa_curated_seed',active:true
      })));
      await upsertChunks('skill_categories',taxonomy.categories.map((c,i)=>({
        id:c.id,domain_id:c.domain_id,name_en:c.name_en,name_ar:c.name_ar||null,sort_order:i,active:true
      })));
      await upsertChunks('skill_catalog',taxonomy.skills.map(s=>({
        id:s.id,domain_id:s.domain_id,category_id:s.category_id,name_en:s.name_en||s.name_ar||s.id,
        name_ar:s.name_ar||null,aliases:s.aliases||[],concept_type:s.concept_type||'skill',
        source_status:s.source_status||'forrsa_curated_seed',source_ids:s.source_ids||[],tags:s.tags||[],active:s.active!==false
      })));
      await upsertChunks('skill_relations',taxonomy.relations.map(r=>({
        source_skill_id:r.source_skill_id,target_skill_id:r.target_skill_id,relation_type:r.relation_type,
        weight:r.weight,source:r.source||'forrsa_curated',reviewed:false,enabled:true
      })),'source_skill_id,target_skill_id,relation_type');
      const roles=taxonomy.role_profiles||[];
      await upsertChunks('skill_roles',roles.map(r=>({id:r.id,name_en:r.name_en,name_ar:r.name_ar||null,active:true,source:'forrsa_curated_seed'})));
      await upsertChunks('skill_role_skills',roles.flatMap(r=>(r.skill_ids||[]).map(skill_id=>({role_id:r.id,skill_id,importance:null,source:'forrsa_curated_seed'}))),'role_id,skill_id');
      setNotice(t('Taxonomy imported successfully.','تم استيراد قاموس المهارات بنجاح.'));
      setProgress('');await refresh();
    } catch(e){setError(e.message||'Catalogue import failed.');}
    finally{setBusy(false);setProgress('');}
  }

  if(checking)return <main className="admin-page"><div className="admin-card">{t('Checking administrator access…','جارٍ التحقق من صلاحيات الإدارة…')}</div></main>;
  if(!authorized)return <main className="admin-page"><div className="admin-card"><h1>{t('Access denied','غير مصرح بالدخول')}</h1><p>{error}</p><a className="admin-button secondary" href="/admin">{t('Back to Admin','العودة إلى الإدارة')}</a></div></main>;

  return <main className="admin-page skill-catalog-page" dir={ar?'rtl':'ltr'}>
    <div className="admin-page-heading">
      <span className="admin-heading-icon">✦</span>
      <div><span className="admin-eyebrow">FORSA · MASTER DATA</span><h1>{t('Skill Intelligence','ذكاء المهارات')}</h1><p>{t('Manage the bilingual skill taxonomy, specializations, relationships and role profiles.','إدارة قاموس المهارات ثنائي اللغة والتخصصات والعلاقات والمسارات الوظيفية.')}</p></div>
      <div className="admin-heading-actions"><button className="admin-button secondary" onClick={()=>window.location.href='/admin'}>← {t('Admin overview','نظرة عامة')}</button><button className="admin-button primary" onClick={importCatalogue} disabled={busy}>↓ {t('Import starter taxonomy','استيراد القاموس التأسيسي')}</button></div>
    </div>
    {error&&<div className="admin-notice danger" role="alert">{error}</div>}
    {notice&&<div className="admin-notice success" role="status">{notice}</div>}
    {progress&&<div className="admin-notice info">{t('Importing','جاري الاستيراد')}: {progress}</div>}
    <div className="admin-dashboard-grid four">
      {[['Domains',domains.length],['Specializations',categories.length],['Skills',skills.length],['Relationships',relations.length]].map(([label,value])=><div className="admin-stat-card violet" key={label}><span className="admin-stat-copy"><small>{t(label,({Domains:'المجالات',Specializations:'التخصصات',Skills:'المهارات',Relationships:'العلاقات'})[label])}</small><strong>{value.toLocaleString()}</strong></span></div>)}
    </div>
    <nav className="skill-catalog-tabs" aria-label={t('Skill catalogue sections','أقسام قاموس المهارات')}>
      {[['skills','Skills','المهارات'],['domains','Domains','المجالات'],['categories','Specializations','التخصصات'],['relations','Relationships','العلاقات']].map(([id,en,arText])=><button type="button" key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{t(en,arText)}</button>)}
    </nav>

    {tab==='skills'&&<section className="admin-card">
      <div className="admin-card-heading"><div><h2>{t('Skill catalogue','قاموس المهارات')}</h2><p>{t('Search names and aliases, edit bilingual labels, assign a domain and specialization, or archive a concept.','ابحث بالمسميات والبدائل، وعدّل الاسم باللغتين، وحدد المجال والتخصص، أو أرشف المهارة.')}</p></div><span className="admin-step-tag">{filteredSkills.length}</span></div>
      <form className="skill-catalog-form" onSubmit={saveSkill}>
        <label>{t('English canonical name','الاسم الإنجليزي')}<input required value={skillForm.name_en} onChange={e=>setSkill('name_en',e.target.value)} placeholder="e.g. Machine Learning"/></label>
        <label>{t('Arabic name','الاسم العربي')}<input value={skillForm.name_ar} onChange={e=>setSkill('name_ar',e.target.value)} placeholder="تعلم الآلة"/></label>
        <label>{t('Domain','المجال')}<GlassSelect value={skillForm.domain_id} onChange={e=>setSkillForm(v=>({...v,domain_id:e.target.value,category_id:''}))}><option value="">{t('Choose domain','اختر المجال')}</option>{domains.map(d=><option key={d.id} value={d.id}>{d.name_en}</option>)}</GlassSelect></label>
        <label>{t('Specialization','التخصص')}<GlassSelect value={skillForm.category_id} onChange={e=>setSkill('category_id',e.target.value)}><option value="">{t('Choose specialization','اختر التخصص')}</option>{categories.filter(c=>!skillForm.domain_id||c.domain_id===skillForm.domain_id).map(c=><option key={c.id} value={c.id}>{c.name_en}</option>)}</GlassSelect></label>
        <label className="wide">{t('Alternative names and abbreviations','المسميات البديلة والاختصارات')}<input value={skillForm.aliases} onChange={e=>setSkill('aliases',e.target.value)} placeholder="ML, Machine Learning (ML)"/></label>
        <div className="skill-catalog-actions wide"><button className="admin-button primary" disabled={busy}>{editingSkill?t('Save changes','حفظ التعديلات'):t('Add skill','إضافة مهارة')}</button>{editingSkill&&<button type="button" className="admin-button secondary" onClick={()=>{setSkillForm(emptySkill);setEditingSkill(false)}}>{t('Cancel','إلغاء')}</button>}</div>
      </form>
      <div className="skill-catalog-filters"><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder={t('Search skill, alias or Arabic name…','ابحث عن مهارة أو مسمى بديل…')}/><GlassSelect value={domainFilter} onChange={e=>{setDomainFilter(e.target.value);setCategoryFilter('')}}><option value="">{t('All domains','كل المجالات')}</option>{domains.map(d=><option key={d.id} value={d.id}>{d.name_en}</option>)}</GlassSelect><GlassSelect value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="">{t('All specializations','كل التخصصات')}</option>{categories.filter(c=>!domainFilter||c.domain_id===domainFilter).map(c=><option key={c.id} value={c.id}>{c.name_en}</option>)}</GlassSelect></div>
      <div className="skill-catalog-list">{filteredSkills.slice(0,100).map(item=><article className="skill-catalog-row" key={item.id}><div className="skill-catalog-copy"><strong>{ar?item.name_ar||item.name_en:item.name_en}</strong><span>{item.name_ar&&item.name_en?item.name_ar+' · '+item.name_en:item.id}</span><small>{domainName(item.domain_id)} / {categoryName(item.category_id)} · {(item.aliases||[]).slice(0,4).join(', ')}</small></div><span className={'skill-catalog-status '+(item.active?'active':'inactive')}>{item.active?t('Active','نشطة'):t('Archived','مؤرشفة')}</span><div className="skill-catalog-actions"><button type="button" className="admin-button secondary" onClick={()=>editSkill(item)}>{t('Edit','تعديل')}</button><button type="button" className="admin-button danger" disabled={busy} onClick={()=>toggleSkill(item)}>{item.active?t('Archive','أرشفة'):t('Restore','استعادة')}</button></div></article>)}{filteredSkills.length===0&&<p className="admin-muted">{t('No skills match this search.','لا توجد مهارات مطابقة للبحث.')}</p>}{filteredSkills.length>100&&<p className="admin-muted">{t('Showing the first 100 matches. Refine your search to see more.','يتم عرض أول 100 نتيجة. استخدم البحث لتضييق النتائج.')}</p>}</div>
    </section>}

    {tab==='domains'&&<section className="admin-card"><h2>{t('Professional domains','المجالات المهنية')}</h2><form className="skill-catalog-form" onSubmit={saveDomain}><label>{t('Domain ID (optional)','معرّف المجال (اختياري)')}<input value={domainForm.id} onChange={e=>setDomainForm(v=>({...v,id:e.target.value}))}/></label><label>{t('English name','الاسم الإنجليزي')}<input required value={domainForm.name_en} onChange={e=>setDomainForm(v=>({...v,name_en:e.target.value}))}/></label><label>{t('Arabic name','الاسم العربي')}<input value={domainForm.name_ar} onChange={e=>setDomainForm(v=>({...v,name_ar:e.target.value}))}/></label><label>{t('Description','الوصف')}<input value={domainForm.description_en} onChange={e=>setDomainForm(v=>({...v,description_en:e.target.value}))}/></label><div className="skill-catalog-actions wide"><button className="admin-button primary" disabled={busy}>{t('Add domain','إضافة مجال')}</button></div></form><div className="skill-catalog-list">{domains.map(d=><article className="skill-catalog-row" key={d.id}><div className="skill-catalog-copy"><strong>{d.name_en}</strong><span>{d.name_ar||'—'}</span><small>{d.id} · {categories.filter(c=>c.domain_id===d.id).length} {t('specializations','تخصصات')}</small></div><span className={'skill-catalog-status '+(d.active?'active':'inactive')}>{d.active?t('Active','نشط'):t('Archived','مؤرشف')}</span></article>)}</div></section>}

    {tab==='categories'&&<section className="admin-card"><h2>{t('Specializations','التخصصات الفرعية')}</h2><form className="skill-catalog-form" onSubmit={saveCategory}><label>{t('Specialization ID (optional)','معرّف التخصص (اختياري)')}<input value={categoryForm.id} onChange={e=>setCategoryForm(v=>({...v,id:e.target.value}))}/></label><label>{t('Parent domain','المجال الرئيسي')}<GlassSelect required value={categoryForm.domain_id} onChange={e=>setCategoryForm(v=>({...v,domain_id:e.target.value}))}><option value="">{t('Choose domain','اختر المجال')}</option>{domains.map(d=><option key={d.id} value={d.id}>{d.name_en}</option>)}</GlassSelect></label><label>{t('English name','الاسم الإنجليزي')}<input required value={categoryForm.name_en} onChange={e=>setCategoryForm(v=>({...v,name_en:e.target.value}))}/></label><label>{t('Arabic name','الاسم العربي')}<input value={categoryForm.name_ar} onChange={e=>setCategoryForm(v=>({...v,name_ar:e.target.value}))}/></label><div className="skill-catalog-actions wide"><button className="admin-button primary" disabled={busy}>{t('Add specialization','إضافة تخصص')}</button></div></form><div className="skill-catalog-list">{categories.map(c=><article className="skill-catalog-row" key={c.id}><div className="skill-catalog-copy"><strong>{c.name_en}</strong><span>{c.name_ar||'—'}</span><small>{domainName(c.domain_id)} · {skills.filter(s=>s.category_id===c.id).length} {t('skills','مهارات')}</small></div><span className={'skill-catalog-status '+(c.active?'active':'inactive')}>{c.active?t('Active','نشط'):t('Archived','مؤرشف')}</span></article>)}</div></section>}

    {tab==='relations'&&<section className="admin-card"><div className="admin-card-heading"><div><h2>{t('Skill relationship graph','شبكة العلاقات بين المهارات')}</h2><p>{t('Relationships drive contextual suggestions. Keep prerequisites distinct from general relevance.','العلاقات هي أساس الاقتراحات السياقية. ميّز المتطلبات السابقة عن مجرد الارتباط.')}</p></div><span className="admin-step-tag">{relations.length}</span></div><form className="skill-catalog-form" onSubmit={saveRelation}><label>{t('Source skill','المهارة الأساسية')}<GlassSelect required value={relationForm.source_skill_id} onChange={e=>setRelationForm(v=>({...v,source_skill_id:e.target.value}))}><option value="">{t('Choose skill','اختر مهارة')}</option>{skills.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name_en}</option>)}</GlassSelect></label><label>{t('Related skill','المهارة المرتبطة')}<GlassSelect required value={relationForm.target_skill_id} onChange={e=>setRelationForm(v=>({...v,target_skill_id:e.target.value}))}><option value="">{t('Choose skill','اختر مهارة')}</option>{skills.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name_en}</option>)}</GlassSelect></label><label>{t('Relationship type','نوع العلاقة')}<GlassSelect value={relationForm.relation_type} onChange={e=>setRelationForm(v=>({...v,relation_type:e.target.value}))}>{RELATION_TYPES.map(x=><option key={x} value={x}>{x}</option>)}</GlassSelect></label><label>{t('Strength (0–1)','قوة العلاقة (0–1)')}<input type="number" min="0" max="1" step="0.01" value={relationForm.weight} onChange={e=>setRelationForm(v=>({...v,weight:e.target.value}))}/></label><div className="skill-catalog-actions wide"><button className="admin-button primary" disabled={busy}>{t('Save relationship','حفظ العلاقة')}</button></div></form><div className="skill-catalog-list">{relations.slice(0,120).map((r,i)=><article className="skill-catalog-row" key={r.source_skill_id+'-'+r.target_skill_id+'-'+r.relation_type}><div className="skill-catalog-copy"><strong>{skillName(r.source_skill_id)} → {skillName(r.target_skill_id)}</strong><span>{r.relation_type} · {Number(r.weight).toFixed(2)}</span><small>{r.source||'—'} {r.reviewed?'· '+t('Reviewed','تمت المراجعة'):''}</small></div><button type="button" className="admin-button danger" disabled={busy} onClick={()=>removeRelation(r)}>{t('Remove','حذف')}</button></article>)}</div></section>}
    <div className="skill-catalog-footer"><span>{t('Signed in as','مسجّل الدخول باسم')} {user?.email||'—'}</span><button type="button" className="admin-button secondary" onClick={refresh} disabled={busy}>{t('Refresh data','تحديث البيانات')}</button></div>
  </main>;
}

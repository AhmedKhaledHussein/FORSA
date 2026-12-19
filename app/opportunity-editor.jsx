import {useEffect, useId, useRef, useState} from 'react';
import {AdminIcon, activityActionLabel} from './admin-console';
import {GlassSelect} from './glass-menu';

const groups = [
  ['basics', 'briefcase', 'Basic information', 'المعلومات الأساسية', 'Title, organization and location', 'عنوان الفرصة والجهة والموقع'],
  ['eligibility', 'graduation', 'Eligibility and specialization', 'الأهلية والتخصص', 'Education, skills, languages and experience', 'التعليم والمهارات واللغات والخبرة'],
  ['source', 'building', 'Organization and source', 'الجهة والمصدر', 'Official link, catalog links and verification', 'الرابط الرسمي والربط بالأدلة والتوثيق'],
  ['schedule', 'history', 'Schedule and status', 'المواعيد والحالة', 'Deadline and publication status', 'موعد التقديم وحالة النشر'],
  ['description', 'book', 'Description and requirements', 'الوصف والمتطلبات', 'Summary, conditions and preview image', 'الملخص والشروط وصورة المعاينة'],
];

export default function OpportunityEditor({
  db, t, ar, role, busy, draft, editing, confirmed, catalog, catalogOptions, categoryOptions, user, profile,
  cat, date, setDraft: D, setConfirmed: CF, onSave, onClose, canAudit, record,
}) {
  const formID = useId();
  const form = useRef(null);
  const preview = useRef(null);
  const [audit, setAudit] = useState(null);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditFilter, setAuditFilter] = useState('all');

  useEffect(() => {
    if (!editing || !canAudit) return;
    let current = true;
    Promise.all([
      db.from('audit_logs').select('id,actor_id,action,details,created_at').eq('opportunity_id', editing)
        .order('created_at', {ascending: false}).order('id', {ascending: false}).limit(100),
      db.rpc('forsa_admin_activity', {p_limit: 100}),
    ]).then(([records, activity]) => {
      if (!current) return;
      if (records.error) {setAudit({error: true}); return;}
      const emails = new Map((activity.data || []).map(item => [String(item.id), item.actor_email]));
      setAudit({rows: (records.data || []).map(item => ({...item, actor_email: emails.get(String(item.id)) || null}))});
    }).catch(() => {if (current) setAudit({error: true});});
    return () => {current = false;};
  }, [db, editing, canAudit]);

  const statusLabel = status => ({
    draft: t('Draft', 'مسودة'),
    pending_review: t('Pending review', 'قيد المراجعة'),
    active: t('Published', 'منشورة'),
    changes_requested: t('Changes requested', 'مطلوب تعديل'),
    rejected: t('Rejected', 'مرفوضة'),
    suspended: t('Suspended', 'موقوفة'),
    expired: t('Expired', 'منتهية'),
    archived: t('Archived', 'مؤرشفة'),
  })[status] || status;
  const required = [
    ['title', t('Title', 'العنوان'), 'basics'],
    ['organization', t('Organization', 'الجهة'), 'basics'],
    ['official_url', t('Official HTTPS URL', 'الرابط الرسمي'), 'basics'],
    ['summary', t('Summary', 'الملخص'), 'description'],
  ];
  let validSource = false;
  try {const parsed = new URL(draft.official_url); validSource = parsed.protocol === 'https:' && !!parsed.hostname && !parsed.username && !parsed.password && !/\s/.test(draft.official_url);} catch {}
  const missing = required.filter(([name]) => !String(draft[name] || '').trim() || (name === 'official_url' && !validSource));
  const readiness = [
    ['title', t('Opportunity title', 'عنوان الفرصة'), 'basics', !!draft.title?.trim()],
    ['organization', t('Organization', 'الجهة'), 'basics', !!draft.organization?.trim()],
    ['country', t('Location', 'الموقع'), 'basics', !!draft.country?.trim()],
    ['official_url', t('Valid HTTPS source link', 'رابط مصدر بصيغة HTTPS صحيحة'), 'basics', validSource],
    ['category', t('Category', 'التصنيف'), 'eligibility', !!draft.category],
    ['required_major', t('Target specialization', 'التخصص المستهدف'), 'eligibility', !!draft.required_major?.trim()],
    ['source_entry_id', t('Source registry link', 'ربط سجل المصدر'), 'source', !!draft.source_entry_id],
    ['organization_entry_id', t('Organization directory link', 'ربط الجهة بالدليل'), 'source', !!draft.organization_entry_id],
    ['verified', t('Manual source confirmation', 'تأكيد مراجعة المصدر يدويًا'), 'source', confirmed],
    ['deadline_at', t('Application deadline', 'موعد انتهاء التقديم'), 'schedule', !!draft.deadline_at],
    ['summary', t('Opportunity summary', 'وصف الفرصة'), 'description', !!draft.summary?.trim()],
    ['eligibility', t('Requirements', 'شروط التقديم'), 'description', !!draft.eligibility?.trim()],
  ];
  const progress = Math.round(readiness.filter(([, , , done]) => done).length * 100 / readiness.length);
  const incomplete = readiness.filter(([, , , done]) => !done);
  const lastUpdate = audit?.rows?.[0]?.created_at || record?.updated_at || record?.created_at;
  const auditRows = (audit?.rows || []).filter(row =>
    (auditFilter === 'all' || row.action === auditFilter) &&
    [row.action, row.details?.title, row.details?.organization, row.actor_email, row.actor_id]
      .some(value => String(value || '').toLowerCase().includes(auditSearch.trim().toLowerCase())));
  const statusOptions = role === 'editor' ? ['draft', 'pending_review'] :
    ['draft', 'pending_review', 'active', 'changes_requested', 'rejected', 'suspended', 'expired', 'archived'];

  function focusField(name) {
    const field = form.current.elements.namedItem(name);
    if (!field) return;
    field.closest('details').open = true;
    field.focus();
  }

  function clearDraft() {
    if (!window.confirm(t('Clear unsaved changes?', 'هل تريد مسح التغييرات غير المحفوظة؟'))) return;
    if (editing && record) {
      D(Object.fromEntries(Object.keys(draft).map(key => [key, key === 'deadline_at' && record[key]
        ? new Date(new Date(record[key]).getTime() - new Date(record[key]).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
        : record[key] ?? ''])));
    } else {
      D(Object.fromEntries(Object.keys(draft).map(key => [key, key === 'category' ? draft.category : key.endsWith('_entry_id') ? null : key === 'status' ? 'draft' : ''])));
    }
    CF(false);
  }

  function submit(event) {
    event.preventDefault();
    if (missing.length) {
      focusField(missing[0][0]);
      return;
    }
    const status = event.nativeEvent.submitter?.value || draft.status;
    if (status === 'active' && !confirmed) {
      focusField('verified');
      return;
    }
    onSave(status);
  }

  function field(name, label, options = {}) {
    const {type = 'text', list, placeholder, min, max, icon} = options;
    return <label>{label}{required.some(([key]) => key === name) && <span className="editor-required" aria-hidden="true"> *</span>}
      <span className="editor-input-wrap">{icon && <AdminIcon name={icon} size={15}/>}<input name={name} type={type} list={list} placeholder={placeholder} min={min} max={max}
        maxLength={type === 'url' ? 2048 : 200} pattern={name === 'official_url' ? 'https://.+' : undefined}
        required={required.some(([key]) => key === name)} value={draft[name] ?? ''}
        onChange={event => {
          D({...draft, [name]: event.target.value});
          if (name === 'official_url') CF(false);
        }} /></span>
    </label>;
  }

  function catalogLink(name, kind, fieldName, label) {
    return <label>{label}
      <GlassSelect name={name} value={draft[name] || ''} onChange={event => {
        const selected = catalog.find(item => item.id === event.target.value);
        D({...draft, [name]: selected?.id ?? null, ...(selected && fieldName ? {[fieldName]: selected.name} : {})});
        if (kind === 'source') CF(false);
      }}>
        <option value="">{t('Not linked', 'غير مرتبط')}</option>
        {catalog.filter(item => item.kind === kind && (item.enabled || item.id === draft[name])).map(item =>
          <option key={item.id} value={item.id}>{item.name}</option>)}
      </GlassSelect>
    </label>;
  }

  const eligibilityFields = [
    ['required_country', 'country', t('Required country', 'الدولة المطلوبة')],
    ['required_education', 'education_level', t('Required education', 'التعليم المطلوب')],
    ['required_major', 'major', t('Required major', 'التخصص المطلوب')],
    ['required_skills', 'skill', t('Required skills (comma separated)', 'المهارات المطلوبة (افصل بفاصلة)')],
    ['required_languages', 'language', t('Required languages (comma separated)', 'اللغات المطلوبة (افصل بفاصلة)')],
  ];
  const sections = {
    basics: <>
      {field('title', t('Title', 'عنوان الفرصة'), {icon: 'briefcase', placeholder: t('Example: Summer internship for students', 'مثال: برنامج تدريب صيفي للطلاب')})}
      {field('organization', t('Organization', 'الجهة'), {icon: 'building', placeholder: t('Example: Ministry of Education', 'مثال: وزارة التعليم')})}
      {field('country', t('Location / country', 'الموقع'), {icon: 'globe', placeholder: t('City, country or remote', 'مثال: الرياض، المملكة العربية السعودية')})}
      {(draft.category === 'event' || draft.category === 'course') && field('organization_logo_url', t('Organization logo URL', 'رابط شعار المؤسسة'), {type: 'url'})}
      {field('official_url', t('Official HTTPS URL', 'الرابط الرسمي'), {type: 'url', icon: 'external', placeholder: 'https://'})}
    </>,
    eligibility: <>
      <label>{t('Category', 'النوع')}<GlassSelect name="category" value={draft.category}
        onChange={event => D({...draft, category: event.target.value})}>
        {categoryOptions.map(category => <option key={category} value={category}>{cat(category)}</option>)}
      </GlassSelect></label>
      {eligibilityFields.map(([name, kind, label]) => <div className="editor-field" key={name}>
        {field(name, label, {list: formID + name})}
        <datalist id={formID + name}>{catalogOptions(kind).map(option =>
          <option key={option} value={option}/>)}</datalist>
      </div>)}
      {field('minimum_experience_years', t('Minimum experience years', 'الحد الأدنى لسنوات الخبرة'), {type: 'number', min: 0, max: 80})}
    </>,
    source: <>
      {catalogLink('source_entry_id', 'source', null, t('Source registry', 'سجل المصادر'))}
      {catalogLink('organization_entry_id', 'organization', 'organization', t('Organization catalog', 'دليل المؤسسات'))}
      {catalogLink('country_entry_id', 'country', 'country', t('Country catalog', 'دليل الدول'))}
      <label className="editor-check wide"><input name="verified" type="checkbox" checked={confirmed}
        onChange={event => CF(event.target.checked)}/>{t('I checked the official source', 'تحققت من المصدر الرسمي')}</label>
    </>,
    schedule: <>
      {field('deadline_at', t('Deadline (local time)', 'الموعد بتوقيتك المحلي'), {type: 'datetime-local'})}
      <label>{t('Status', 'الحالة')}<GlassSelect value={draft.status} onChange={event => D({...draft, status: event.target.value})}>
        {statusOptions.map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}
      </GlassSelect></label>
    </>,
    description: <>
      <label className="wide">{t('Summary', 'الملخص')} <span className="editor-required" aria-hidden="true">*</span>
        <textarea name="summary" required maxLength={10000} value={draft.summary} onChange={event => D({...draft, summary: event.target.value})}/>
      </label>
      <label className="wide">{t('Eligibility and requirements', 'الشروط والمتطلبات')}
        <textarea name="eligibility" value={draft.eligibility} onChange={event => D({...draft, eligibility: event.target.value})}/>
      </label>
      {field('share_image_url', t('Share preview image URL (optional)', 'رابط صورة المعاينة (اختياري)'), {type: 'url'})}
      {(draft.category === 'event' || draft.category === 'course') && <>
        <label>{t('Attendance price', 'رسوم الحضور')}<GlassSelect name="course_price_status" value={draft.course_price_status || 'unknown'} onChange={event => D({...draft, course_price_status: event.target.value, course_price_amount: event.target.value === 'paid' ? draft.course_price_amount : ''})}><option value="free">{t('Free','مجاني')}</option><option value="paid">{t('Paid','مدفوع')}</option><option value="unknown">{t('Not announced','غير معلن')}</option></GlassSelect></label>
        {draft.course_price_status === 'paid' && <>{field('course_price_amount', t('Price amount', 'السعر'), {type: 'number', min: 0})}<label>{t('Currency','العملة')}<GlassSelect name="course_price_currency" value={draft.course_price_currency || 'EGP'} onChange={event => D({...draft, course_price_currency:event.target.value})}>{['EGP','USD','EUR','GBP','SAR','AED'].map(currency=><option key={currency} value={currency}>{currency}</option>)}</GlassSelect></label></>}
      </>}
    </>,
  };
  const title = editing ? t('Edit opportunity', 'تعديل فرصة') : t('Add opportunity', 'إضافة فرصة');
  const actionLabel = action => ({
    'INSERT:opportunities': t('Created draft record', 'إنشاء سجل فرصة'),
    'UPDATE:opportunities': t('Updated opportunity', 'تعديل فرصة'),
  })[action] || activityActionLabel(action, ar);
  const actorLabel = row => row.actor_email || (row.actor_id === user?.id
    ? profile?.full_name || user?.email || t('Current user', 'المستخدم الحالي')
    : row.actor_id ? t('User ID', 'معرّف المستخدم') + ' ' + row.actor_id.slice(0, 8) : t('Unknown actor', 'فاعل غير معروف'));

  return <div className="admin-page opportunity-editor">
    <div className="editor-breadcrumb"><span>{t('Home', 'الرئيسية')}</span><AdminIcon name="chevron" size={12}/><button type="button" disabled={busy} onClick={onClose}>
      {t('Opportunity management', 'إدارة الفرص')}
    </button><AdminIcon name="chevron" size={12}/><strong>{title}</strong></div>
    <div className="admin-page-heading">
      <div><h1><span className="editor-heading-icon"><AdminIcon name="briefcase" size={24}/></span>{title}</h1><p>{t('Add the opportunity details, review the source and confirm publication requirements.', 'أضف تفاصيل الفرصة وحدّد البيانات اللازمة وراجع متطلبات النشر.')}</p></div>
      <div className="admin-heading-actions">
        {(!editing || record?.status === 'draft') && <button type="submit" form={formID} className="admin-button secondary" value="draft" disabled={busy}><AdminIcon name="save" size={17}/>{t('Save draft', 'حفظ كمسودة')}</button>}
        <button type="button" className="admin-button secondary" onClick={() => preview.current.showModal()}><AdminIcon name="eye" size={17}/>{t('Preview', 'معاينة')}</button>
        {(editing || draft.status !== 'draft') && <button type="submit" form={formID} className="admin-button secondary" disabled={busy}><AdminIcon name="save" size={17}/>{t('Save changes', 'حفظ التغييرات')}</button>}
        {role === 'editor'
          ? <button type="submit" form={formID} className="admin-button primary" value="pending_review" disabled={busy}><AdminIcon name="rocket" size={17}/>{t('Send for review', 'إرسال للمراجعة')}</button>
          : <button type="submit" form={formID} className="admin-button primary" value="active" disabled={busy}><AdminIcon name="rocket" size={17}/>{t('Publish', 'نشر')}</button>}
      </div>
    </div>

    <div className="admin-card editor-status">
      <div><AdminIcon name="book"/><span><small>{t('Status', 'حالة الفرصة')}</small><strong className="editor-status-pill">{statusLabel(draft.status)}</strong></span></div>
      <div><AdminIcon name="shield"/><span><small>{t('Source confirmation', 'مراجعة المصدر')}</small><strong className={'editor-status-pill '+(confirmed ? 'is-verified' : '')}>{confirmed ? t('Confirmed manually', 'تأكيد يدوي') : t('Not confirmed', 'لم يُؤكّد')}</strong></span></div>
      <div><AdminIcon name="activity"/><span><small>{t('Publication readiness', 'جاهزية بيانات النشر')}</small><strong className="editor-status-progress"><span>{progress}%</span><i><b style={{width: progress + '%'}}/></i></strong></span></div>
      <div><AdminIcon name="calendar"/><span><small>{t('Last saved', 'آخر تحديث محفوظ')}</small><strong>{lastUpdate ? date(lastUpdate) : t('Not saved yet', 'لم تُحفظ بعد')}</strong></span></div>
    </div>

    <div className="editor-layout">
      <div className="editor-workspace"><form id={formID} ref={form} className="editor-form" onSubmit={submit}
        onInvalid={event => {event.target.closest('details').open = true;}}>
        {groups.map(([key, icon, en, arabic, enHint, arHint], index) =>
          <details key={key} className="admin-card editor-group" open={index === 0}>
            <summary><span className="editor-group-icon"><AdminIcon name={icon} size={20}/></span><span><strong>{t(en, arabic)}</strong>
              <small>{t(enHint, arHint)}</small></span><AdminIcon name="chevron-down" size={16}/></summary>
            <div className="formgrid editor-fields">{sections[key]}</div>
          </details>)}
      </form>
      <section className="admin-card editor-audit">
        <div className="editor-audit-head"><div><h2><AdminIcon name="history" size={19}/>{t('Opportunity activity', 'سجلات الفرص')}</h2><p>{t('Recorded changes for this opportunity only.', 'تغييرات هذه الفرصة المسجلة فعليًا في قاعدة البيانات.')}</p></div>
          {editing && canAudit && <span>{t('Latest 100 records', 'أحدث 100 سجل كحد أقصى')}</span>}</div>
        {editing && canAudit && <div className="editor-audit-tools"><label><AdminIcon name="search" size={16}/><input type="search" value={auditSearch} onChange={event => setAuditSearch(event.target.value)} placeholder={t('Search activity…', 'البحث في السجلات…')} aria-label={t('Search activity', 'البحث في السجلات')}/></label><GlassSelect value={auditFilter} onChange={event => setAuditFilter(event.target.value)} aria-label={t('Filter actions', 'تصفية العمليات')}><option value="all">{t('All actions', 'كل العمليات')}</option>{[...new Set((audit?.rows || []).map(row => row.action))].map(action => <option key={action} value={action}>{actionLabel(action)}</option>)}</GlassSelect></div>}
        {!editing ? <p className="editor-audit-empty">{t('Activity will appear after the opportunity is saved.', 'سيظهر سجل العمليات بعد حفظ الفرصة.')}</p>
          : !canAudit ? <p className="editor-audit-empty">{t('Activity requires audit permission.', 'عرض السجل يتطلب صلاحية التدقيق.')}</p>
          : !audit ? <p className="editor-audit-empty" role="status">{t('Loading activity…', 'جارٍ تحميل السجل…')}</p>
          : audit.error ? <p className="editor-audit-empty" role="alert">{t('Activity could not be loaded.', 'تعذّر تحميل سجل التغييرات.')}</p>
          : auditRows.length ? <div className="admin-table-scroll"><table className="admin-data-table"><thead><tr><th>#</th><th>{t('Action', 'العملية')}</th><th>{t('Details', 'الوصف')}</th><th>{t('By', 'بواسطة')}</th><th>{t('Date and time', 'التاريخ والوقت')}</th></tr></thead><tbody>{auditRows.map((row, index) => <tr key={row.id}><td>{index + 1}</td><td><span className="editor-action-badge">{actionLabel(row.action)}</span></td><td>{row.details?.title || row.details?.organization || t('Opportunity record', 'سجل الفرصة')}{row.details?.previous_status && row.details?.status && row.details.previous_status !== row.details.status ? ' · ' + statusLabel(row.details.previous_status) + ' ← ' + statusLabel(row.details.status) : ''}</td><td>{actorLabel(row)}</td><td>{date(row.created_at)}</td></tr>)}</tbody></table></div>
          : <p className="editor-audit-empty">{audit.rows.length ? t('No matching activity.', 'لا توجد عمليات مطابقة.') : t('No changes recorded yet.', 'لا توجد تغييرات مسجّلة بعد.')}</p>}
      </section></div>
      <aside className="admin-card editor-assistant">
        <div className="editor-assistant-title">
          <div><h2><AdminIcon name="spark" size={18}/>{t('Editor assistant', 'مساعد المشرف')}</h2><p>{t('Check opportunity readiness', 'تحقق من جاهزية الفرصة للنشر')}</p></div>
          <span className="editor-progress" style={{'--completion': progress + '%'}}><b>{progress}%</b></span>
        </div>
        <ul className="editor-checklist">
          {groups.map(([key, , en, arabic]) => {
            const complete = readiness.filter(([, , group]) => key === group).every(([, , , done]) => done);
            return <li key={key}><span className={'editor-check-icon '+(complete ? 'done' : '')}><AdminIcon name={complete ? 'check' : 'activity'} size={12}/></span>{t(en, arabic)}</li>;
          })}
        </ul>
        {!!incomplete.length && <div className="editor-missing">
          <h3><AdminIcon name="alert" size={16}/>{t('Incomplete readiness items', 'نقاط الجاهزية الناقصة')} ({incomplete.length})</h3>
          {incomplete.slice(0, 4).map(([name, label]) => <button type="button" className="admin-link editor-missing-item" key={name} onClick={() => focusField(name)}>{label}</button>)}
          {incomplete.length > 4 && <small>{t('And more items in the sections', 'وبقية النقاط داخل الأقسام')}</small>}
        </div>}
        <div className="editor-missing">
          <h3><AdminIcon name="shield" size={16}/>{t('Source checklist', 'قائمة مراجعة المصدر')}</h3>
          <button type="button" className={'admin-link editor-source-check '+(validSource ? 'done' : '')} onClick={() => focusField('official_url')}><AdminIcon name={validSource ? 'check' : 'alert'} size={15}/>{t('Valid HTTPS URL format', 'صيغة رابط HTTPS صحيحة')}</button>
          <button type="button" className={'admin-link editor-source-check '+(draft.source_entry_id ? 'done' : '')} onClick={() => focusField('source_entry_id')}><AdminIcon name={draft.source_entry_id ? 'check' : 'alert'} size={15}/>{t('Linked source record', 'ربط المصدر بالسجل')}</button>
          <button type="button" className={'admin-link editor-source-check '+(confirmed ? 'done' : '')} onClick={() => focusField('verified')}><AdminIcon name={confirmed ? 'check' : 'alert'} size={15}/>{t('Manually reviewed', 'مراجعة يدوية مؤكدة')}</button>
        </div>
        <div className="editor-missing editor-quick-actions"><h3><AdminIcon name="spark" size={16}/>{t('Quick actions', 'إجراءات سريعة')}</h3>
          {validSource && <a className="admin-link" href={draft.official_url} target="_blank" rel="noopener noreferrer"><AdminIcon name="external" size={15}/>{t('Open official source', 'فتح المصدر الرسمي')}</a>}
          <button type="button" className="admin-link" disabled={busy} onClick={clearDraft}><AdminIcon name="trash" size={15}/>{editing ? t('Restore saved version', 'استعادة النسخة المحفوظة') : t('Clear form', 'مسح النموذج')}</button></div>
      </aside>
    </div>

    <dialog ref={preview} className="admin-card editor-preview" aria-labelledby={formID + '-preview'}>
      <div className="editor-assistant-title"><h2 id={formID + '-preview'}>{t('Opportunity preview', 'معاينة الفرصة')}</h2>
        <button type="button" className="admin-button secondary" onClick={() => preview.current.close()}>{t('Close', 'إغلاق')}</button></div>
      <span className="tag">{cat(draft.category)}</span>
      <h3>{draft.title || t('Untitled opportunity', 'فرصة بدون عنوان')}</h3>
      <p>{[draft.organization, draft.country].filter(Boolean).join(' · ')}</p>
      <p>{draft.summary}</p>
      {draft.eligibility && <><h4>{t('Eligibility and requirements', 'الشروط والمتطلبات')}</h4><p>{draft.eligibility}</p></>}
      {draft.deadline_at && <p>{t('Deadline', 'الموعد النهائي')} · {date(draft.deadline_at)}</p>}
      {validSource && <a href={draft.official_url} target="_blank" rel="noreferrer">{t('Official source', 'المصدر الرسمي')}</a>}
    </dialog>
  </div>;
}

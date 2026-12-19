'use client';

import {useEffect, useRef, useState} from 'react';
import {AdminIcon} from './admin-icon';
import {notificationRequest} from '../lib/notifications-client.mjs';
import {GlassSelect} from './glass-menu';

const TITLE_MAX = 100;
const BODY_MAX = 500; // enforced by the forsa-notifications edge function
const categories = {system: ['System', 'النظام'], opportunity: ['Opportunities', 'الفرص'], application: ['Applications', 'التقديمات'], marketing: ['Marketing', 'العروض']};
const segments = [
  ['ios', 'iPhone / iPad', 'iPhone / iPad'], ['android', 'Android', 'Android'], ['desktop', 'Desktop', 'الكمبيوتر'],
  ['installed_mobile', 'Installed mobile app', 'التطبيق المثبت على الموبايل'], ['users', 'Several user IDs', 'مجموعة مستخدمين'],
  ['country', 'Country', 'الدولة'], ['major', 'Major', 'التخصص'], ['education', 'Education level', 'المستوى التعليمي'],
  ['interest', 'Opportunity interest', 'الاهتمامات'], ['saved', 'Saved an opportunity', 'حفظوا فرصة محددة'], ['deadline', 'Saved deadlines in 7 days', 'فرص محفوظة تنتهي خلال 7 أيام'],
];
const statusNames = {draft: ['Draft', 'مسودة'], scheduled: ['Scheduled', 'مجدولة'], queued: ['Queued', 'في الطابور'], completed: ['Completed', 'مكتملة'], canceled: ['Canceled', 'ملغاة'], expired: ['Expired', 'منتهية']};
const initialDraft = {title_en: '', title_ar: '', body_en: '', body_ar: '', destination: '/workspace/notifications', category: 'system', audience_kind: 'all', audience_value: '', priority: 'normal', scheduled_at: '', expires_at: ''};
const num = (v, ar) => v == null ? '—' : new Intl.NumberFormat(ar ? 'ar-EG-u-nu-latn' : 'en-US').format(Number(v));

function Segmented({value, onChange, options, label}) {
  return <div className="nc-segmented" role="radiogroup" aria-label={label}>{options.map(([key, text, icon]) =>
    <button type="button" role="radio" aria-checked={value === key} key={key} className={value === key ? 'active' : ''} onClick={() => onChange(key)}>{icon && <AdminIcon name={icon} size={15}/>}{text}</button>)}</div>;
}

function Counted({label, value, max, multiline, dir, onChange, placeholder}) {
  const Field = multiline ? 'textarea' : 'input';
  return <label className="nc-field">{label}<Field required rows={multiline ? 3 : undefined} maxLength={max} dir={dir} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)}/><small dir="ltr">{value.length} / {max}</small></label>;
}

export default function NotificationCenter({db, user, t, ar}) {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(initialDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('content');
  const [device, setDevice] = useState('iphone');
  const [previewLang, setPreviewLang] = useState(ar ? 'ar' : 'en');
  const [previewTheme, setPreviewTheme] = useState('dark');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [templateKey, setTemplateKey] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [search, setSearch] = useState('');
  const [clock, setClock] = useState('');
  const requestKey = useRef(null);
  const form = useRef(null);
  const sections = {content: useRef(null), audience: useRef(null), schedule: useRef(null)};

  const load = async () => setData(await notificationRequest(db, 'admin-summary'));
  useEffect(() => {setBusy(true); load().catch(e => setError(e.message)).finally(() => setBusy(false));}, [user?.id]);
  useEffect(() => {const tick = () => setClock(new Intl.DateTimeFormat('en-GB', {hour: 'numeric', minute: '2-digit'}).format(new Date())); tick(); const id = setInterval(tick, 30000); return () => clearInterval(id);}, []);
  useEffect(() => {if (!templatesOpen) return; const key = e => {if (e.key === 'Escape') setTemplatesOpen(false);}; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);}, [templatesOpen]);

  async function run(fn) {setBusy(true); setError(''); setNotice(''); try {await fn(); await load();} catch (e) {setError(e.message);} finally {setBusy(false);}}
  function patch(key, value) {setDraft(old => ({...old, [key]: value})); requestKey.current = null;}
  function applyTemplate(id) {
    setTemplateId(id);
    const x = data?.templates?.find(v => v.id === id);
    if (x) {setDraft(v => ({...v, title_en: x.title_en, title_ar: x.title_ar, body_en: x.body_en, body_ar: x.body_ar, category: x.category})); requestKey.current = null;}
  }
  function payload(kind, own = false) {
    const target = own ? user.id : draft.audience_kind === 'users' ? draft.audience_value.split(/[\s,]+/).filter(Boolean) : draft.audience_value;
    return {...draft, audience_kind: own ? 'user' : draft.audience_kind, audience_value: target, request_key: requestKey.current || (requestKey.current = crypto.randomUUID()),
      status: kind === 'draft' ? 'draft' : 'scheduled', scheduled_at: kind === 'schedule' && draft.scheduled_at ? new Date(draft.scheduled_at).toISOString() : undefined,
      expires_at: draft.expires_at ? new Date(draft.expires_at).toISOString() : undefined};
  }
  const audienceText = (kind, value) => {
    if (kind === 'all') return t('All opted-in users', 'كل المستخدمين الموافقين');
    if (kind === 'user') return t('Specific user', 'مستخدم محدد');
    const seg = segments.find(([k]) => k === kind);
    const label = seg ? t(seg[1], seg[2]) : kind;
    const v = Array.isArray(value) ? num(value.length, ar) + ' ' + t('users', 'مستخدمين') : typeof value === 'string' && value && !/^[0-9a-f-]{36}$/i.test(value) ? value : '';
    return v ? label + ' · ' + v : label;
  };
  function create(kind, own = false) {
    if (!form.current.reportValidity()) return;
    if (kind !== 'draft' && !data?.configured) return;
    if (kind === 'schedule' && !draft.scheduled_at) {setError(t('Choose a send time first.', 'حدد موعد الإرسال أولًا.')); setTab('schedule'); return;}
    if (kind !== 'draft' && !window.confirm(own ? t('Queue a test for your own opted-in devices?', 'إرسال اختبار إلى أجهزتك المشتركة فقط؟') : t('Queue this campaign for: ', 'إرسال هذه الحملة إلى: ') + audienceText(draft.audience_kind, draft.audience_value) + '؟')) return;
    run(async () => {
      const result = await notificationRequest(db, 'create-campaign', payload(kind, own));
      requestKey.current = null;
      setNotice(result.status === 'draft' ? t('Draft saved.', 'تم حفظ المسودة.') : t('Campaign queued for processing.', 'تم تسجيل الحملة للمعالجة.'));
      if (own) setNotice(t('Test queued for your own devices only.', 'تم تسجيل اختبار لأجهزتك فقط.'));
      else if (kind === 'now') {
        try {const worker = await notificationRequest(db, 'worker'); setNotice(t('Worker processed ', 'عالج العامل ') + num(worker.claimed, ar) + t(' device requests.', ' طلبات أجهزة.'));}
        catch (e) {setError(t('Campaign saved, but the worker could not run: ', 'تم حفظ الحملة، وتعذر تشغيل العامل: ') + e.message);}
      }
    });
  }
  function jump(key) {setTab(key); sections[key].current?.scrollIntoView({behavior: 'smooth', block: 'start'}); sections[key].current?.querySelector('input,select,textarea,button')?.focus({preventScroll: true});}

  const m = data?.metrics || {};
  const campaigns = data?.campaigns || [];
  const ready = data?.configured === true;
  const sent = campaigns.filter(c => ['queued', 'completed'].includes(c.status));
  const waiting = t('Waiting for service activation', 'بانتظار تفعيل الخدمة');
  const value = v => !data ? '…' : v == null ? '—' : num(v, ar);
  const kpis = [
    ['download', t('Detected installs', 'عمليات التثبيت المكتشفة'), value(m.detected_installs), t('Estimated from installed app sessions', 'تقديرية من جلسات التطبيق المثبت')],
    ['users', t('Opted-in users', 'المستخدمون الموافقون'), value(m.opted_in_users), t('Users who allowed push notifications', 'سمحوا باستقبال الإشعارات')],
    ['phone', t('Active devices', 'الأجهزة النشطة'), value(m.valid_devices), data ? `iOS ${num(m.ios, ar)} · Android ${num(m.android, ar)} · ${t('Desktop', 'كمبيوتر')} ${num(m.desktop, ar)}` : ''],
    ['send', t('Campaigns sent', 'الحملات المرسلة'), value(data ? sent.length : null), data ? t('Accepted ', 'مقبول ') + num(m.accepted, ar) + ' · ' + t('Failed ', 'فشل ') + num(m.failed, ar) + ' · ' + t('Opens ', 'فتح ') + num(m.clicks, ar) : ''],
  ];
  const shown = campaigns.filter(c => !search.trim() || [c.title_en, c.title_ar, c.audience_kind, c.status].some(v => String(v || '').toLowerCase().includes(search.trim().toLowerCase())));
  const date = v => v ? new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(v)) : '—';
  const previewTitle = draft['title_' + previewLang] || (previewLang === 'ar' ? 'عنوان الإشعار' : 'Notification title');
  const previewBody = draft['body_' + previewLang] || (previewLang === 'ar' ? 'محتوى الإشعار سيظهر هنا' : 'Your notification message will appear here.');
  const audienceMode = draft.audience_kind === 'all' ? 'all' : draft.audience_kind === 'user' ? 'user' : 'segment';
  const needsValue = ['user', 'users', 'country', 'major', 'education', 'interest', 'saved'].includes(draft.audience_kind);

  return <div className="admin-page rc-page nc-page">
    <div className="rc-head">
      <div className="rc-head-copy"><span className="rc-head-icon"><AdminIcon name="bell" size={26}/></span><div>
        <nav className="rc-breadcrumb" aria-label={t('Breadcrumb', 'مسار التنقل')}><AdminIcon name="bell" size={13}/><span>{t('Support & messaging', 'التواصل والدعم')}</span><AdminIcon name="chevron" size={11}/><strong>{t('Notifications', 'الإشعارات')}</strong></nav>
        <h1>{t('Notification center', 'مركز الإشعارات')}</h1>
        <p>{t('Manage notification campaigns, follow delivery results and templates.', 'إدارة حملات الإشعارات ومتابعة نتائج الإرسال والقوالب.')}</p></div></div>
      <div className="rc-head-actions"><button type="button" className="rc-btn" onClick={() => setTemplatesOpen(true)}><AdminIcon name="folder" size={16}/>{t('Saved templates', 'القوالب المحفوظة')}{data?.templates && <b className="nc-count">{num(data.templates.length, ar)}</b>}</button></div>
    </div>

    {data && !ready && <div className="nc-banner danger" role="alert"><AdminIcon name="alert" size={20}/><span>{t('Push service is not available yet — Web Push (VAPID) keys must be configured before campaigns can be sent. Drafts and metrics still work.', 'خدمة الإشعارات غير متاحة حاليًا — يلزم إعداد مفاتيح خدمة Push (VAPID) قبل إرسال الحملات. المسودات والإحصائيات تعمل بشكل طبيعي.')}</span></div>}
    {data && ready && !data.workerSecretConfigured && <div className="nc-banner warning" role="status"><AdminIcon name="clock" size={20}/><span>{t('The scheduled worker secret is missing, so scheduled campaigns will not be processed automatically.', 'مفتاح العامل المجدول غير مهيأ، لذلك لن تتم معالجة الحملات المجدولة تلقائيًا.')}</span></div>}
    {error && <div className="admin-notice danger" role="alert">{error}</div>}
    {notice && <div className="admin-notice success" role="status">{notice}</div>}

    <div className="rc-kpis">{kpis.map(([icon, label, v, detail]) => <article className="rc-kpi" key={label}><div><small>{label}</small><strong>{v}</strong><em>{data && !ready ? waiting : detail}</em></div><span className="rc-icon"><AdminIcon name={icon} size={22}/></span></article>)}</div>

    <div className="nc-layout">
      <form ref={form} className="rc-card nc-compose" onSubmit={e => {e.preventDefault(); create('draft');}}>
        <h2>{t('Create notification', 'إنشاء إشعار')}</h2>
        <div className="nc-tabs" role="tablist">{[['content', t('Content', 'المحتوى'), 'file'], ['audience', t('Audience & delivery', 'الجمهور والإرسال'), 'users'], ['schedule', t('Schedule', 'الجدولة'), 'calendar']].map(([key, label, icon]) =>
          <button type="button" role="tab" aria-selected={tab === key} key={key} className={tab === key ? 'active' : ''} onClick={() => jump(key)}><AdminIcon name={icon} size={16}/>{label}</button>)}</div>

        <div ref={sections.content} className="nc-grid">
          <label className="nc-field wide">{t('Choose a template', 'اختر قالبًا')}<GlassSelect value={templateId} onChange={e => applyTemplate(e.target.value)}><option value="">{t('Choose from saved templates…', 'اختر من القوالب المحفوظة…')}</option>{data?.templates?.map(x => <option key={x.id} value={x.id}>{t(x.title_en, x.title_ar)}</option>)}</GlassSelect></label>
          <Counted label={t('Arabic title', 'العنوان بالعربية')} value={draft.title_ar} max={TITLE_MAX} dir="rtl" placeholder="اكتب عنوان الإشعار بالعربية…" onChange={v => patch('title_ar', v)}/>
          <Counted label={t('English title', 'العنوان بالإنجليزية')} value={draft.title_en} max={TITLE_MAX} dir="ltr" placeholder="Notification title in English…" onChange={v => patch('title_en', v)}/>
          <Counted multiline label={t('Arabic message', 'المحتوى بالعربية')} value={draft.body_ar} max={BODY_MAX} dir="rtl" placeholder="اكتب محتوى الإشعار بالعربية…" onChange={v => patch('body_ar', v)}/>
          <Counted multiline label={t('English message', 'المحتوى بالإنجليزية')} value={draft.body_en} max={BODY_MAX} dir="ltr" placeholder="Notification message in English…" onChange={v => patch('body_en', v)}/>
          <label className="nc-field">{t('Category', 'التصنيف')}<GlassSelect value={draft.category} onChange={e => patch('category', e.target.value)}>{Object.entries(categories).map(([k, [en, a]]) => <option key={k} value={k}>{t(en, a)}</option>)}</GlassSelect></label>
          <label className="nc-field">{t('Priority', 'الأولوية')}<GlassSelect value={draft.priority} onChange={e => patch('priority', e.target.value)}>{[['low', t('Low', 'منخفضة')], ['normal', t('Normal', 'عادية')], ['high', t('High', 'عالية')]].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</GlassSelect></label>
        </div>

        <div ref={sections.audience} className="nc-subsection">
          <h3><AdminIcon name="users" size={17}/>{t('Audience & schedule', 'الجمهور والجدولة')}</h3>
          <Segmented label={t('Audience', 'الجمهور')} value={audienceMode} onChange={mode => {setDraft(v => ({...v, audience_kind: mode === 'all' ? 'all' : mode === 'user' ? 'user' : 'ios', audience_value: ''})); requestKey.current = null;}}
            options={[['all', t('All users', 'كل المستخدمين'), 'users'], ['user', t('Specific user', 'مستخدم محدد'), 'user'], ['segment', t('Custom segment', 'شريحة مخصصة'), 'filter']]}/>
          <div className="nc-grid four">
            {audienceMode === 'segment' && <label className="nc-field">{t('Segment', 'الشريحة')}<GlassSelect value={draft.audience_kind} onChange={e => {setDraft(v => ({...v, audience_kind: e.target.value, audience_value: ''})); requestKey.current = null;}}>{segments.map(([k, en, a]) => <option key={k} value={k}>{t(en, a)}</option>)}</GlassSelect></label>}
            {needsValue && <label className="nc-field">{draft.audience_kind === 'user' ? t('User ID', 'معرّف المستخدم') : draft.audience_kind === 'users' ? t('User IDs (comma separated)', 'معرّفات المستخدمين (مفصولة بفاصلة)') : draft.audience_kind === 'saved' ? t('Opportunity ID', 'معرّف الفرصة') : t('Target value', 'القيمة المستهدفة')}
              {draft.audience_kind === 'interest' ? <GlassSelect required value={draft.audience_value} onChange={e => patch('audience_value', e.target.value)}><option value="">—</option>{['scholarship', 'internship', 'job', 'course', 'program', 'competition'].map(x => <option key={x}>{x}</option>)}</GlassSelect>
                : <input required dir="ltr" value={draft.audience_value} maxLength={3800} placeholder={['user', 'users', 'saved'].includes(draft.audience_kind) ? 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx' : ''} onChange={e => patch('audience_value', e.target.value)}/>}</label>}
            <label className="nc-field">{t('Internal destination path', 'مسار الواجهة الداخلي')}<input required dir="ltr" value={draft.destination} maxLength={512} onChange={e => patch('destination', e.target.value)}/></label>
            <div ref={sections.schedule} className="nc-schedule">
              <label className="nc-field">{t('Expiry (optional)', 'انتهاء الصلاحية (اختياري)')}<input type="datetime-local" value={draft.expires_at} onChange={e => patch('expires_at', e.target.value)}/></label>
              <label className="nc-field">{t('Local send time', 'موعد الإرسال المحلي')}<input type="datetime-local" value={draft.scheduled_at} onChange={e => patch('scheduled_at', e.target.value)}/></label>
            </div>
          </div>
        </div>

        <div className="nc-actions">
          <button className="rc-btn nc-draft" disabled={busy || !data}><AdminIcon name="save" size={16}/>{t('Save as draft', 'حفظ كمسودة')}</button>
          <button type="button" className="rc-btn" disabled={busy || !ready} onClick={() => create('now')}><AdminIcon name="send" size={16}/>{t('Send now', 'إرسال الآن')}</button>
          <button type="button" className="rc-btn" disabled={busy || !ready || !data?.workerSecretConfigured} onClick={() => create('schedule')}><AdminIcon name="calendar" size={16}/>{t('Schedule', 'جدولة الإرسال')}</button>
          <button type="button" className="rc-btn" disabled={busy || !ready} onClick={() => {if (!draft.title_en || !draft.title_ar || !draft.body_en || !draft.body_ar) {setError(t('Fill in both languages first.', 'أدخل المحتوى باللغتين أولًا.')); return;} create('now', true);}}><AdminIcon name="user" size={16}/>{t('Send test', 'إرسال اختبار')}</button>
          {data && !ready && <small className="nc-actions-note"><AdminIcon name="alert" size={15}/>{t('Sending is disabled until the push service is configured.', 'جميع خيارات الإرسال معطلة حاليًا بسبب عدم تفعيل خدمة الإشعارات.')}</small>}
        </div>
      </form>

      <section className="rc-card nc-preview">
        <h2>{t('Notification preview', 'معاينة الإشعار')}</h2>
        <div className="nc-preview-controls">
          <span>{t('Device', 'الجهاز')}</span><Segmented label={t('Device', 'الجهاز')} value={device} onChange={setDevice} options={[['iphone', 'iPhone'], ['android', 'Android'], ['desktop', t('Desktop', 'كمبيوتر')]]}/>
          <span>{t('Language', 'اللغة')}</span><Segmented label={t('Language', 'اللغة')} value={previewLang} onChange={setPreviewLang} options={[['ar', 'العربية Ar'], ['en', 'English EN']]}/>
          <span>{t('Appearance', 'المظهر')}</span><Segmented label={t('Appearance', 'المظهر')} value={previewTheme} onChange={setPreviewTheme} options={[['light', t('Light', 'فاتح')], ['dark', t('Dark', 'داكن')]]}/>
        </div>
        <div className={'nc-device ' + device + ' ' + previewTheme}>
          <div className="nc-status-bar" dir="ltr"><b>{clock}</b>{device !== 'desktop' && <span className="nc-island"/>}<i/></div>
          <div className="nc-push" dir={previewLang === 'ar' ? 'rtl' : 'ltr'}><img src="/pwa/icon-dark-192.png" alt=""/><div><span><strong>{previewTitle}</strong><small>{previewLang === 'ar' ? 'الآن' : 'now'}</small></span><p>{previewBody}</p></div></div>
        </div>
        <small className="nc-preview-note"><AdminIcon name="alert" size={14}/>{t('The preview changes with the selected device, language and appearance. Real OS layout may differ and the text can be visible on the lock screen.', 'تتغير المعاينة حسب الجهاز واللغة والمظهر المختار. قد يختلف العرض الفعلي حسب النظام، وقد يظهر النص على شاشة القفل.')}</small>
      </section>
    </div>

    <section className="rc-card nc-history">
      <div className="nc-history-head"><h2><AdminIcon name="list" size={18}/>{t('Campaign history', 'سجل الحملات')}</h2>
        <div><label className="rc-search small"><AdminIcon name="search" size={15}/><input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('Search campaigns…', 'ابحث في الحملات…')} aria-label={t('Search campaigns', 'ابحث في الحملات')}/></label>
          <button type="button" className="rc-btn small" disabled={busy} onClick={() => run(async () => {})}><AdminIcon name="refresh" size={15}/>{t('Refresh', 'تحديث')}</button>
          {ready && <button type="button" className="rc-btn small" disabled={busy} onClick={() => run(async () => {const r = await notificationRequest(db, 'worker'); setNotice(t('Processed ', 'تمت معالجة ') + num(r.claimed, ar) + t(' requests', ' طلبات'));})}><AdminIcon name="activity" size={15}/>{t('Process due queue', 'معالجة الطابور المستحق')}</button>}</div></div>
      <div className="rc-table-scroll"><table className="rc-table nc-table"><thead><tr><th>{t('Campaign', 'الحملة')}</th><th>{t('Audience', 'الجمهور')}</th><th>{t('Send time', 'موعد الإرسال')}</th><th>{t('Status', 'الحالة')}</th><th>{t('Results', 'النتائج')}</th><th/></tr></thead>
        <tbody>{shown.length ? shown.map(c => <tr key={c.id}>
          <td className="rc-subject"><strong>{t(c.title_en, c.title_ar)}</strong><small>{t(...(categories[c.category] || [c.category, c.category]))}</small></td>
          <td>{audienceText(c.audience_kind, c.audience_value)}</td>
          <td>{date(c.scheduled_at)}</td>
          <td><span className={'nc-status ' + c.status}>{t(...(statusNames[c.status] || [c.status, c.status]))}</span></td>
          <td className="nc-results"><span title={t('Device requests', 'طلبات الأجهزة')}>{num(c.recipients, ar)}</span><span className="ok" title={t('Accepted by provider', 'قبلها مزود الخدمة')}><AdminIcon name="check" size={13}/> {num(c.accepted, ar)}</span><span className="bad" title={t('Failed', 'فشل')}><AdminIcon name="close" size={13}/> {num(c.failed, ar)}</span><span title={t('Unknown delivery', 'غير مؤكد')}><AdminIcon name="help" size={13}/> {num(c.uncertain, ar)}</span><span title={t('Opens', 'مرات الفتح')}><AdminIcon name="external" size={13}/> {num(c.clicks, ar)}</span></td>
          <td className="nc-row-actions">{['draft', 'scheduled', 'queued'].includes(c.status) && <button type="button" className="rc-btn small" disabled={busy} onClick={() => {if (window.confirm(t('Cancel campaign?', 'إلغاء الحملة؟'))) run(async () => {await notificationRequest(db, 'cancel-campaign', {id: c.id});});}}>{t('Cancel', 'إلغاء')}</button>}
            {c.status === 'draft' && <button type="button" className="rc-btn small" disabled={busy || !ready} onClick={() => {if (window.confirm(t('Queue this draft?', 'إرسال هذه المسودة للطابور؟'))) run(async () => {await notificationRequest(db, 'queue-draft', {id: c.id}); await notificationRequest(db, 'worker');});}}>{t('Send draft', 'إرسال المسودة')}</button>}
            {c.failed > 0 && <button type="button" className="rc-btn small" disabled={busy || !ready} onClick={() => run(async () => {await notificationRequest(db, 'retry-campaign', {id: c.id});})}>{t('Retry failures', 'إعادة محاولة الفشل')}</button>}</td>
        </tr>) : <tr><td colSpan={6}><div className="rc-empty"><AdminIcon name="bell" size={30}/><strong>{!data ? t('Loading campaigns…', 'جارٍ تحميل الحملات…') : campaigns.length ? t('No matching campaigns', 'لا توجد حملات مطابقة') : t('No campaigns yet', 'لا توجد حملات بعد')}</strong>{data && !campaigns.length && <span>{t('Campaigns you create will appear here.', 'ستظهر هنا الحملات التي تقوم بإنشائها.')}</span>}</div></td></tr>}</tbody></table></div>
      <p className="rc-footnote">{t('Install counts are estimates. A provider accepting a push request does not confirm the notification appeared on the device. History shows the latest 30 campaigns.', 'إحصائيات التثبيت تقديرية، وقبول خدمة Push للطلب لا يثبت ظهور التنبيه على الجهاز. يعرض السجل آخر 30 حملة.')}</p>
    </section>

    {templatesOpen && <div className="overlay" onClick={() => setTemplatesOpen(false)}><div className="rc-dialog" role="dialog" aria-modal="true" aria-label={t('Saved templates', 'القوالب المحفوظة')} onClick={e => e.stopPropagation()}>
      <div className="rc-dialog-head"><div><h2>{t('Saved templates', 'القوالب المحفوظة')}</h2><small>{t('Apply a template to the editor, or save the current content as a template.', 'طبّق قالبًا على المحرر، أو احفظ المحتوى الحالي كقالب.')}</small></div><button type="button" className="rc-more" onClick={() => setTemplatesOpen(false)} aria-label={t('Close', 'إغلاق')}><AdminIcon name="close" size={16}/></button></div>
      {data?.templates?.length ? <ul className="nc-template-list">{data.templates.map(x => <li key={x.id}><div><strong>{t(x.title_en, x.title_ar)}</strong><small dir="ltr">{x.template_key} · {t(...(categories[x.category] || [x.category, x.category]))}</small></div><button type="button" className="rc-btn small" onClick={() => {applyTemplate(x.id); setTemplatesOpen(false); jump('content');}}>{t('Use', 'استخدام')}</button></li>)}</ul> : <div className="rc-empty small">{t('No saved templates yet.', 'لا توجد قوالب محفوظة بعد.')}</div>}
      <div className="nc-template-save"><label className="nc-field">{t('Save current content as', 'حفظ المحتوى الحالي باسم')}<input dir="ltr" value={templateKey} maxLength={60} pattern="[a-z0-9-]+" placeholder="deadline-reminder" onChange={e => setTemplateKey(e.target.value.toLowerCase())}/></label>
        <button type="button" className="rc-btn primary" disabled={busy || !/^[a-z0-9-]+$/.test(templateKey) || !draft.title_en || !draft.title_ar || !draft.body_en || !draft.body_ar} onClick={() => run(async () => {await notificationRequest(db, 'save-template', {...draft, template_key: templateKey}); setNotice(t('Template saved.', 'تم حفظ القالب.')); setTemplateKey('');})}>{t('Save template', 'حفظ القالب')}</button></div>
    </div></div>}
  </div>;
}

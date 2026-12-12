'use client';

import {useEffect, useMemo, useState} from 'react';
import {AdminIcon, activityActionLabel, TrendChart} from './admin-console';

const number = (value, ar) => value == null ? '—' : new Intl.NumberFormat(ar ? 'ar-EG-u-nu-latn' : 'en-US').format(Number(value));
const statusNames = {
  active: ['Published', 'منشورة'], draft: ['Draft', 'مسودة'], pending_review: ['Pending review', 'قيد المراجعة'],
  changes_requested: ['Changes requested', 'مطلوب تعديل'], rejected: ['Rejected', 'مرفوضة'],
  suspended: ['Suspended', 'موقوفة'], expired: ['Expired', 'منتهية'], archived: ['Archived', 'مؤرشفة'],
};
const applicationNames = {
  interested: ['Interested', 'مهتم'], preparing: ['Preparing', 'قيد التحضير'], applied: ['Applied', 'تم التقديم'], interview: ['Interview', 'مقابلة'],
  accepted: ['Accepted', 'مقبول'], rejected: ['Rejected', 'مرفوض'], withdrawn: ['Withdrawn', 'منسحب'],
};
// Opportunity locations are free text; show a flag only when the name maps to a known country.
const countryCodes = {
  egypt: 'EG', 'مصر': 'EG', 'saudi arabia': 'SA', 'السعودية': 'SA', 'المملكة العربية السعودية': 'SA', ksa: 'SA', uae: 'AE', 'united arab emirates': 'AE', 'الإمارات': 'AE', 'الامارات': 'AE',
  jordan: 'JO', 'الأردن': 'JO', 'الاردن': 'JO', morocco: 'MA', 'المغرب': 'MA', qatar: 'QA', 'قطر': 'QA', kuwait: 'KW', 'الكويت': 'KW', oman: 'OM', 'عمان': 'OM', 'عُمان': 'OM',
  bahrain: 'BH', 'البحرين': 'BH', tunisia: 'TN', 'تونس': 'TN', algeria: 'DZ', 'الجزائر': 'DZ', iraq: 'IQ', 'العراق': 'IQ', lebanon: 'LB', 'لبنان': 'LB', turkey: 'TR', 'تركيا': 'TR',
  'united states': 'US', usa: 'US', 'الولايات المتحدة': 'US', 'united kingdom': 'GB', uk: 'GB', 'المملكة المتحدة': 'GB', 'بريطانيا': 'GB', canada: 'CA', 'كندا': 'CA', germany: 'DE', 'ألمانيا': 'DE', 'المانيا': 'DE',
  france: 'FR', 'فرنسا': 'FR', australia: 'AU', 'أستراليا': 'AU', 'استراليا': 'AU', netherlands: 'NL', 'هولندا': 'NL', japan: 'JP', 'اليابان': 'JP', china: 'CN', 'الصين': 'CN', 'south korea': 'KR', 'كوريا الجنوبية': 'KR',
};
function flagFor(label) {
  const parts = String(label || '').toLowerCase().split(/[،,\-|/]/).map(part => part.trim()).reverse();
  const code = parts.map(part => countryCodes[part]).find(Boolean);
  return code ? String.fromCodePoint(...[...code].map(char => 127397 + char.charCodeAt(0))) : null;
}
const statusColors = ['#8c45f5', '#b889fa', '#cbaff5', '#6e4aa7', '#52416f', '#8d5bba', '#d4b4f5', '#49345f'];

function Metric({icon, label, value, detail, loading, change}) {
  return <article className="analytics-metric"><span className="analytics-icon"><AdminIcon name={icon} size={20}/></span>
    <div><small>{label}</small><strong dir="auto">{loading ? '…' : value}</strong>{change ? <em className="analytics-change"><b className={change.value > 0 ? 'up' : change.value < 0 ? 'down' : ''} dir="ltr">{change.value > 0 ? '↑ +' : change.value < 0 ? '↓ ' : ''}{change.text}</b>{change.label}</em> : <em>{detail}</em>}</div></article>;
}

function eventIcon(action = '') {
  const value = String(action);
  if (/user|profile|registration/.test(value)) return 'user';
  if (/notification|campaign/.test(value)) return 'bell';
  if (/report|feedback/.test(value)) return 'headset';
  if (/opportunit/.test(value)) return 'briefcase';
  if (/role|permission|admin/.test(value)) return 'shield';
  return 'history';
}

function SectionTitle({icon, title, description}) {
  return <div className="analytics-section-title"><span className="analytics-icon"><AdminIcon name={icon} size={18}/></span>
    <div><h2>{title}</h2><p>{description}</p></div></div>;
}

export default function AnalyticsDashboard({db, user, t, ar, go, canAccess}) {
  const [period, setPeriod] = useState('30');
  const [extended, setExtended] = useState(null);
  const yearDays = Math.max(7, Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000) + 1);
  const days = period === 'year' ? yearDays : Number(period);
  const [data, setData] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [series, setSeries] = useState(['users', 'applications', 'opportunities']);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    Promise.all([db.rpc('forsa_admin_dashboard', {p_days: Math.min(days, 90)}), db.rpc('forsa_admin_activity', {p_limit: 8}), db.rpc('forsa_admin_analytics', {p_days: days})])
      .then(([dashboard, log, analytics]) => {
        if (!live) return;
        // forsa_admin_analytics ships in a later migration; fall back to the dashboard data until it exists.
        setExtended(analytics?.error ? {missing: true} : analytics?.data || {missing: true});
        if (dashboard.error) {setError(dashboard.error.message); setData(null);} else setData(dashboard.data);
        setActivity(log.error ? {error: true, rows: []} : {rows: log.data || []});
      }).catch(err => {if (live) {setError(err?.message || t('Could not load analytics.', 'تعذّر تحميل التحليلات.')); setData(null); setActivity({error: true, rows: []});}})
      .finally(() => {if (live) setLoading(false);});
    return () => {live = false;};
  }, [db, user?.id, days]);

  const metrics = data?.metrics || {};
  const notifications = data?.notifications || {};
  const hasExtended = Boolean(extended && !extended.missing);
  const daily = (hasExtended ? extended.daily : data?.daily) || [];
  const statuses = data?.opportunities_by_status || [];
  const applications = data?.application_statuses || [];
  const totalStatuses = statuses.reduce((sum, row) => sum + Number(row.count || 0), 0);
  const totalApplications = applications.reduce((sum, row) => sum + Number(row.count || 0), 0);
  const statusCount = keys => applications.filter(row => keys.includes(row.label)).reduce((sum, row) => sum + Number(row.count || 0), 0);
  const funnel = [
    ['tracked', t('Tracked opportunity', 'تتبّع الفرصة'), totalApplications],
    ['preparing', t('Started preparing', 'بدء التحضير'), statusCount(['preparing', 'applied', 'interview', 'accepted', 'rejected'])],
    ['applied', t('Application submitted', 'إكمال التقديم'), statusCount(['applied', 'interview', 'accepted', 'rejected'])],
    ['accepted', t('Accepted', 'القبول'), statusCount(['accepted'])],
  ];
  const hasTrend = daily.some(row => ['users', 'applications', 'opportunities'].some(key => Number(row[key]) > 0));
  const donut = useMemo(() => {
    if (!totalStatuses) return '';
    let start = 0;
    return 'conic-gradient(' + statuses.map((row, index) => {
      const end = start + Number(row.count || 0) / totalStatuses * 100;
      const slice = `${statusColors[index % statusColors.length]} ${start}% ${end}%`;
      start = end;
      return slice;
    }).join(',') + ')';
  }, [statuses, totalStatuses]);
  const date = value => value ? new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(value)) : '—';
  const periods = [['30', t('Last 30 days', 'آخر 30 يومًا')], ['90', t('Last 3 months', 'آخر 3 أشهر')], ['182', t('Last 6 months', 'آخر 6 أشهر')], ['year', t('This year', 'هذا العام')]];
  const periodLabel = periods.find(([key]) => key === period)?.[1] || '';
  const percent = (current, base) => base > 0 ? Math.round((Number(current) - Number(base)) / Number(base) * 1000) / 10 : null;
  const changeOf = (value, label) => value == null ? null : {value, text: Math.abs(value).toLocaleString('en-US') + '%', label};
  const sinceStart = key => {const row = extended?.since_start?.[key]; return row ? percent(row.current, row.start) : null;};
  const vsPrevious = key => {const row = extended?.period_activity?.[key]; return row ? percent(row.current, row.previous) : null;};
  const usersBefore = metrics.users_total != null && metrics.users_new != null ? Number(metrics.users_total) - Number(metrics.users_new) : null;
  const usersGrowth = hasExtended ? sinceStart('users_total') : usersBefore > 0 ? Math.round(Number(metrics.users_new) / usersBefore * 1000) / 10 : null;
  const startLabel = t(' vs. start of period', ' مقارنة ببداية الفترة');
  const usersNew = hasExtended ? extended.period_activity?.users_new?.current : metrics.users_new;
  const usersNewChange = hasExtended ? vsPrevious('users_new') : null;
  const countries = hasExtended ? extended.user_countries || [] : data?.countries || [];
  const rangeStart = daily[0]?.date || new Date(Date.now() - (days - 1) * 86400000).toISOString();
  const rangeEnd = daily[daily.length - 1]?.date || new Date().toISOString();
  const rangeDate = value => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(value));
  const rangeLabel = rangeDate(rangeStart) + ' – ' + rangeDate(rangeEnd);
  const kpis = [
    ['users', t('Total users', 'إجمالي المستخدمين'), number(metrics.users_total, ar), t('All registered accounts', 'كل الحسابات المسجلة'), changeOf(usersGrowth, startLabel)],
    ['check', t('Email confirmed users', 'المستخدمون مؤكدو البريد'), metrics.users_total == null || metrics.users_unverified == null ? '—' : number(Number(metrics.users_total) - Number(metrics.users_unverified), ar), t('From authentication records', 'من سجلات التحقق'), changeOf(sinceStart('users_verified'), startLabel)],
    ['briefcase', t('Active opportunities', 'الفرص النشطة'), number(metrics.opportunities_active, ar), t('Published, verified and unexpired', 'منشورة وموثقة وغير منتهية')],
    ['bookmark', t('Saved opportunities', 'الفرص المحفوظة'), number(metrics.saved_total, ar), t('All saved records', 'إجمالي عمليات الحفظ'), changeOf(sinceStart('saved_total'), startLabel)],
    ['send', t('Provider accepted notifications', 'إشعارات قبلها المزوّد'), number(notifications.accepted, ar), t('All time · delivery is not guaranteed', 'إجمالي · القبول لا يؤكد الوصول'), changeOf(sinceStart('notifications_accepted'), startLabel)],
  ];
  const insights = [
    [t('New users', 'مستخدمون جدد'), t('Registered during ', 'سُجلوا خلال ') + periodLabel + (usersNewChange != null ? ' · ' + (usersNewChange >= 0 ? '+' : '') + usersNewChange.toLocaleString('en-US') + '% ' + t('vs. the previous period', 'مقارنة بالفترة السابقة') : ''), number(usersNew, ar), 'trend', usersNewChange != null && usersNewChange < 0 ? 'warning' : 'positive'],
    [t('Pending review', 'فرص تنتظر المراجعة'), t('Current queue, not a period total', 'قائمة حالية وليست إجمالي الفترة'), number(metrics.opportunities_pending, ar), 'users', 'violet'],
    [t('Failed notification attempts', 'محاولات إشعار فاشلة'), t('Current recorded attempts', 'محاولات مسجّلة حاليًا'), number(metrics.notification_failed, ar), 'alert', 'warning'],
  ];
  const seriesLabels = {users: t('New users', 'المستخدمون الجدد'), applications: t('Application updates', 'تحديثات التقديم'), opportunities: t('New opportunities', 'الفرص المضافة')};

  return <div className="admin-page admin-analytics-page">
    <div className="analytics-toolbar"><div className="analytics-title"><span className="analytics-icon"><AdminIcon name="bars" size={22}/></span><div><nav className="analytics-breadcrumb" aria-label={t('Breadcrumb', 'مسار التنقل')}><button type="button" onClick={() => go('admin')}><AdminIcon name="grid" size={13}/>{t('Dashboard & insights', 'لوحة المتابعة')}</button><AdminIcon name="chevron" size={11}/><strong>{t('Analytics', 'التحليلات')}</strong></nav><h1>{t('Platform analytics', 'تحليلات المنصة')}</h1><p>{t('A complete view of platform performance, users and opportunities from live FORSA records.', 'نظرة شاملة على أداء المنصة، المستخدمين، والفرص عبر مؤشرات من سجلات فرصة الفعلية.')}</p></div></div>
      <div className="analytics-controls"><div className="analytics-periods" role="group" aria-label={t('Reporting period', 'الفترة الزمنية')}>{periods.map(([key,label]) => {const locked = (key === '182' || key === 'year') && extended?.missing; return <button type="button" key={key} className={period === key ? 'active' : ''} aria-pressed={period === key} disabled={locked} title={locked ? t('Requires the analytics database update', 'يتطلب تحديث قاعدة بيانات التحليلات') : undefined} onClick={() => setPeriod(key)}>{label}</button>})}</div>
        <span className="analytics-period-label" title={periodLabel}><AdminIcon name="calendar" size={16}/><span dir="auto">{rangeLabel}</span><AdminIcon name="chevron-down" size={14}/></span><button type="button" className="analytics-filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(value => !value)}><AdminIcon name="filter" size={15}/>{t('Advanced filters', 'فلاتر متقدمة')}</button></div></div>
    {showFilters && <div className="analytics-filter-panel"><strong>{t('Activity series', 'سلاسل النشاط')}</strong>{Object.entries(seriesLabels).map(([key,label]) => <label key={key}><input type="checkbox" checked={series.includes(key)} onChange={() => setSeries(current => current.includes(key) ? current.length > 1 ? current.filter(item => item !== key) : current : [...current,key])}/>{label}</label>)}</div>}
    {error && <div className="admin-notice danger" role="alert">{error}</div>}
    <div className="analytics-kpis">{kpis.map(([icon,label,value,detail,change]) => <Metric key={label} {...{icon,label,value,detail,loading,change}}/>)}</div>
    <div className="analytics-top-grid"><section className="analytics-card analytics-insights"><SectionTitle icon="bell" title={t('Insights and alerts', 'رؤى وتنبيهات')} description={t('Directly calculated from available records', 'مستخرجة مباشرة من السجلات المتاحة')}/><div className="analytics-insight-list">{insights.map(([title,description,value,icon,tone]) => <div key={title}><span className={'analytics-icon tone-' + tone}><AdminIcon name={icon} size={17}/></span><span><strong>{title}: <bdi>{loading ? '…' : value}</bdi></strong><small>{description}</small></span></div>)}</div></section>
      <section className="analytics-card analytics-trend"><SectionTitle icon="chart" title={t('Platform activity over time', 'نشاط المنصة عبر الزمن')} description={t('Daily new users, opportunity records and application updates', 'المستخدمون الجدد والفرص وتحديثات التقديم يوميًا')}/>{loading ? <div className="analytics-empty">{t('Loading analytics…', 'جارٍ تحميل التحليلات…')}</div> : hasTrend ? <TrendChart rows={daily} ar={ar} series={series} smooth height={210}/> : <div className="analytics-empty"><AdminIcon name="chart" size={28}/>{t('No recorded activity in this period.', 'لا يوجد نشاط مسجّل خلال هذه الفترة.')}</div>}</section></div>
    <div className="analytics-breakdown-grid"><section className="analytics-card analytics-countries"><SectionTitle icon="globe" title={hasExtended ? t('Top countries by users', 'أعلى الدول حسب عدد المستخدمين') : t('Top opportunity locations', 'أبرز مواقع الفرص')} description={hasExtended ? t('Country saved in user profiles', 'حسب الدولة المسجلة في ملفات المستخدمين') : t('Locations stored on opportunity records', 'المواقع المسجلة في الفرص، وليست دول المستخدمين')}/>{countries.length ? <div className="analytics-country-list">{countries.slice(0,5).map(row => <div key={row.label}><span>{flagFor(row.label) ? <em className="analytics-flag" aria-hidden="true">{flagFor(row.label)}</em> : <em className="analytics-flag" aria-hidden="true"><AdminIcon name="globe" size={13}/></em>}{row.label || '—'}</span><i><b style={{width: (Number(row.count || 0) / Math.max(1,...countries.map(item => Number(item.count || 0))) * 100) + '%'}}/></i><strong>{number(row.count,ar)}</strong></div>)}</div> : <div className="analytics-empty">{hasExtended ? t('No user countries recorded yet.', 'لا توجد دول مسجّلة في ملفات المستخدمين بعد.') : t('No opportunity locations recorded.', 'لا توجد مواقع فرص مسجّلة.')}</div>}</section>
      <section className="analytics-card analytics-statuses"><SectionTitle icon="layers" title={t('Opportunity status distribution', 'توزيع حالة الفرص')} description={t('Current records by status', 'حالات سجلات الفرص الحالية')}/>{<div className="analytics-donut-layout"><div className={'analytics-donut' + (totalStatuses ? '' : ' is-empty')} style={totalStatuses ? {background:donut} : undefined}><div><strong>{number(totalStatuses,ar)}</strong><small>{t('total records', 'إجمالي السجلات')}</small></div></div><ul>{(totalStatuses ? statuses : ['active','pending_review','draft','expired'].map(label => ({label, count: 0}))).map((row,index) => <li key={row.label}><i style={{background:statusColors[index % statusColors.length]}}/><span>{t(...(statusNames[row.label] || [row.label,row.label]))}</span><strong>{number(row.count,ar)} <small>({totalStatuses ? Math.round(Number(row.count || 0) / totalStatuses * 100) : 0}%)</small></strong></li>)}</ul></div>}{!totalStatuses && <p className="analytics-zero-note">{t('No opportunities recorded yet.', 'لا توجد فرص مسجّلة بعد.')}</p>}</section>
      <section className="analytics-card analytics-funnel"><SectionTitle icon="filter" title={t('Application stages', 'مراحل التقديم على الفرص')} description={t('Applications that reached each stage, derived from each tracked application\'s current status', 'التقديمات التي وصلت لكل مرحلة، محسوبة من الحالة الحالية لكل تقديم متابَع')}/>{<div className="analytics-funnel-visual">{funnel.map(([key, label, count], index) => <div key={key} className="analytics-funnel-stage"><span className="analytics-funnel-copy"><i className={'tone-'+index}/><span><strong>{label}</strong><small dir="ltr">{number(count, ar)} ({funnel[0][2] ? Math.round(count / funnel[0][2] * 1000) / 10 : 0}%)</small></span></span><span className="analytics-funnel-shape" style={{'--w': (100 - index * 14) + '%', '--tone': ['#9b6bff', '#7f56e6', '#6a45c8', '#553aa6'][index]}}><b>{number(count, ar)}</b></span></div>)}</div>}{!totalApplications && <p className="analytics-zero-note">{t('No applications tracked yet.', 'لا توجد تقديمات متابعة بعد.')}</p>}</section></div>
    <section className="analytics-card analytics-activity"><div className="analytics-activity-head"><SectionTitle icon="clock" title={t('Recent platform activity', 'أحدث أنشطة المنصة')} description={t('Recorded administrative actions', 'إجراءات الإدارة المسجّلة فعليًا')}/>{canAccess?.('admin-audit') && <button type="button" onClick={() => go('admin-audit')}>{t('View all', 'عرض الكل')} <AdminIcon name="external" size={14}/></button>}</div>{activity?.error ? <div className="analytics-empty">{t('Activity is unavailable for this account.', 'سجل الأنشطة غير متاح لهذا الحساب.')}</div> : activity?.rows?.length ? <div className="admin-table-scroll"><table><thead><tr><th>{t('Event', 'الحدث')}</th><th>{t('Details', 'التفاصيل')}</th><th>{t('Actor', 'المستخدم / الجهة')}</th><th>{t('Date and time', 'التاريخ والوقت')}</th></tr></thead><tbody>{activity.rows.slice(0,5).map(row => <tr key={row.id}><td><span className="analytics-event-badge"><AdminIcon name={eventIcon(row.action)} size={13}/>{activityActionLabel(row.action,ar)}</span></td><td>{row.details?.title || row.entity_type || '—'}</td><td>{row.actor_email || t('System or unavailable', 'النظام أو غير متاح')}</td><td>{date(row.created_at)}</td></tr>)}</tbody></table></div> : <div className="analytics-empty">{loading ? t('Loading activity…', 'جارٍ تحميل الأنشطة…') : t('No administrative actions recorded yet.', 'لا توجد إجراءات إدارية مسجّلة بعد.')}</div>}</section>
    <p className="analytics-source-note">{t('Source: FORSA admin analytics and audit database functions. Card changes compare each total with its value at the start of the selected period.', 'المصدر: دوال تحليلات الإدارة وسجل التدقيق في قاعدة بيانات فرصة. نسب التغيّر في البطاقات تقارن كل إجمالي بقيمته في بداية الفترة المختارة.')}{data?.generated_at && ' · ' + t('Updated', 'آخر تحديث') + ': ' + date(data.generated_at)}</p>
  </div>;
}

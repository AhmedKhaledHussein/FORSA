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
  const [days, setDays] = useState(30);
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
    Promise.all([db.rpc('forsa_admin_dashboard', {p_days: days}), db.rpc('forsa_admin_activity', {p_limit: 8})])
      .then(([dashboard, log]) => {
        if (!live) return;
        if (dashboard.error) {setError(dashboard.error.message); setData(null);} else setData(dashboard.data);
        setActivity(log.error ? {error: true, rows: []} : {rows: log.data || []});
      }).catch(err => {if (live) {setError(err?.message || t('Could not load analytics.', 'تعذّر تحميل التحليلات.')); setData(null); setActivity({error: true, rows: []});}})
      .finally(() => {if (live) setLoading(false);});
    return () => {live = false;};
  }, [db, user?.id, days]);

  const metrics = data?.metrics || {};
  const notifications = data?.notifications || {};
  const daily = data?.daily || [];
  const statuses = data?.opportunities_by_status || [];
  const applications = data?.application_statuses || [];
  const countries = data?.countries || [];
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
  const periodLabel = days === 7 ? t('Last 7 days', 'آخر 7 أيام') : days === 90 ? t('Last 3 months', 'آخر 3 أشهر') : t('Last 30 days', 'آخر 30 يومًا');
  const usersBefore = metrics.users_total != null && metrics.users_new != null ? Number(metrics.users_total) - Number(metrics.users_new) : null;
  const usersGrowth = usersBefore > 0 ? Math.round(Number(metrics.users_new) / usersBefore * 1000) / 10 : null;
  const rangeStart = daily[0]?.date || new Date(Date.now() - (days - 1) * 86400000).toISOString();
  const rangeEnd = daily[daily.length - 1]?.date || new Date().toISOString();
  const rangeDate = value => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(value));
  const rangeLabel = rangeDate(rangeStart) + ' – ' + rangeDate(rangeEnd);
  const kpis = [
    ['users', t('Total users', 'إجمالي المستخدمين'), number(metrics.users_total, ar), t('All registered accounts', 'كل الحسابات المسجلة'), usersGrowth == null ? null : {value: usersGrowth, text: usersGrowth.toLocaleString('en-US') + '%', label: t(' since the start of the period', ' منذ بداية الفترة')}],
    ['shield', t('Email confirmed users', 'المستخدمون مؤكدو البريد'), metrics.users_total == null || metrics.users_unverified == null ? '—' : number(Number(metrics.users_total) - Number(metrics.users_unverified), ar), t('From authentication records', 'من سجلات التحقق')],
    ['briefcase', t('Active opportunities', 'الفرص النشطة'), number(metrics.opportunities_active, ar), t('Published, verified and unexpired', 'منشورة وموثقة وغير منتهية')],
    ['book', t('Saved opportunities', 'الفرص المحفوظة'), number(metrics.saved_total, ar), t('All saved records', 'إجمالي عمليات الحفظ')],
    ['bell', t('Provider accepted notifications', 'إشعارات قبلها المزوّد'), number(notifications.accepted, ar), t('All time · delivery is not guaranteed', 'إجمالي · القبول لا يؤكد الوصول')],
  ];
  const insights = [
    [t('New users', 'مستخدمون جدد'), t('Registered during ', 'سُجلوا خلال ') + periodLabel + (usersGrowth != null ? t(' · +', ' · +') + usersGrowth.toLocaleString('en-US') + '% ' + t('of the starting total', 'من إجمالي بداية الفترة') : ''), number(metrics.users_new, ar), 'trend', 'positive'],
    [t('Pending review', 'فرص تنتظر المراجعة'), t('Current queue, not a period total', 'قائمة حالية وليست إجمالي الفترة'), number(metrics.opportunities_pending, ar), 'users', 'violet'],
    [t('Failed notification attempts', 'محاولات إشعار فاشلة'), t('Current recorded attempts', 'محاولات مسجّلة حاليًا'), number(metrics.notification_failed, ar), 'alert', 'warning'],
  ];
  const seriesLabels = {users: t('New users', 'المستخدمون الجدد'), applications: t('Application updates', 'تحديثات التقديم'), opportunities: t('New opportunities', 'الفرص المضافة')};

  return <div className="admin-page admin-analytics-page">
    <div className="analytics-toolbar"><div className="analytics-title"><span className="analytics-icon"><AdminIcon name="chart" size={22}/></span><div><nav className="analytics-breadcrumb" aria-label={t('Breadcrumb', 'مسار التنقل')}><button type="button" onClick={() => go('admin')}><AdminIcon name="grid" size={13}/>{t('Dashboard & insights', 'لوحة المتابعة')}</button><AdminIcon name="chevron" size={11}/><strong>{t('Analytics', 'التحليلات')}</strong></nav><h1>{t('Platform analytics', 'تحليلات المنصة')}</h1><p>{t('A complete view of platform performance, users and opportunities from live FORSA records.', 'نظرة شاملة على أداء المنصة، المستخدمين، والفرص عبر مؤشرات من سجلات فرصة الفعلية.')}</p></div></div>
      <div className="analytics-controls"><div className="analytics-periods" role="group" aria-label={t('Reporting period', 'الفترة الزمنية')}>{[[7,t('Last 7 days', 'آخر 7 أيام')],[30,t('Last 30 days', 'آخر 30 يومًا')],[90,t('Last 3 months', 'آخر 3 أشهر')]].map(([value,label]) => <button type="button" key={value} className={days === value ? 'active' : ''} aria-pressed={days === value} onClick={() => setDays(value)}>{label}</button>)}</div>
        <span className="analytics-period-label" title={periodLabel}><AdminIcon name="calendar" size={16}/><span dir="auto">{rangeLabel}</span></span><button type="button" className="analytics-filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(value => !value)}><AdminIcon name="filter" size={15}/>{t('Advanced filters', 'فلاتر متقدمة')}</button></div></div>
    {showFilters && <div className="analytics-filter-panel"><strong>{t('Activity series', 'سلاسل النشاط')}</strong>{Object.entries(seriesLabels).map(([key,label]) => <label key={key}><input type="checkbox" checked={series.includes(key)} onChange={() => setSeries(current => current.includes(key) ? current.length > 1 ? current.filter(item => item !== key) : current : [...current,key])}/>{label}</label>)}</div>}
    {error && <div className="admin-notice danger" role="alert">{error}</div>}
    <div className="analytics-kpis">{kpis.map(([icon,label,value,detail,change]) => <Metric key={label} {...{icon,label,value,detail,loading,change}}/>)}</div>
    <div className="analytics-top-grid"><section className="analytics-card analytics-insights"><SectionTitle icon="bell" title={t('Insights and alerts', 'رؤى وتنبيهات')} description={t('Directly calculated from available records', 'مستخرجة مباشرة من السجلات المتاحة')}/><div className="analytics-insight-list">{insights.map(([title,description,value,icon,tone]) => <div key={title}><span className={'analytics-icon tone-' + tone}><AdminIcon name={icon} size={17}/></span><span><strong>{title}</strong><small>{description}</small></span><b>{loading ? '…' : value}</b></div>)}</div></section>
      <section className="analytics-card analytics-trend"><SectionTitle icon="chart" title={t('Platform activity over time', 'نشاط المنصة عبر الزمن')} description={t('Daily new users, opportunity records and application updates', 'المستخدمون الجدد والفرص وتحديثات التقديم يوميًا')}/>{loading ? <div className="analytics-empty">{t('Loading analytics…', 'جارٍ تحميل التحليلات…')}</div> : hasTrend ? <TrendChart rows={daily} ar={ar} series={series} smooth height={210}/> : <div className="analytics-empty"><AdminIcon name="chart" size={28}/>{t('No recorded activity in this period.', 'لا يوجد نشاط مسجّل خلال هذه الفترة.')}</div>}</section></div>
    <div className="analytics-breakdown-grid"><section className="analytics-card analytics-countries"><SectionTitle icon="globe" title={t('Top opportunity locations', 'أبرز مواقع الفرص')} description={t('Locations stored on opportunity records', 'المواقع المسجلة في الفرص، وليست دول المستخدمين')}/>{countries.length ? <div className="analytics-country-list">{countries.slice(0,5).map(row => <div key={row.label}><span>{flagFor(row.label) ? <em className="analytics-flag" aria-hidden="true">{flagFor(row.label)}</em> : <em className="analytics-flag" aria-hidden="true"><AdminIcon name="globe" size={13}/></em>}{row.label || '—'}</span><i><b style={{width: (Number(row.count || 0) / Math.max(1,...countries.map(item => Number(item.count || 0))) * 100) + '%'}}/></i><strong>{number(row.count,ar)}</strong></div>)}</div> : <div className="analytics-empty">{t('No opportunity locations recorded.', 'لا توجد مواقع فرص مسجّلة.')}</div>}</section>
      <section className="analytics-card analytics-statuses"><SectionTitle icon="database" title={t('Opportunity status distribution', 'توزيع حالة الفرص')} description={t('Current records by status', 'حالات سجلات الفرص الحالية')}/>{totalStatuses ? <div className="analytics-donut-layout"><div className="analytics-donut" style={{background:donut}}><div><strong>{number(totalStatuses,ar)}</strong><small>{t('total records', 'إجمالي السجلات')}</small></div></div><ul>{statuses.map((row,index) => <li key={row.label}><i style={{background:statusColors[index % statusColors.length]}}/><span>{t(...(statusNames[row.label] || [row.label,row.label]))}</span><strong>{number(row.count,ar)} <small>({Math.round(Number(row.count || 0) / totalStatuses * 100)}%)</small></strong></li>)}</ul></div> : <div className="analytics-empty">{t('No opportunities recorded yet.', 'لا توجد فرص مسجّلة بعد.')}</div>}</section>
      <section className="analytics-card analytics-funnel"><SectionTitle icon="filter" title={t('Application stages', 'مراحل التقديم على الفرص')} description={t('Applications that reached each stage, derived from each tracked application\'s current status', 'التقديمات التي وصلت لكل مرحلة، محسوبة من الحالة الحالية لكل تقديم متابَع')}/>{totalApplications ? <div className="analytics-funnel-visual">{funnel.map(([key, label, count], index) => <div key={key} className="analytics-funnel-stage"><span className="analytics-funnel-copy"><i className={'tone-'+index}/><span><strong>{label}</strong><small dir="ltr">{number(count, ar)} ({funnel[0][2] ? Math.round(count / funnel[0][2] * 1000) / 10 : 0}%)</small></span></span><span className="analytics-funnel-shape" style={{'--w': (100 - index * 14) + '%', '--tone': ['#9b6bff', '#7f56e6', '#6a45c8', '#553aa6'][index]}}><b>{number(count, ar)}</b></span></div>)}</div> : <div className="analytics-empty">{t('No applications tracked yet.', 'لا توجد تقديمات متابعة بعد.')}</div>}</section></div>
    <section className="analytics-card analytics-activity"><div className="analytics-activity-head"><SectionTitle icon="history" title={t('Recent platform activity', 'أحدث أنشطة المنصة')} description={t('Recorded administrative actions', 'إجراءات الإدارة المسجّلة فعليًا')}/>{canAccess?.('admin-audit') && <button type="button" onClick={() => go('admin-audit')}>{t('View all', 'عرض الكل')} <AdminIcon name="external" size={14}/></button>}</div>{activity?.error ? <div className="analytics-empty">{t('Activity is unavailable for this account.', 'سجل الأنشطة غير متاح لهذا الحساب.')}</div> : activity?.rows?.length ? <div className="admin-table-scroll"><table><thead><tr><th>{t('Event', 'الحدث')}</th><th>{t('Details', 'التفاصيل')}</th><th>{t('Actor', 'المستخدم / الجهة')}</th><th>{t('Date and time', 'التاريخ والوقت')}</th></tr></thead><tbody>{activity.rows.slice(0,5).map(row => <tr key={row.id}><td><span className="analytics-event-badge"><AdminIcon name={eventIcon(row.action)} size={13}/>{activityActionLabel(row.action,ar)}</span></td><td>{row.details?.title || row.entity_type || '—'}</td><td>{row.actor_email || t('System or unavailable', 'النظام أو غير متاح')}</td><td>{date(row.created_at)}</td></tr>)}</tbody></table></div> : <div className="analytics-empty">{loading ? t('Loading activity…', 'جارٍ تحميل الأنشطة…') : t('No administrative actions recorded yet.', 'لا توجد إجراءات إدارية مسجّلة بعد.')}</div>}</section>
    <p className="analytics-source-note">{t('Source: FORSA admin dashboard and audit database functions. Totals are all-time unless marked as a selected-period metric. Previous-period growth is not shown because this endpoint does not provide comparable historical totals.', 'المصدر: دوال لوحة الإدارة وسجل التدقيق في قاعدة بيانات فرصة. الأعداد إجمالية ما لم يُذكر أنها تخص الفترة المختارة. لا تُعرض نسب نمو مقارنة لأن المصدر الحالي لا يوفّر إجماليات الفترات السابقة.')}{data?.generated_at && ' · ' + t('Updated', 'آخر تحديث') + ': ' + date(data.generated_at)}</p>
  </div>;
}

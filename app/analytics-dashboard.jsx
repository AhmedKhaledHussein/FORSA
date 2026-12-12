'use client';

import {useEffect, useMemo, useState} from 'react';
import {AdminIcon, activityActionLabel, TrendChart} from './admin-console';

const number = (value, ar) => value == null ? '—' : new Intl.NumberFormat(ar ? 'ar-EG-u-nu-latn' : 'en-US').format(Number(value));
const statusNames = {
  active: ['Published', 'منشورة'], draft: ['Draft', 'مسودة'], pending_review: ['Pending review', 'قيد المراجعة'],
  changes_requested: ['Changes requested', 'مطلوب تعديل'], rejected: ['Rejected', 'مرفوضة'],
  suspended: ['Suspended', 'موقوفة'], expired: ['Expired', 'منتهية'], archived: ['Archived', 'مؤرشفة'],
};
const statusColors = ['#8c45f5', '#b889fa', '#cbaff5', '#6e4aa7', '#52416f', '#8d5bba', '#d4b4f5', '#49345f'];

function Metric({icon, label, value, detail, loading}) {
  return <article className="analytics-metric"><span className="analytics-icon"><AdminIcon name={icon} size={20}/></span>
    <div><small>{label}</small><strong dir="auto">{loading ? '…' : value}</strong><em>{detail}</em></div></article>;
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
  const periodLabel = days === 7 ? t('Last 7 days', 'آخر 7 أيام') : days === 90 ? t('Last 90 days', 'آخر 90 يومًا') : t('Last 30 days', 'آخر 30 يومًا');
  const kpis = [
    ['users', t('Total users', 'إجمالي المستخدمين'), number(metrics.users_total, ar), t('All registered accounts', 'كل الحسابات المسجلة')],
    ['shield', t('Email confirmed users', 'المستخدمون مؤكدو البريد'), metrics.users_total == null || metrics.users_unverified == null ? '—' : number(Number(metrics.users_total) - Number(metrics.users_unverified), ar), t('From authentication records', 'من سجلات التحقق')],
    ['briefcase', t('Active opportunities', 'الفرص النشطة'), number(metrics.opportunities_active, ar), t('Published, verified and unexpired', 'منشورة وموثقة وغير منتهية')],
    ['book', t('Saved opportunities', 'الفرص المحفوظة'), number(metrics.saved_total, ar), t('All saved records', 'إجمالي عمليات الحفظ')],
    ['bell', t('Provider accepted notifications', 'إشعارات قبلها المزوّد'), number(notifications.accepted, ar), t('All time · delivery is not guaranteed', 'إجمالي · القبول لا يؤكد الوصول')],
  ];
  const insights = [
    [t('New users', 'مستخدمون جدد'), t('Registered during ', 'سُجلوا خلال ') + periodLabel, number(metrics.users_new, ar), 'users'],
    [t('Pending review', 'فرص تنتظر المراجعة'), t('Current queue, not a period total', 'قائمة حالية وليست إجمالي الفترة'), number(metrics.opportunities_pending, ar), 'review'],
    [t('Failed notification attempts', 'محاولات إشعار فاشلة'), t('Current recorded attempts', 'محاولات مسجّلة حاليًا'), number(metrics.notification_failed, ar), 'alert'],
  ];
  const seriesLabels = {users: t('New users', 'المستخدمون الجدد'), applications: t('Application updates', 'تحديثات التقديم'), opportunities: t('New opportunities', 'الفرص المضافة')};

  return <div className="admin-page admin-analytics-page">
    <div className="analytics-toolbar"><div className="analytics-title"><span className="analytics-icon"><AdminIcon name="chart" size={22}/></span><div><h1>{t('Platform analytics', 'تحليلات المنصة')}</h1><p>{t('Live counts from FORSA records, with the scope of each metric shown.', 'مؤشرات من سجلات فرصة الفعلية، مع توضيح نطاق كل رقم.')}</p></div></div>
      <div className="analytics-controls"><div className="analytics-periods" role="group" aria-label={t('Reporting period', 'الفترة الزمنية')}>{[[7,t('7 days', '7 أيام')],[30,t('30 days', '30 يومًا')],[90,t('90 days', '90 يومًا')]].map(([value,label]) => <button type="button" key={value} className={days === value ? 'active' : ''} aria-pressed={days === value} onClick={() => setDays(value)}>{label}</button>)}</div>
        <span className="analytics-period-label"><AdminIcon name="calendar" size={16}/>{periodLabel}</span><button type="button" className="analytics-filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(value => !value)}><AdminIcon name="filter" size={15}/>{t('Advanced filters', 'فلاتر متقدمة')}</button></div></div>
    {showFilters && <div className="analytics-filter-panel"><strong>{t('Activity series', 'سلاسل النشاط')}</strong>{Object.entries(seriesLabels).map(([key,label]) => <label key={key}><input type="checkbox" checked={series.includes(key)} onChange={() => setSeries(current => current.includes(key) ? current.length > 1 ? current.filter(item => item !== key) : current : [...current,key])}/>{label}</label>)}</div>}
    {error && <div className="admin-notice danger" role="alert">{error}</div>}
    <div className="analytics-kpis">{kpis.map(([icon,label,value,detail]) => <Metric key={label} {...{icon,label,value,detail,loading}}/>)}</div>
    <div className="analytics-top-grid"><section className="analytics-card analytics-insights"><SectionTitle icon="bell" title={t('Insights and alerts', 'رؤى وتنبيهات')} description={t('Directly calculated from available records', 'مستخرجة مباشرة من السجلات المتاحة')}/><div className="analytics-insight-list">{insights.map(([title,description,value,icon]) => <div key={title}><span className="analytics-icon"><AdminIcon name={icon} size={17}/></span><span><strong>{title}</strong><small>{description}</small></span><b>{loading ? '…' : value}</b></div>)}</div></section>
      <section className="analytics-card analytics-trend"><SectionTitle icon="chart" title={t('Platform activity over time', 'نشاط المنصة عبر الزمن')} description={t('Daily new users, opportunity records and application updates', 'المستخدمون الجدد والفرص وتحديثات التقديم يوميًا')}/>{loading ? <div className="analytics-empty">{t('Loading analytics…', 'جارٍ تحميل التحليلات…')}</div> : hasTrend ? <TrendChart rows={daily} ar={ar} series={series}/> : <div className="analytics-empty"><AdminIcon name="chart" size={28}/>{t('No recorded activity in this period.', 'لا يوجد نشاط مسجّل خلال هذه الفترة.')}</div>}</section></div>
    <div className="analytics-breakdown-grid"><section className="analytics-card analytics-countries"><SectionTitle icon="globe" title={t('Top opportunity locations', 'أبرز مواقع الفرص')} description={t('Locations stored on opportunity records', 'المواقع المسجلة في الفرص، وليست دول المستخدمين')}/>{countries.length ? <div className="analytics-country-list">{countries.slice(0,5).map(row => <div key={row.label}><span>{row.label || '—'}</span><i><b style={{width: (Number(row.count || 0) / Math.max(1,...countries.map(item => Number(item.count || 0))) * 100) + '%'}}/></i><strong>{number(row.count,ar)}</strong></div>)}</div> : <div className="analytics-empty">{t('No opportunity locations recorded.', 'لا توجد مواقع فرص مسجّلة.')}</div>}</section>
      <section className="analytics-card analytics-statuses"><SectionTitle icon="database" title={t('Opportunity status distribution', 'توزيع حالة الفرص')} description={t('Current records by status', 'حالات سجلات الفرص الحالية')}/>{totalStatuses ? <div className="analytics-donut-layout"><div className="analytics-donut" style={{background:donut}}><div><strong>{number(totalStatuses,ar)}</strong><small>{t('total records', 'إجمالي السجلات')}</small></div></div><ul>{statuses.map((row,index) => <li key={row.label}><i style={{background:statusColors[index % statusColors.length]}}/><span>{t(...(statusNames[row.label] || [row.label,row.label]))}</span><strong>{number(row.count,ar)} <small>({Math.round(Number(row.count || 0) / totalStatuses * 100)}%)</small></strong></li>)}</ul></div> : <div className="analytics-empty">{t('No opportunities recorded yet.', 'لا توجد فرص مسجّلة بعد.')}</div>}</section>
      <section className="analytics-card analytics-funnel"><SectionTitle icon="filter" title={t('Tracked application statuses', 'حالات التقديمات المتابعة')} description={t('Independent current statuses, not conversion stages', 'حالات مستقلة حاليًا وليست مراحل تحويل')}/>{totalApplications ? <div className="analytics-funnel-list">{applications.slice(0,5).map((row,index) => <div key={row.label} style={{'--bar-width':(Number(row.count || 0)/Math.max(1,...applications.map(item=>Number(item.count||0)))*100)+'%'}}><span>{row.label}</span><b>{number(row.count,ar)}</b><i className={'tone-'+index}/></div>)}</div> : <div className="analytics-empty">{t('No applications tracked yet.', 'لا توجد تقديمات متابعة بعد.')}</div>}</section></div>
    <section className="analytics-card analytics-activity"><div className="analytics-activity-head"><SectionTitle icon="history" title={t('Recent platform activity', 'أحدث أنشطة المنصة')} description={t('Recorded administrative actions', 'إجراءات الإدارة المسجّلة فعليًا')}/>{canAccess?.('admin-audit') && <button type="button" onClick={() => go('admin-audit')}>{t('View all', 'عرض الكل')} <AdminIcon name="external" size={14}/></button>}</div>{activity?.error ? <div className="analytics-empty">{t('Activity is unavailable for this account.', 'سجل الأنشطة غير متاح لهذا الحساب.')}</div> : activity?.rows?.length ? <div className="admin-table-scroll"><table><thead><tr><th>{t('Event', 'الحدث')}</th><th>{t('Details', 'التفاصيل')}</th><th>{t('Actor', 'المستخدم / الجهة')}</th><th>{t('Date and time', 'التاريخ والوقت')}</th></tr></thead><tbody>{activity.rows.slice(0,5).map(row => <tr key={row.id}><td><span>{activityActionLabel(row.action,ar)}</span></td><td>{row.details?.title || row.entity_type || '—'}</td><td>{row.actor_email || t('System or unavailable', 'النظام أو غير متاح')}</td><td>{date(row.created_at)}</td></tr>)}</tbody></table></div> : <div className="analytics-empty">{loading ? t('Loading activity…', 'جارٍ تحميل الأنشطة…') : t('No administrative actions recorded yet.', 'لا توجد إجراءات إدارية مسجّلة بعد.')}</div>}</section>
    <p className="analytics-source-note">{t('Source: FORSA admin dashboard and audit database functions. Totals are all-time unless marked as a selected-period metric. Previous-period growth is not shown because this endpoint does not provide comparable historical totals.', 'المصدر: دوال لوحة الإدارة وسجل التدقيق في قاعدة بيانات فرصة. الأعداد إجمالية ما لم يُذكر أنها تخص الفترة المختارة. لا تُعرض نسب نمو مقارنة لأن المصدر الحالي لا يوفّر إجماليات الفترات السابقة.')}{data?.generated_at && ' · ' + t('Updated', 'آخر تحديث') + ': ' + date(data.generated_at)}</p>
  </div>;
}

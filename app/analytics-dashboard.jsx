'use client';

import {useEffect, useMemo, useState} from 'react';
import Image from 'next/image';
import {AdminIcon, activityActionLabel, TrendChart} from './admin-console';

const number = (value, ar) => value == null ? '—' : new Intl.NumberFormat(ar ? 'ar-EG-u-nu-latn' : 'en-US').format(Number(value));
const statusNames = {
  active: ['Published', 'منشورة'], draft: ['Draft', 'مسودة'], pending_review: ['Pending review', 'قيد المراجعة'],
  changes_requested: ['Changes requested', 'مطلوب تعديل'], rejected: ['Rejected', 'مرفوضة'],
  suspended: ['Suspended', 'موقوفة'], expired: ['Expired', 'منتهية'], archived: ['Archived', 'مؤرشفة'],
  interested: ['Interested', 'مهتم'], preparing: ['Preparing', 'قيد التجهيز'], applied: ['Applied', 'تم التقديم'],
  interview: ['Interview', 'مقابلة'], accepted: ['Accepted', 'مقبول'], withdrawn: ['Withdrawn', 'منسحب'],
};
const statusColors = ['#8c45f5', '#b889fa', '#cbaff5', '#6e4aa7', '#d4a34e', '#677cff', '#2b9b7c', '#a45a91'];
const countryFlags = {
  'مصر':'eg','egypt':'eg','السعودية':'sa','saudi arabia':'sa','المملكة العربية السعودية':'sa',
  'الإمارات':'ae','united arab emirates':'ae','الأردن':'jo','jordan':'jo','المغرب':'ma','morocco':'ma',
  'الكويت':'kw','kuwait':'kw','قطر':'qa','qatar':'qa','البحرين':'bh','bahrain':'bh',
  'عمان':'om','oman':'om','الولايات المتحدة':'us','united states':'us','المملكة المتحدة':'gb','united kingdom':'gb',
  'كندا':'ca','canada':'ca','ألمانيا':'de','germany':'de','فرنسا':'fr','france':'fr',
};
const flagAssets = {eg:'eg',sa:'sa',ae:'ae',jo:'jo',ma:'ma'};

function Metric({icon, label, value, detail, loading, growth, t}) {
  return <article className="analytics-metric">
    <span className="analytics-icon"><AdminIcon name={icon} size={20}/></span>
    <div>
      <small>{label}</small><strong dir="auto">{loading ? '…' : value}</strong><em>{detail}</em>
      {growth && <span className={'analytics-growth ' + growth.tone}>
        <b aria-hidden="true">{growth.direction === 'up' ? '↑' : growth.direction === 'down' ? '↓' : '•'}</b>
        {growth.label}<small>{t('vs previous period', 'مقارنة بالفترة السابقة')}</small>
      </span>}
    </div>
  </article>;
}

function SectionTitle({icon, title, description}) {
  return <div className="analytics-section-title"><span className="analytics-icon"><AdminIcon name={icon} size={18}/></span>
    <div><h2>{title}</h2><p>{description}</p></div></div>;
}

export default function AnalyticsDashboard({db, user, t, ar, go, canAccess}) {
  const [days, setDays] = useState(30);
  const [customRange, setCustomRange] = useState(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showDateRange, setShowDateRange] = useState(false);
  const [dateRangeError, setDateRangeError] = useState('');
  const [data, setData] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [series, setSeries] = useState(['users', 'applications', 'opportunities']);

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const yearDays = Math.max(1, Math.floor((todayStart - yearStart) / 86400000) + 1);
  const todayIso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  const periodOptions = [
    [30, t('Last 30 days', 'آخر 30 يومًا')], [90, t('Last 3 months', 'آخر 3 أشهر')],
    [180, t('Last 6 months', 'آخر 6 أشهر')], [yearDays, t('This year', 'هذا العام')],
  ];

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    const dashboardParams = customRange
      ? {p_days: days, p_start_date: customRange.from, p_end_date: customRange.to}
      : {p_days: days};
    Promise.all([
      db.rpc('forsa_admin_dashboard', dashboardParams),
      db.rpc('forsa_admin_activity', {p_limit: 30}),
    ]).then(([dashboard, log]) => {
      if (!live) return;
      if (dashboard.error) setError(dashboard.error.message);
      else setData(dashboard.data);
      setActivity(log.error ? {error: true, rows: []} : {rows: log.data || []});
    }).catch(err => {
      if (live) {
        setError(err?.message || t('Could not load analytics.', 'تعذّر تحميل التحليلات.'));
        setActivity({error: true, rows: []});
      }
    }).finally(() => {
      if (live) {setLoading(false);setRefreshing(false);}
    });
    return () => {live = false;};
  }, [db, user?.id, days, customRange?.from, customRange?.to, refreshKey]);

  const metrics = data?.metrics || {};
  const notifications = data?.notifications || {};
  const daily = data?.daily || [];
  const statuses = data?.opportunities_by_status || [];
  const applications = data?.application_statuses || [];
  const countries = data?.countries || [];
  const usersWithoutCountry = Math.max(0, Number(metrics.users_total || 0) - countries.reduce((total, row) => total + Number(row.count || 0), 0));
  const comparison = data?.period_comparison || {};
  const currentComparison = comparison.current || {};
  const totalStatuses = statuses.reduce((sum, row) => sum + Number(row.count || 0), 0);
  const totalApplications = applications.reduce((sum, row) => sum + Number(row.count || 0), 0);
  const hasTrend = daily.some(row => ['users', 'applications', 'opportunities'].some(key => Number(row[key]) > 0));

  const donut = useMemo(() => {
    if (!totalStatuses) return '';
    let start = 0;
    return 'conic-gradient(' + statuses.map((row, index) => {
      const end = start + Number(row.count || 0) / totalStatuses * 100;
      const slice = statusColors[index % statusColors.length] + ' ' + start + '% ' + end + '%';
      start = end;
      return slice;
    }).join(',') + ')';
  }, [statuses, totalStatuses]);

  const date = value => value ? new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(value)) : '—';
  const dateOnly = value => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).format(value);
  const rangeStart = customRange ? new Date(customRange.from + 'T00:00:00') : new Date(todayStart);
  const rangeEnd = customRange ? new Date(customRange.to + 'T00:00:00') : new Date(todayStart);
  if (!customRange) rangeStart.setDate(rangeStart.getDate() - days + 1);
  const rangeLabel = dateOnly(rangeStart) + ' — ' + dateOnly(rangeEnd);
  const periodLabel = customRange ? t('Custom date range', 'فترة مخصصة')
    : days === 30 ? t('Last 30 days', 'آخر 30 يومًا')
    : days === 90 ? t('Last 3 months', 'آخر 3 أشهر')
    : days === 180 ? t('Last 6 months', 'آخر 6 أشهر')
    : days === yearDays ? t('This year', 'هذا العام')
    : t('Selected period', 'الفترة المحددة');

  const growthFor = key => {
    if (!data?.period_comparison) return null;
    const current = Number(comparison.current?.[key] || 0);
    const previous = Number(comparison.previous?.[key] || 0);
    if (current === 0 && previous === 0) return null;
    if (previous === 0) return {label: t('New activity', 'نشاط جديد'), tone: 'positive', direction: 'up'};
    const change = ((current - previous) / previous) * 100;
    return {label: (change > 0 ? '+' : '') + change.toFixed(1) + '%', tone: change > 0 ? 'positive' : change < 0 ? 'negative' : 'neutral', direction: change > 0 ? 'up' : change < 0 ? 'down' : 'flat'};
  };

  const kpis = [
    ['users', t('Total users', 'إجمالي المستخدمين'), number(metrics.users_total, ar), t('All registered accounts', 'كل الحسابات المسجلة'), 'users'],
    ['shield', t('Verified users', 'المستخدمون الموثقون'), number(metrics.users_confirmed, ar), t('Confirmed accounts', 'الحسابات التي أكملت التحقق'), 'verified_users'],
    ['briefcase', t('Active opportunities', 'الفرص النشطة'), number(metrics.opportunities_active, ar), t('Published, verified and unexpired', 'منشورة وموثقة وغير منتهية'), 'published_opportunities'],
    ['save', t('Saved opportunities', 'الفرص المحفوظة'), number(metrics.saved_total, ar), t('Current saved records', 'إجمالي السجلات المحفوظة حاليًا'), 'saved_opportunities'],
    ['send', t('Provider accepted notifications', 'الإشعارات المقبولة من المزوّد'), number(notifications.accepted, ar), t('Acceptance does not guarantee delivery', 'قبول المزوّد لا يؤكد وصول الإشعار'), 'provider_accepted_notifications'],
  ];
  const insights = [
    [t('Active users', 'المستخدمون النشطون'), t('Signed in during ', 'سجلوا الدخول خلال ') + periodLabel, number(metrics.users_active, ar), 'activity'],
    [t('Newly verified users', 'مستخدمون جدد موثقون'), t('Accounts confirmed during this period', 'حسابات أكملت التحقق خلال الفترة'), number(currentComparison.verified_users, ar), 'shield'],
    [t('Opportunities expiring soon', 'فرص على وشك الانتهاء'), t('Deadlines within the next 7 days', 'مواعيد انتهائها خلال 7 أيام'), number(metrics.opportunities_expiring_soon, ar), 'alert'],
  ];
  const seriesLabels = {
    users: t('New users', 'المستخدمون الجدد'),
    applications: t('Application updates', 'تحديثات التقديم'),
    opportunities: t('New opportunities', 'الفرص المضافة'),
  };
  const countryFlag = label => countryFlags[String(label || '').trim().toLowerCase()] || '';
  const refresh = () => {setRefreshing(true);setRefreshKey(value => value + 1);};
  const applyDateRange = () => {
    if (!fromDate || !toDate || fromDate > toDate || toDate > todayIso) {
      setDateRangeError(t('Choose a valid date range ending today or earlier.', 'اختر فترة صحيحة تنتهي اليوم أو قبله.'));
      return;
    }
    const span = Math.round((new Date(toDate + 'T00:00:00Z') - new Date(fromDate + 'T00:00:00Z')) / 86400000) + 1;
    if (span < 1 || span > 365) {
      setDateRangeError(t('Choose a range of up to 365 days.', 'اختر فترة لا تتجاوز 365 يومًا.'));
      return;
    }
    setDateRangeError('');
    setCustomRange({from: fromDate, to: toDate});
    setDays(span);
    setShowDateRange(false);
  };
  const resetDateRange = () => {
    setCustomRange(null);setFromDate('');setToDate('');setDateRangeError('');setDays(30);setShowDateRange(false);
  };

  return <div className="admin-page admin-analytics-page">
    <div className="analytics-toolbar">
      <div className="analytics-title">
        <span className="analytics-icon"><AdminIcon name="bars" size={22}/></span>
        <div className="analytics-title-copy">
          <div className="analytics-breadcrumb"><span>{t('Analytics', 'التحليلات')}</span><AdminIcon name="chevron" size={11}/><span>{t('Dashboard', 'لوحة المتابعة')}</span></div>
          <h1>{t('Platform analytics', 'تحليلات المنصة')}</h1>
          <p>{t('A live overview of platform performance, users and opportunities.', 'نظرة شاملة على أداء المنصة والمستخدمين والفرص من البيانات الفعلية.')}</p>
        </div>
      </div>
      <div className="analytics-controls">
        <button type="button" className="analytics-period-label" aria-expanded={showDateRange} onClick={() => setShowDateRange(value => !value)}><AdminIcon name="calendar" size={15}/>{rangeLabel}</button>
        <div className="analytics-periods" role="group" aria-label={t('Reporting period', 'الفترة الزمنية')}>
          {periodOptions.map(([value, label]) => <button type="button" key={value} className={!customRange && days === value ? 'active' : ''} aria-pressed={!customRange && days === value} onClick={() => {setCustomRange(null);setDays(value);setShowDateRange(false);}}>{label}</button>)}
        </div>
        <button type="button" className="analytics-filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(value => !value)}><AdminIcon name="filter" size={15}/>{t('Advanced filters', 'فلاتر متقدمة')}</button>
      </div>
    </div>

    {showDateRange && <div className="analytics-date-range-panel">
      <label>{t('From', 'من')}<input type="date" value={fromDate} max={toDate || todayIso} onChange={event => {setFromDate(event.target.value);setDateRangeError('');}}/></label>
      <label>{t('To', 'إلى')}<input type="date" value={toDate} min={fromDate || undefined} max={todayIso} onChange={event => {setToDate(event.target.value);setDateRangeError('');}}/></label>
      <button type="button" className="analytics-date-apply" onClick={applyDateRange}>{t('Apply range', 'تطبيق الفترة')}</button>
      <button type="button" className="analytics-date-reset" onClick={resetDateRange}>{t('Reset', 'إعادة ضبط')}</button>
      {dateRangeError && <p role="alert">{dateRangeError}</p>}
    </div>}

    {showFilters && <div className="analytics-filter-panel">
      <strong>{t('Activity series', 'سلاسل النشاط')}</strong>
      {Object.entries(seriesLabels).map(([key, label]) => <label key={key}><input type="checkbox" checked={series.includes(key)} onChange={() => setSeries(current => current.includes(key) ? current.length > 1 ? current.filter(item => item !== key) : current : [...current, key])}/>{label}</label>)}
      <button type="button" className="analytics-refresh-button" onClick={refresh} disabled={loading || refreshing} aria-label={t('Refresh analytics', 'تحديث التحليلات')}><AdminIcon name="refresh" size={15}/>{t('Refresh', 'تحديث')}</button>
    </div>}

    {error && <div className="admin-notice danger" role="alert">{error}</div>}
    <div className="analytics-kpis">{kpis.map(([icon, label, value, detail, growthKey]) => <Metric key={growthKey} {...{icon, label, value, detail, loading, t}} growth={growthFor(growthKey)}/>)}</div>

    <div className="analytics-top-grid">
      <section className="analytics-card analytics-insights">
        <SectionTitle icon="bell" title={t('Insights and alerts', 'رؤى وتنبيهات')} description={t('Signals calculated from current platform activity', 'مؤشرات محسوبة من نشاط المنصة الفعلي')}/>
        <div className="analytics-insight-list">{insights.map(([title, description, value, icon]) => <div key={title}>
          <span className="analytics-icon"><AdminIcon name={icon} size={17}/></span><span><strong>{title}</strong><small>{description}</small></span><b>{loading ? '…' : value}</b>
        </div>)}</div>
      </section>
      <section className="analytics-card analytics-trend">
        <SectionTitle icon="chart" title={t('Platform activity over time', 'نشاط المنصة عبر الزمن')} description={t('Daily registrations, application updates and opportunity records', 'تسجيلات المستخدمين وتحديثات التقديم والفرص يوميًا')}/>
        {loading ? <div className="analytics-empty">{t('Loading analytics…', 'جارٍ تحميل التحليلات…')}</div>
          : hasTrend ? <TrendChart rows={daily} ar={ar} series={series} smooth height={176}/>
          : <div className="analytics-empty"><AdminIcon name="chart" size={28}/>{t('No recorded activity in this period.', 'لا يوجد نشاط مسجّل خلال هذه الفترة.')}</div>}
      </section>
    </div>

    <div className="analytics-breakdown-grid">
      <section className="analytics-card analytics-countries">
        <SectionTitle icon="globe" title={t('Top countries by users', 'أعلى الدول حسب عدد المستخدمين')} description={t('Based on country saved in user profiles', 'حسب الدولة المسجلة في الملفات الشخصية')}/>
        {countries.length ? <div className="analytics-country-list">{countries.slice(0, 5).map(row => <div key={row.label}>
          <span className="analytics-country-name"><i className="analytics-country-flag" aria-hidden="true">{flagAssets[countryFlag(row.label)] ? <Image src={'/flags/' + flagAssets[countryFlag(row.label)] + '.svg'} alt="" width={26} height={18} unoptimized/> : <AdminIcon name="globe" size={18}/>}</i>{row.label || '—'}</span>
          <i className="analytics-country-track"><b style={{width: (Number(row.count || 0) / Math.max(1, ...countries.map(item => Number(item.count || 0))) * 100) + '%'}}/></i>
          <strong>{number(row.count, ar)}</strong>
        </div>)}</div> : <div className="analytics-empty">{t('No user countries recorded yet.', 'لا توجد دول مسجلة للمستخدمين حتى الآن.')}</div>}
        {!loading && usersWithoutCountry > 0 && <p className="analytics-country-coverage">{t('Accounts without a recorded country', 'حسابات بلا دولة مسجلة')}: {number(usersWithoutCountry, ar)}</p>}
      </section>

      <section className="analytics-card analytics-statuses">
        <SectionTitle icon="database" title={t('Opportunity status distribution', 'توزيع حالة الفرص')} description={t('Current opportunity records by status', 'توزيع سجلات الفرص الحالية حسب الحالة')}/>
        <div className={'analytics-donut-layout'+(totalStatuses ? '' : ' is-empty')}>
          <div className="analytics-donut" style={{background: totalStatuses ? donut : 'conic-gradient(#49365e 0 100%)'}}><div><strong>{number(totalStatuses, ar)}</strong><small>{t('total records', 'إجمالي السجلات')}</small></div></div>
          <ul>{(totalStatuses ? statuses : ['active','pending_review','expired','draft'].map(label => ({label,count:0}))).map((row, index) => <li key={row.label}><i style={{background: statusColors[index % statusColors.length]}}/><span>{t(...(statusNames[row.label] || [row.label, row.label]))}</span><strong>{number(row.count, ar)} <small>({totalStatuses ? Math.round(Number(row.count || 0) / totalStatuses * 100) : 0}%)</small></strong></li>)}</ul>
        </div>
      </section>

      <section className="analytics-card analytics-funnel">
        <SectionTitle icon="filter" title={t('Application status distribution', 'توزيع حالات التقديم')} description={t('Current tracked application records', 'سجلات التقديم الحالية المسجلة على المنصة')}/>
        <div className={'analytics-funnel-list'+(totalApplications ? '' : ' is-empty')}>{(totalApplications ? applications.slice(0, 4) : ['interested','preparing','applied','accepted'].map(label => ({label,count:0}))).map((row, index) => <div key={row.label} className="analytics-funnel-row">
          <span>{t(...(statusNames[row.label] || [row.label, row.label]))}</span><b>{number(row.count, ar)}</b><i className={'tone-' + index} style={{'--funnel-width': (100-index*13)+'%'}}/>
        </div>)}</div>
      </section>
    </div>

    <section className="analytics-card analytics-activity">
      <div className="analytics-activity-head">
        <SectionTitle icon="history" title={t('Latest platform activity', 'أحدث الأنشطة على المنصة')} description={t('Recent user, opportunity and administrative events', 'أحدث أنشطة المستخدمين والفرص والإدارة')}/>
        {canAccess?.('admin-audit') && <button type="button" onClick={() => go('admin-audit')}>{t('View all', 'عرض الكل')} <AdminIcon name="external" size={14}/></button>}
      </div>
      {activity?.error ? <div className="analytics-empty">{t('Activity is unavailable for this account.', 'سجل الأنشطة غير متاح لهذا الحساب.')}</div>
        : activity?.rows?.length ? <div className="admin-table-scroll"><table>
          <thead><tr><th>{t('Event', 'الحدث')}</th><th>{t('Details', 'التفاصيل')}</th><th>{t('User / entity', 'المستخدم / الجهة')}</th><th>{t('Date and time', 'التاريخ والوقت')}</th></tr></thead>
          <tbody>{activity.rows.slice(0, 3).map(row => <tr key={row.id}>
            <td><span className="analytics-event-label">{activityActionLabel(row.action, ar)}</span></td>
            <td>{row.action === 'USER_REGISTERED' ? t('New account registered', 'تسجيل حساب جديد') : row.entity_type === 'notification_campaign' ? t('Notification campaign', 'حملة إشعارات') : row.details?.title || row.details?.status || row.entity_type || '—'}</td>
            <td>{row.actor_email || t('System', 'النظام')}</td><td>{date(row.created_at)}</td>
          </tr>)}</tbody>
        </table></div>
        : <div className="analytics-empty">{loading ? t('Loading activity…', 'جارٍ تحميل الأنشطة…') : t('No platform activity recorded yet.', 'لا توجد أنشطة مسجلة على المنصة حتى الآن.')}</div>}
    </section>

    <p className="analytics-source-note">
      {t('Source: FORSA database and administrator activity records. Main figures are current totals; comparison indicators compare events during the selected period with the immediately preceding period. Provider acceptance is not proof of end-user delivery.', 'المصدر: قاعدة بيانات فرصة وسجلات أنشطة الإدارة. المؤشرات الرئيسية تمثل الإجماليات الحالية؛ ونسب المقارنة تقارن الأحداث خلال الفترة المحددة بالفترة السابقة المماثلة. قبول مزود الإشعارات لا يعني تأكيد وصولها للمستخدم.')}
      {data?.generated_at && ' · ' + t('Updated', 'آخر تحديث') + ': ' + date(data.generated_at)}
    </p>
  </div>;
}

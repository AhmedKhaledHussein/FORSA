'use client';

import {useEffect, useId, useMemo, useState} from 'react';
import {AdminIcon} from './admin-console';

// Internal reference target used to flag aging reports. It is a display threshold, not a published SLA.
const TARGET_HOURS = 48;
const HOUR = 3600000;
const DAY = 86400000;
const STATS_LIMIT = 2000;
const PAGE_SIZE = 10;
const ACTIVE = ['open', 'in_progress'];
const CLOSED = ['resolved', 'closed'];
const PRIORITY_RANK = {urgent: 0, high: 1, normal: 2, low: 3};
const CATEGORY_COLORS = ['#8b5cf6', '#a78bfa', '#6d4ad8', '#c4b5fd', '#7c6aa8', '#5b4596'];

const number = (value, ar) => value == null ? '—' : new Intl.NumberFormat(ar ? 'ar-EG-u-nu-latn' : 'en-US').format(Number(value));
const shortId = id => '#F-' + String(id || '').replace(/-/g, '').slice(0, 5).toUpperCase();
const firstLine = text => String(text || '').trim().split(/\n+/)[0];
const startOfDay = () => {const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime();};

function relative(value, ar) {
  if (!value) return '—';
  const diff = Date.now() - Date.parse(value);
  const rtf = new Intl.RelativeTimeFormat(ar ? 'ar' : 'en', {numeric: 'auto', style: 'long'});
  if (diff < HOUR) return rtf.format(-Math.max(1, Math.round(diff / 60000)), 'minute');
  if (diff < DAY) return rtf.format(-Math.round(diff / HOUR), 'hour');
  if (diff < 30 * DAY) return rtf.format(-Math.round(diff / DAY), 'day');
  return new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {dateStyle: 'medium'}).format(new Date(value));
}

function duration(ms, t, ar) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const hours = ms / HOUR;
  if (hours < 1) return number(Math.max(1, Math.round(ms / 60000)), ar) + ' ' + t('min', 'دقيقة');
  if (hours < 48) return number(Math.round(hours), ar) + ' ' + t('hours', 'ساعة');
  return number(Math.round(hours / 24), ar) + ' ' + t('days', 'يوم');
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function Kpi({icon, tone, label, value, detail, trend}) {
  return <article className={'rc-kpi ' + (tone || '')}>
    <div><small>{label}</small><strong dir="ltr">{value}</strong>
      <em>{trend != null && <b className={trend > 0 ? 'up' : trend < 0 ? 'down' : ''}>{trend > 0 ? '↑' : trend < 0 ? '↓' : '•'} {Math.abs(trend)}%</b>}{detail}</em></div>
    <span className="rc-icon"><AdminIcon name={icon} size={22}/></span>
  </article>;
}

function SortHead({active, dir, onClick, children}) {
  return <button type="button" className={'rc-sort-head' + (active ? ' active' : '')} onClick={onClick} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>{children}<AdminIcon name={active ? (dir === 'asc' ? 'chevron-up' : 'chevron-down') : 'sort'} size={12}/></button>;
}

function CardTitle({icon, title, description, children}) {
  return <div className="rc-card-title"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{children}<span className="rc-icon small"><AdminIcon name={icon} size={17}/></span></div>;
}

function VolumeChart({rows, ar, t}) {
  const id = useId();
  const [hover, setHover] = useState(null);
  const w = 560, h = 190, left = 30, right = 10, top = 14, bottom = 26, base = h - bottom;
  const max = Math.max(4, ...rows.map(r => r.count));
  const step = Math.ceil(max / 4), ceiling = step * 4;
  const x = i => left + (rows.length < 2 ? 0 : i * (w - left - right) / (rows.length - 1));
  const y = v => base - v / ceiling * (base - top);
  const line = rows.map((r, i) => x(i) + ',' + y(r.count)).join(' ');
  const label = value => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {day: 'numeric', month: 'short'}).format(new Date(value));
  const ticks = rows.length ? [...new Set(Array.from({length: 8}, (_, i) => Math.round(i * (rows.length - 1) / 7)))] : [];
  const active = hover == null ? null : rows[hover];
  return <div className="rc-chart" dir="ltr">
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={t('New reports per day', 'البلاغات الجديدة يوميًا')} onPointerLeave={() => setHover(null)}>
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity=".45"/><stop offset="100%" stopColor="#8b5cf6" stopOpacity="0"/></linearGradient></defs>
      {Array.from({length: 5}, (_, i) => <g key={i}><line x1={left} x2={w - right} y1={y(i * step)} y2={y(i * step)} className="rc-grid"/><text x={left - 8} y={y(i * step) + 3} textAnchor="end" className="rc-axis">{number(i * step, ar)}</text></g>)}
      {rows.length > 1 && <polygon points={`${x(0)},${base} ${line} ${x(rows.length - 1)},${base}`} fill={`url(#${id})`}/>}
      <polyline points={line} fill="none" stroke="#9b6bff" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      {rows.map((r, i) => r.count > 0 && <circle key={r.date} cx={x(i)} cy={y(r.count)} r="2.4" fill="#b794ff"/>)}
      {ticks.map(i => <text key={i} x={x(i)} y={h - 6} textAnchor={i === 0 ? 'start' : i === rows.length - 1 ? 'end' : 'middle'} className="rc-axis">{label(rows[i].date)}</text>)}
      {active && <g><line x1={x(hover)} x2={x(hover)} y1={top} y2={base} stroke="#a78bfa" strokeDasharray="3 3"/><circle cx={x(hover)} cy={y(active.count)} r="5" fill="#8b5cf6" stroke="#fff" strokeWidth="1.5"/></g>}
      {rows.map((r, i) => <rect key={'h' + r.date} x={x(i) - (w - left - right) / rows.length / 2} y={top} width={(w - left - right) / rows.length} height={base - top} fill="transparent" onPointerEnter={() => setHover(i)}/>)}
    </svg>
    {active && <div className="rc-tooltip" style={{left: `${x(hover) / w * 100}%`}}><b>{label(active.date)}</b><span>{number(active.count, ar)} {t('reports', 'بلاغًا')}</span></div>}
  </div>;
}

export default function ReportsCenter({db, user, t, ar}) {
  const [stats, setStats] = useState({rows: [], total: 0});
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [assignees, setAssignees] = useState([]);
  const [titles, setTitles] = useState({});
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [reload, setReload] = useState(0);
  const [offset, setOffset] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({search: '', status: '', priority: '', category: '', assignee: '', days: '30', sort: 'newest', tab: 'all'});
  const [selected, setSelected] = useState([]);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(null);
  const [sortOpen, setSortOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {if (!notice) return; const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer);}, [notice]);

  useEffect(() => {
    if (!editing && !creating && !sortOpen && !exportOpen) return;
    const key = event => {if (event.key === 'Escape') {setEditing(null); setCreating(null); setSortOpen(false); setExportOpen(false);}};
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [editing, creating, sortOpen, exportOpen]);

  const set = patch => {setFilters(current => ({...current, ...patch})); setOffset(0);};

  useEffect(() => {
    const timer = setTimeout(() => {if (searchInput.trim() !== filters.search) set({search: searchInput.trim()});}, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Aggregates: lightweight columns for the whole table (bounded), so every summary uses the same real records.
  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([
      db.from('feedback_reports').select('id,status,priority,category,assigned_to,opportunity_id,message,created_at,updated_at', {count: 'exact'}).order('created_at', {ascending: false}).limit(STATS_LIMIT),
      db.rpc('forsa_admin_assignees'),
    ]).then(([report, people]) => {
      if (!live) return;
      if (report.error) setError(report.error.message);
      else setStats({rows: report.data || [], total: report.count ?? (report.data || []).length});
      setAssignees(people.error ? [] : people.data || []);
    }).catch(err => {if (live) setError(err?.message || t('Could not load reports.', 'تعذّر تحميل البلاغات.'));})
      .finally(() => {if (live) setLoading(false);});
    return () => {live = false;};
  }, [db, user?.id, reload]);

  function query(columns = '*', options = {count: 'exact'}) {
    let request = db.from('feedback_reports').select(columns, options);
    const {status, priority, category, assignee, days, tab, search, sort} = filters;
    if (tab === 'unassigned') request = request.is('assigned_to', null).in('status', ACTIVE);
    if (tab === 'aging') request = request.in('status', ACTIVE).lt('created_at', new Date(Date.now() - TARGET_HOURS * HOUR).toISOString());
    if (tab === 'closed') request = request.in('status', CLOSED);
    if (status) request = request.eq('status', status);
    if (priority) request = request.eq('priority', priority);
    if (category) request = request.eq('category', category);
    if (assignee === 'none') request = request.is('assigned_to', null);
    else if (assignee) request = request.eq('assigned_to', assignee);
    if (days !== 'all') request = request.gte('created_at', new Date(Date.now() - Number(days) * DAY).toISOString());
    const safe = search.replace(/[,%()*]/g, ' ').trim();
    if (safe) request = request.or(`message.ilike.%${safe}%,category.ilike.%${safe}%,resolution_note.ilike.%${safe}%`);
    if (sort === 'oldest') request = request.order('created_at', {ascending: true});
    else if (sort === 'updated') request = request.order('updated_at', {ascending: false});
    else request = request.order('created_at', {ascending: false});
    return request;
  }

  useEffect(() => {
    let live = true;
    setListLoading(true);
    setSelected([]);
    query().range(offset, offset + PAGE_SIZE - 1).then(result => {
      if (!live) return;
      if (result.error) {setError(result.error.message); setRows([]); setTotal(0); return;}
      let data = result.data || [];
      if (filters.sort === 'priority') data = [...data].sort((a, b) => (PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2));
      setRows(data);
      setTotal(result.count || 0);
    }).catch(err => {if (live) setError(err?.message || '');}).finally(() => {if (live) setListLoading(false);});
    return () => {live = false;};
  }, [db, user?.id, filters, offset, reload]);

  // Resolve linked opportunity titles shown in the table, escalations and top issues.
  const opportunityIds = useMemo(() => [...new Set([...rows, ...stats.rows].map(r => r.opportunity_id).filter(Boolean))].slice(0, 200), [rows, stats.rows]);
  useEffect(() => {
    const missing = opportunityIds.filter(id => !(id in titles));
    if (!missing.length) return;
    db.from('opportunities').select('id,title').in('id', missing).then(result => {
      if (result.error) return;
      setTitles(current => ({...current, ...Object.fromEntries(missing.map(id => [id, (result.data || []).find(o => o.id === id)?.title || null]))}));
    });
  }, [opportunityIds.join(',')]);

  const labels = {
    status: {open: t('Open', 'مفتوحة'), in_progress: t('In progress', 'قيد المعالجة'), resolved: t('Resolved', 'تم الحل'), closed: t('Closed', 'مغلقة')},
    priority: {urgent: t('Urgent', 'عاجلة'), high: t('High', 'عالية'), normal: t('Normal', 'متوسطة'), low: t('Low', 'منخفضة')},
  };
  const categoryNames = {general: t('General', 'عام'), technical: t('Technical issues', 'مشاكل تقنية'), account: t('Accounts & access', 'حسابات وصلاحيات'), opportunity: t('Opportunity content', 'محتوى وفرص'), content: t('Opportunity content', 'محتوى وفرص'), notification: t('Notifications', 'الإشعارات'), payment: t('Payments', 'مدفوعات'), other: t('Other', 'أخرى')};
  const categoryLabel = key => categoryNames[key] || key || categoryNames.general;
  const assigneeName = id => {const person = assignees.find(a => a.user_id === id); return person ? person.email.split('@')[0] : id ? t('Former admin', 'مسؤول سابق') : t('Unassigned', 'غير مسند');};

  const summary = useMemo(() => {
    const all = stats.rows;
    const now = Date.now(), today = startOfDay();
    const active = all.filter(r => ACTIVE.includes(r.status));
    const closed = all.filter(r => CLOSED.includes(r.status));
    const age = r => now - Date.parse(r.created_at);
    const inWindow = (r, from, to) => {const v = Date.parse(r.created_at); return v >= now - from * DAY && v < now - to * DAY;};
    const thisWeek = all.filter(r => inWindow(r, 7, 0)).length, lastWeek = all.filter(r => inWindow(r, 14, 7)).length;
    const recent30 = all.filter(r => inWindow(r, 30, 0));
    const closed30 = closed.filter(r => Date.parse(r.updated_at) >= now - 30 * DAY);
    const closeTimes = closed30.map(r => Date.parse(r.updated_at) - Date.parse(r.created_at)).filter(v => v >= 0);
    const categories = Object.entries(recent30.reduce((acc, r) => ({...acc, [r.category || 'general']: (acc[r.category || 'general'] || 0) + 1}), {})).sort((a, b) => b[1] - a[1]);
    const issues = Object.entries(all.filter(r => r.opportunity_id).reduce((acc, r) => ({...acc, [r.opportunity_id]: (acc[r.opportunity_id] || 0) + 1}), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const workload = assignees.map(a => ({...a, open: active.filter(r => r.assigned_to === a.user_id).length, closed: closed30.filter(r => r.assigned_to === a.user_id).length}));
    const daily = Array.from({length: 30}, (_, i) => {const d = new Date(today - (29 - i) * DAY); const key = d.toISOString().slice(0, 10); return {date: d.toISOString(), count: all.filter(r => {const c = new Date(r.created_at); c.setHours(0, 0, 0, 0); return c.getTime() === d.getTime();}).length, key};});
    return {
      open: all.filter(r => r.status === 'open').length,
      progress: all.filter(r => r.status === 'in_progress').length,
      high: active.filter(r => ['high', 'urgent'].includes(r.priority)).length,
      urgent: active.filter(r => r.priority === 'urgent').length,
      resolvedToday: closed.filter(r => Date.parse(r.updated_at) >= today).length,
      resolvedWeek: closed.filter(r => Date.parse(r.updated_at) >= now - 7 * DAY).length,
      unassigned: active.filter(r => !r.assigned_to).length,
      aging: active.filter(r => age(r) > TARGET_HOURS * HOUR).length,
      nearing: active.filter(r => age(r) > TARGET_HOURS * HOUR / 2 && age(r) <= TARGET_HOURS * HOUR).length,
      withinTarget: closeTimes.filter(v => v <= TARGET_HOURS * HOUR).length,
      closedCount: closeTimes.length,
      avgClose: closeTimes.length ? closeTimes.reduce((s, v) => s + v, 0) / closeTimes.length : null,
      oldestOpen: active.length ? Math.max(...active.map(age)) : null,
      resolutionRate: recent30.length ? Math.round(recent30.filter(r => CLOSED.includes(r.status)).length / recent30.length * 100) : null,
      trend: lastWeek ? Math.round((thisWeek - lastWeek) / lastWeek * 100) : null,
      thisWeek, lastWeek, recent30: recent30.length, categories, issues, workload,
      escalations: active.filter(r => ['urgent', 'high'].includes(r.priority)).sort((a, b) => (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) || Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 3),
      daily, categoriesAll: [...new Set(all.map(r => r.category || 'general'))],
      counts: {all: all.length, unassigned: active.filter(r => !r.assigned_to).length, aging: active.filter(r => age(r) > TARGET_HOURS * HOUR).length, closed: closed.length},
    };
  }, [stats.rows, assignees]);

  const targetRate = summary.closedCount ? Math.round(summary.withinTarget / summary.closedCount * 100) : null;
  const donut = useMemo(() => {
    const sum = summary.categories.reduce((s, [, c]) => s + c, 0);
    if (!sum) return 'conic-gradient(var(--admin-border) 0 100%)';
    let start = 0;
    return 'conic-gradient(' + summary.categories.map(([, c], i) => {const end = start + c / sum * 100; const part = `${CATEGORY_COLORS[i % CATEGORY_COLORS.length]} ${start}% ${end}%`; start = end; return part;}).join(',') + ')';
  }, [summary.categories]);

  async function update(row, patch) {
    const value = key => Object.prototype.hasOwnProperty.call(patch, key) ? patch[key] : row[key];
    const result = await db.rpc('forsa_admin_update_report', {
      p_id: row.id, p_status: value('status'), p_priority: value('priority') || 'normal', p_category: value('category') || 'general',
      p_assigned_to: value('assigned_to') || null, p_resolution_note: value('resolution_note') || '',
    });
    if (result.error) throw result.error;
  }

  async function saveEdit(event) {
    event.preventDefault();
    setBusy('edit'); setError('');
    try {await update(editing.row, editing.patch); setEditing(null); setNotice(t('Report updated.', 'تم تحديث البلاغ.')); setReload(v => v + 1);}
    catch (err) {setError(err.message);}
    setBusy('');
  }

  async function bulk(patch) {
    if (!selected.length) return;
    setBusy('bulk'); setError('');
    let done = 0;
    try {for (const id of selected) {const row = rows.find(r => r.id === id); if (row) {await update(row, patch); done++;}}}
    catch (err) {setError(err.message);}
    setNotice(t('Updated reports: ', 'البلاغات المحدّثة: ') + number(done, ar));
    setBusy(''); setSelected([]); setReload(v => v + 1);
  }

  async function createTicket(event) {
    event.preventDefault();
    setBusy('create'); setError('');
    const result = await db.from('feedback_reports').insert({user_id: user.id, message: creating.message.trim(), category: creating.category, priority: creating.priority, status: 'open'});
    if (result.error) setError(result.error.message);
    else {setCreating(null); setNotice(t('Internal ticket created.', 'تم إنشاء التذكرة الداخلية.')); setFilters(f => ({...f, tab: 'all', status: '', days: '30'})); setOffset(0); setReload(v => v + 1);}
    setBusy('');
  }

  async function exportCsv(scope = 'filtered') {
    setExportOpen(false);
    setBusy('export');
    const result = scope === 'page' ? {data: rows, error: null} : await query('id,created_at,updated_at,status,priority,category,assigned_to,opportunity_id,message,resolution_note', {}).limit(5000);
    setBusy('');
    if (result.error) {setError(result.error.message); return;}
    const header = ['id', 'created_at', 'updated_at', 'status', 'priority', 'category', 'assignee', 'opportunity', 'message', 'resolution_note'];
    const lines = (result.data || []).map(r => [r.id, r.created_at, r.updated_at, r.status, r.priority, r.category, assignees.find(a => a.user_id === r.assigned_to)?.email || '', titles[r.opportunity_id] || r.opportunity_id || '', r.message, r.resolution_note].map(csvCell).join(','));
    const blob = new Blob(['﻿' + [header.join(','), ...lines].join('\n')], {type: 'text/csv;charset=utf-8'});
    const link = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `forsa-reports-${new Date().toISOString().slice(0, 10)}.csv`});
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const isAging = r => ACTIVE.includes(r.status) && Date.now() - Date.parse(r.created_at) > TARGET_HOURS * HOUR;
  const tabs = [
    ['all', t('All', 'الكل'), summary.counts.all, 'refresh'],
    ['unassigned', t('Unassigned', 'غير مسندة'), summary.counts.unassigned, 'users'],
    ['aging', t('Overdue', 'متأخرة'), summary.counts.aging, 'dot'],
    ['closed', t('Closed', 'مغلقة'), summary.counts.closed, 'check'],
  ];
  const sorts = [['newest', t('Newest first', 'الأحدث أولًا')], ['oldest', t('Oldest first', 'الأقدم أولًا')], ['updated', t('Recently updated', 'آخر تحديث')], ['priority', t('Priority (this page)', 'الأولوية (هذه الصفحة)')]];
  const priorityIcon = p => p === 'urgent' || p === 'high' ? 'chevron-up' : p === 'low' ? 'chevron-down' : 'filter';
  const allSelected = rows.length > 0 && rows.every(r => selected.includes(r.id));

  return <div className="admin-page rc-page">
    <div className="rc-head">
      <div className="rc-head-copy">
        <span className="rc-head-icon"><AdminIcon name="headset" size={26}/></span>
        <div>
          <nav className="rc-breadcrumb" aria-label={t('Breadcrumb', 'مسار التنقل')}><AdminIcon name="bell" size={13}/><span>{t('Support & messaging', 'التواصل والدعم')}</span><AdminIcon name="chevron" size={11}/><strong>{t('Reports & support', 'البلاغات والدعم')}</strong></nav>
          <h1>{t('Reports & support', 'البلاغات والدعم')}</h1>
          <p>{t('Follow user reports, manage support tickets and escalations, and track how quickly the team resolves them.', 'تابع بلاغات المستخدمين، وأدر تذاكر الدعم والتصعيد، وقِس سرعة الفريق في معالجتها.')}</p>
        </div>
      </div>
      <div className="rc-head-actions">
        <button type="button" className="rc-btn primary" onClick={() => setCreating({message: '', category: 'general', priority: 'normal'})}><AdminIcon name="plus" size={16}/>{t('Create ticket', 'إنشاء تذكرة')}</button>
        <div className="rc-sort"><button type="button" className="rc-btn" aria-expanded={exportOpen} onClick={() => setExportOpen(v => !v)} disabled={busy === 'export'}><AdminIcon name="download" size={16}/>{busy === 'export' ? t('Exporting…', 'جارٍ التصدير…') : t('Export', 'تصدير')}<AdminIcon name="chevron-down" size={14}/></button>
          {exportOpen && <div className="rc-menu" role="menu"><button type="button" role="menuitem" onClick={() => exportCsv('filtered')}>{t('CSV — all filtered results', 'CSV — كل النتائج المفلترة')}</button><button type="button" role="menuitem" onClick={() => exportCsv('page')}>{t('CSV — current page', 'CSV — الصفحة الحالية')}</button></div>}</div>
      </div>
    </div>

    {error && <div className="admin-notice danger" role="alert">{error}</div>}
    {notice && <div className="admin-notice success" role="status">{notice}</div>}

    <div className="rc-layout">
      <div className="rc-main">
        <div className="rc-kpis">
          <Kpi icon="layers" label={t('Open reports', 'البلاغات المفتوحة')} value={loading ? '…' : number(summary.open, ar)} trend={summary.trend} detail={t(' new reports vs last week', ' بلاغات جديدة عن الأسبوع الماضي')}/>
          <Kpi icon="loader" label={t('In progress', 'قيد المعالجة')} value={loading ? '…' : number(summary.progress, ar)} detail={t('Unassigned active: ', 'نشطة بلا مسؤول: ') + number(summary.unassigned, ar)}/>
          <Kpi icon="alert" tone="danger" label={t('High priority', 'العالية الأولوية')} value={loading ? '…' : number(summary.high, ar)} detail={t('Urgent among them: ', 'منها عاجلة: ') + number(summary.urgent, ar)}/>
          <Kpi icon="check-circle" tone="success" label={t('Resolved today', 'تم حلها اليوم')} value={loading ? '…' : number(summary.resolvedToday, ar)} detail={t('Last 7 days: ', 'آخر 7 أيام: ') + number(summary.resolvedWeek, ar)}/>
        </div>

        <div className="rc-filters">
          <label className="rc-search"><AdminIcon name="search" size={16}/><input type="search" value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder={t('Search reports…', 'البحث في البلاغات…')} aria-label={t('Search reports', 'البحث في البلاغات')}/></label>
          <label className="rc-select"><AdminIcon name="activity" size={16}/><span><small>{t('Status', 'الحالة')}</small><select value={filters.status} onChange={e => set({status: e.target.value})}><option value="">{t('All statuses', 'كل الحالات')}</option>{Object.entries(labels.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></span></label>
          <label className="rc-select"><AdminIcon name="flag" size={16}/><span><small>{t('Priority', 'الأولوية')}</small><select value={filters.priority} onChange={e => set({priority: e.target.value})}><option value="">{t('All priorities', 'كل الأولويات')}</option>{Object.entries(labels.priority).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></span></label>
          <label className="rc-select"><AdminIcon name="tags" size={16}/><span><small>{t('Category', 'الفئة')}</small><select value={filters.category} onChange={e => set({category: e.target.value})}><option value="">{t('All categories', 'كل الفئات')}</option>{summary.categoriesAll.map(k => <option key={k} value={k}>{categoryLabel(k)}</option>)}</select></span></label>
          <label className="rc-select"><AdminIcon name="user" size={16}/><span><small>{t('Assignee', 'المسؤول')}</small><select value={filters.assignee} onChange={e => set({assignee: e.target.value})}><option value="">{t('All assignees', 'كل المسؤولين')}</option><option value="none">{t('Unassigned', 'غير مسند')}</option>{assignees.map(a => <option key={a.user_id} value={a.user_id}>{a.email.split('@')[0]}</option>)}</select></span></label>
          <label className="rc-select"><AdminIcon name="calendar" size={16}/><span><small>{t('Period', 'النطاق الزمني')}</small><select value={filters.days} onChange={e => set({days: e.target.value})}><option value="7">{t('Last 7 days', 'آخر 7 أيام')}</option><option value="30">{t('Last 30 days', 'آخر 30 يومًا')}</option><option value="90">{t('Last 90 days', 'آخر 90 يومًا')}</option><option value="all">{t('All time', 'كل الفترات')}</option></select></span></label>
          <div className="rc-sort"><button type="button" className="rc-btn" aria-expanded={sortOpen} onClick={() => setSortOpen(v => !v)}><AdminIcon name="sort" size={15}/>{t('Sort', 'ترتيب')}</button>
            {sortOpen && <div className="rc-menu" role="menu">{sorts.map(([k, v]) => <button type="button" role="menuitemradio" aria-checked={filters.sort === k} key={k} className={filters.sort === k ? 'active' : ''} onClick={() => {set({sort: k}); setSortOpen(false);}}>{v}{filters.sort === k && <AdminIcon name="check" size={14}/>}</button>)}</div>}</div>
        </div>

        <div className="rc-tabs" role="tablist">
          {tabs.map(([key, label, count, icon]) => <button type="button" role="tab" key={key} aria-selected={filters.tab === key} className={'rc-tab ' + key + (filters.tab === key ? ' active' : '')} onClick={() => set({tab: key})} title={key === 'aging' ? t(`Open or in progress for more than ${TARGET_HOURS} hours`, `مفتوحة أو قيد المعالجة منذ أكثر من ${TARGET_HOURS} ساعة`) : undefined}>
            {icon === 'dot' ? <i className="rc-dot"/> : <AdminIcon name={icon} size={14}/>}{label} ({loading ? '…' : number(count, ar)})</button>)}
        </div>

        {selected.length > 0 && <div className="rc-bulk"><strong>{number(selected.length, ar)} {t('selected', 'محدد')}</strong>
          <select defaultValue="" disabled={busy === 'bulk'} onChange={e => {if (e.target.value) bulk({assigned_to: e.target.value === 'none' ? null : e.target.value}); e.target.value = '';}}><option value="">{t('Assign to…', 'إسناد إلى…')}</option><option value="none">{t('Unassigned', 'غير مسند')}</option>{assignees.map(a => <option key={a.user_id} value={a.user_id}>{a.email}</option>)}</select>
          <select defaultValue="" disabled={busy === 'bulk'} onChange={e => {if (e.target.value) bulk({status: e.target.value}); e.target.value = '';}}><option value="">{t('Change status…', 'تغيير الحالة…')}</option>{Object.entries(labels.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button type="button" className="rc-btn" onClick={() => setSelected([])}>{t('Clear', 'إلغاء التحديد')}</button></div>}

        <section className="rc-card rc-table-card">
          <div className="rc-table-scroll"><table className="rc-table">
            <thead><tr>
              <th className="rc-check"><input type="checkbox" checked={allSelected} onChange={e => setSelected(e.target.checked ? rows.map(r => r.id) : [])} aria-label={t('Select all on this page', 'تحديد كل بلاغات الصفحة')}/></th>
              <th><SortHead active={filters.sort === 'newest' || filters.sort === 'oldest'} dir={filters.sort === 'oldest' ? 'asc' : 'desc'} onClick={() => set({sort: filters.sort === 'newest' ? 'oldest' : 'newest'})}>{t('Report ID', 'رقم البلاغ')}</SortHead></th><th>{t('Subject', 'العنوان')}</th><th>{t('Reporter', 'المستخدم')}</th><th>{t('Category', 'الفئة')}</th>
              <th><SortHead active={filters.sort === 'priority'} dir="desc" onClick={() => set({sort: 'priority'})}>{t('Priority', 'الأولوية')}</SortHead></th><th>{t('Assignee', 'المسؤول')}</th><th>{t('Status', 'الحالة')}</th><th><SortHead active={filters.sort === 'updated'} dir="desc" onClick={() => set({sort: 'updated'})}>{t('Last update', 'آخر تحديث')}</SortHead></th><th/>
            </tr></thead>
            <tbody>{listLoading ? <tr><td colSpan={10}><div className="rc-empty">{t('Loading reports…', 'جارٍ تحميل البلاغات…')}</div></td></tr>
              : rows.length ? rows.map(r => <tr key={r.id} className={selected.includes(r.id) ? 'selected' : ''}>
                <td className="rc-check"><input type="checkbox" checked={selected.includes(r.id)} onChange={e => setSelected(v => e.target.checked ? [...v, r.id] : v.filter(id => id !== r.id))} aria-label={t('Select report', 'تحديد البلاغ')}/></td>
                <td><button type="button" className="rc-id" onClick={() => setEditing({row: r, patch: {}})} dir="ltr">{shortId(r.id)}</button></td>
                <td className="rc-subject"><strong title={r.message}>{firstLine(r.message)}</strong>{r.opportunity_id && <small>{t('Opportunity: ', 'الفرصة: ')}{titles[r.opportunity_id] || t('Linked opportunity', 'فرصة مرتبطة')}</small>}</td>
                <td><span className="rc-person"><span className="rc-avatar"><AdminIcon name="user" size={13}/></span><span dir="ltr">{r.user_id === user?.id ? t('You (internal)', 'أنت (داخلية)') : t('User ', 'مستخدم ') + String(r.user_id || '').slice(0, 6)}</span></span></td>
                <td>{categoryLabel(r.category)}</td>
                <td><span className={'rc-priority ' + (r.priority || 'normal')}>{labels.priority[r.priority || 'normal']}<AdminIcon name={priorityIcon(r.priority)} size={12}/></span></td>
                <td><span className="rc-person"><span className="rc-avatar"><AdminIcon name="user" size={13}/></span>{assigneeName(r.assigned_to)}</span></td>
                <td><span className={'rc-status ' + (isAging(r) ? 'aging' : r.status)}>{isAging(r) ? t('Overdue', 'متأخرة') : labels.status[r.status] || r.status}<AdminIcon name={isAging(r) ? 'clock' : r.status === 'in_progress' ? 'loader' : CLOSED.includes(r.status) ? 'check-circle' : 'check-circle'} size={13}/></span></td>
                <td className="rc-muted" title={new Date(r.updated_at || r.created_at).toLocaleString()}>{relative(r.updated_at || r.created_at, ar)}</td>
                <td><button type="button" className="rc-more" aria-label={t('Manage report', 'إدارة البلاغ')} onClick={() => setEditing({row: r, patch: {}})}><AdminIcon name="more" size={16}/></button></td>
              </tr>)
              : <tr><td colSpan={10}><div className="rc-empty"><AdminIcon name="flag" size={26}/>{t('No reports match these filters.', 'لا توجد بلاغات مطابقة لهذه الفلاتر.')}</div></td></tr>}</tbody>
          </table></div>
          <div className="rc-pagination"><span>{t('Showing ', 'عرض ')}{number(total ? offset + 1 : 0, ar)}–{number(Math.min(offset + PAGE_SIZE, total), ar)} {t('of ', 'من ')}{number(total, ar)}</span>
            <div><button type="button" className="rc-btn small" disabled={!offset || listLoading} onClick={() => setOffset(v => Math.max(0, v - PAGE_SIZE))}>{t('Previous', 'السابق')}</button><button type="button" className="rc-btn small" disabled={offset + PAGE_SIZE >= total || listLoading} onClick={() => setOffset(v => v + PAGE_SIZE)}>{t('Next', 'التالي')}</button></div></div>
        </section>

        <div className="rc-bottom">
          <article className="rc-card rc-mini"><span className="rc-icon"><AdminIcon name="clock" size={22}/></span><small>{t('Oldest active report', 'أقدم بلاغ نشط')}</small><strong>{loading ? '…' : summary.oldestOpen == null ? t('None', 'لا يوجد') : duration(summary.oldestOpen, t, ar)}</strong><em>{t('Waiting since it was submitted', 'منذ تقديمه دون إغلاق')}</em></article>
          <article className="rc-card rc-mini"><span className="rc-icon"><AdminIcon name="target" size={22}/></span><small>{t('Average time to close', 'متوسط وقت الحل')}</small><strong>{loading ? '…' : duration(summary.avgClose, t, ar)}</strong><em>{t('Closed in last 30 days: ', 'أُغلقت خلال 30 يومًا: ') + number(summary.closedCount, ar)}</em></article>
          <article className="rc-card rc-mini"><span className="rc-icon"><AdminIcon name="smile" size={22}/></span><small>{t('Resolution rate', 'نسبة الحل')}</small><strong dir="ltr">{loading ? '…' : summary.resolutionRate == null ? '—' : summary.resolutionRate + '%'}</strong><em>{t('Of reports created in 30 days', 'من بلاغات آخر 30 يومًا')}</em></article>
          <section className="rc-card rc-volume"><CardTitle icon="chart" title={t('Report volume over time', 'حجم البلاغات عبر الوقت')} description={t('New reports per day (last 30 days)', 'عدد البلاغات الجديدة حسب اليوم (آخر 30 يومًا)')}/>
            {loading ? <div className="rc-empty">…</div> : <VolumeChart rows={summary.daily} ar={ar} t={t}/>}</section>
        </div>
      </div>

      <aside className="rc-side">
        <section className="rc-card"><CardTitle icon="layers" title={t('Category summary', 'ملخص التصنيفات')} description={t('Reports by category (last 30 days)', 'توزيع البلاغات حسب الفئة (آخر 30 يومًا)')}/>
          <div className="rc-donut-layout"><ul>{summary.categories.length ? summary.categories.slice(0, 6).map(([key, count], i) => <li key={key}><i style={{background: CATEGORY_COLORS[i % CATEGORY_COLORS.length]}}/><span>{categoryLabel(key)}</span><b>{number(count, ar)}</b><small dir="ltr">{Math.round(count / summary.recent30 * 100)}%</small></li>) : <li className="rc-muted">{t('No reports in the last 30 days.', 'لا توجد بلاغات خلال آخر 30 يومًا.')}</li>}</ul>
            <div className="rc-donut" style={{background: donut}}><div><strong>{number(summary.recent30, ar)}</strong><small>{t('reports', 'بلاغ')}</small></div></div></div></section>

        <section className="rc-card"><CardTitle icon="clock" title={t(`${TARGET_HOURS}-hour response target`, `هدف المعالجة خلال ${TARGET_HOURS} ساعة`)} description={t('Internal reference target, not a published SLA', 'هدف مرجعي داخلي وليس اتفاقية خدمة معلنة')}/>
          <div className="rc-sla"><div className="rc-sla-head"><span>{t('Closed within target', 'أُغلقت ضمن الهدف')}</span><strong dir="ltr">{targetRate == null ? '—' : targetRate + '%'}</strong></div><i><b style={{width: (targetRate || 0) + '%'}}/></i>
            <div className="rc-sla-stats"><div><AdminIcon name="check-circle" size={15}/><strong>{number(summary.withinTarget, ar)}</strong><small>{t('On time (30d)', 'ضمن الوقت (30 يومًا)')}</small></div><div className="warning"><AdminIcon name="clock" size={15}/><strong>{number(summary.nearing, ar)}</strong><small>{t('Nearing target', 'توشك على التأخر')}</small></div><div className="danger"><AdminIcon name="alert" size={15}/><strong>{number(summary.aging, ar)}</strong><small>{t('Exceeded', 'تجاوزت')}</small></div></div></div></section>

        <section className="rc-card"><CardTitle icon="chart" title={t('Most reported opportunities', 'أكثر الفرص إبلاغًا')} description={t('Opportunities with the most linked reports', 'الفرص التي ارتبطت بأكبر عدد من البلاغات')}/>
          {summary.issues.length ? <ol className="rc-rank">{summary.issues.map(([id, count], i) => <li key={id}><span>{number(i + 1, ar)}</span><strong title={titles[id] || ''}>{titles[id] || t('Opportunity ', 'فرصة ') + id.slice(0, 6)}</strong><b>{number(count, ar)}</b></li>)}</ol> : <div className="rc-empty small">{t('No reports linked to opportunities yet.', 'لا توجد بلاغات مرتبطة بفرص بعد.')}</div>}</section>

        <section className="rc-card"><CardTitle icon="users" title={t('Support team', 'فريق المعالجة') + ` (${number(assignees.length, ar)})`} description={t('Active reports assigned to each administrator', 'البلاغات النشطة المسندة لكل مسؤول')}/>
          {summary.workload.length ? <ul className="rc-team">{summary.workload.slice(0, 7).map(p => <li key={p.user_id} title={p.email + ' · ' + t('Active reports: ', 'بلاغات نشطة: ') + p.open}><span className="rc-initial">{p.email.slice(0, 1).toUpperCase()}<b>{number(p.open, ar)}</b></span><small>{p.email.split('@')[0]}</small></li>)}</ul> : <div className="rc-empty small">{t('No assignable administrators found.', 'لا يوجد مسؤولون متاحون للإسناد.')}</div>}</section>

        <section className="rc-card"><CardTitle icon="trend" title={t('Latest escalations', 'آخر التصعيدات')} description={t('Active high and urgent priority reports', 'البلاغات النشطة ذات الأولوية العالية والعاجلة')}/>
          {summary.escalations.length ? <ul className="rc-escalations">{summary.escalations.map(r => <li key={r.id}><button type="button" onClick={() => setEditing({row: r, patch: {}})}><span className="rc-escalate-icon"><AdminIcon name="trend" size={14}/></span><span><b dir="ltr">{shortId(r.id)}</b><strong>{firstLine(r.message)}</strong><span className={'rc-priority ' + r.priority}>{labels.priority[r.priority]}</span></span><small>{relative(r.created_at, ar)}</small></button></li>)}</ul> : <div className="rc-empty small">{t('No active high-priority reports.', 'لا توجد بلاغات نشطة عالية الأولوية.')}</div>}</section>
      </aside>
    </div>

    <p className="rc-footnote">{t('All figures are calculated from FORSA report records. Time to close uses the last update of resolved or closed reports.', 'كل الأرقام محسوبة من سجلات البلاغات الفعلية في فرصة. وقت الحل محسوب حتى آخر تحديث للبلاغات المحلولة أو المغلقة.')}{stats.total > stats.rows.length && ' ' + t(`Summaries use the latest ${STATS_LIMIT} reports.`, `الملخصات مبنية على أحدث ${STATS_LIMIT} بلاغ.`)}</p>

    {editing && <div className="overlay" onClick={() => setEditing(null)}><form className="rc-dialog" role="dialog" aria-modal="true" aria-label={t('Manage report', 'إدارة البلاغ')} onClick={e => e.stopPropagation()} onSubmit={saveEdit}>
      <div className="rc-dialog-head"><div><b dir="ltr">{shortId(editing.row.id)}</b><h2>{t('Manage report', 'إدارة البلاغ')}</h2><small>{t('Submitted ', 'أُرسل ')}{relative(editing.row.created_at, ar)}</small></div><button type="button" className="rc-more" onClick={() => setEditing(null)} aria-label={t('Close', 'إغلاق')}><AdminIcon name="close" size={16}/></button></div>
      <blockquote>{editing.row.message}</blockquote>
      {editing.row.opportunity_id && <p className="rc-muted">{t('Opportunity: ', 'الفرصة: ')}{titles[editing.row.opportunity_id] || editing.row.opportunity_id}</p>}
      <div className="rc-dialog-grid">
        {[['status', t('Status', 'الحالة'), labels.status], ['priority', t('Priority', 'الأولوية'), labels.priority]].map(([key, label, options]) => <label key={key}>{label}<select value={editing.patch[key] ?? editing.row[key] ?? ''} onChange={e => setEditing(v => ({...v, patch: {...v.patch, [key]: e.target.value}}))}>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>)}
        <label>{t('Category', 'الفئة')}<input list="rc-categories" maxLength={80} value={editing.patch.category ?? editing.row.category ?? 'general'} onChange={e => setEditing(v => ({...v, patch: {...v.patch, category: e.target.value}}))}/><datalist id="rc-categories">{Object.keys(categoryNames).map(k => <option key={k} value={k}>{categoryLabel(k)}</option>)}</datalist></label>
        <label>{t('Assignee', 'المسؤول')}<select value={editing.patch.assigned_to ?? editing.row.assigned_to ?? ''} onChange={e => setEditing(v => ({...v, patch: {...v.patch, assigned_to: e.target.value || null}}))}><option value="">{t('Unassigned', 'غير مسند')}</option>{assignees.map(a => <option key={a.user_id} value={a.user_id}>{a.email}</option>)}</select></label>
        <label className="wide">{t('Resolution note', 'ملاحظة المعالجة')}<textarea rows={3} maxLength={4000} value={editing.patch.resolution_note ?? editing.row.resolution_note ?? ''} onChange={e => setEditing(v => ({...v, patch: {...v.patch, resolution_note: e.target.value}}))}/></label>
      </div>
      <div className="rc-dialog-actions"><button type="button" className="rc-btn" onClick={() => setEditing(null)}>{t('Cancel', 'إلغاء')}</button><button className="rc-btn primary" disabled={busy === 'edit' || !Object.keys(editing.patch).length}>{busy === 'edit' ? t('Saving…', 'جارٍ الحفظ…') : t('Save changes', 'حفظ التغييرات')}</button></div>
    </form></div>}

    {creating && <div className="overlay" onClick={() => setCreating(null)}><form className="rc-dialog" role="dialog" aria-modal="true" aria-label={t('Create ticket', 'إنشاء تذكرة')} onClick={e => e.stopPropagation()} onSubmit={createTicket}>
      <div className="rc-dialog-head"><div><h2>{t('Create internal ticket', 'إنشاء تذكرة داخلية')}</h2><small>{t('Recorded as a report submitted by your account.', 'تُسجَّل كبلاغ مُرسل من حسابك.')}</small></div><button type="button" className="rc-more" onClick={() => setCreating(null)} aria-label={t('Close', 'إغلاق')}><AdminIcon name="close" size={16}/></button></div>
      <div className="rc-dialog-grid">
        <label className="wide">{t('Description', 'وصف المشكلة')}<textarea required minLength={5} maxLength={4000} rows={4} value={creating.message} onChange={e => setCreating(v => ({...v, message: e.target.value}))}/></label>
        <label>{t('Category', 'الفئة')}<select value={creating.category} onChange={e => setCreating(v => ({...v, category: e.target.value}))}>{Object.keys(categoryNames).filter(k => k !== 'content').map(k => <option key={k} value={k}>{categoryLabel(k)}</option>)}</select></label>
        <label>{t('Priority', 'الأولوية')}<select value={creating.priority} onChange={e => setCreating(v => ({...v, priority: e.target.value}))}>{Object.entries(labels.priority).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
      <div className="rc-dialog-actions"><button type="button" className="rc-btn" onClick={() => setCreating(null)}>{t('Cancel', 'إلغاء')}</button><button className="rc-btn primary" disabled={busy === 'create' || creating.message.trim().length < 5}>{busy === 'create' ? t('Creating…', 'جارٍ الإنشاء…') : t('Create ticket', 'إنشاء تذكرة')}</button></div>
    </form></div>}
  </div>;
}

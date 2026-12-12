import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const analytics = read('../app/analytics-dashboard.jsx');
const admin = read('../app/admin-console.jsx');
const css = read('../app/admin-reference.css');
const migration = read('../supabase/migrations/20261212013722_admin_analytics_reference_alignment.sql');
const pageCss = read('../app/admin-pages.css');

test('analytics page exposes reference periods, custom date range and refresh', () => {
  for (const value of ['Last 30 days','Last 3 months','Last 6 months','This year','analytics-date-range-panel','analytics-refresh-button']) assert.ok(analytics.includes(value), 'Missing: '+value);
  assert.ok(analytics.includes('p_start_date: customRange.from'));
  assert.ok(analytics.includes('p_end_date: customRange.to'));
});
test('period comparisons are event-based against the preceding equivalent period', () => {
  assert.ok(analytics.includes('growthFor'));
  assert.ok(analytics.includes('period_comparison'));
  assert.ok(migration.includes("'current', jsonb_build_object("));
  assert.ok(migration.includes("'previous', jsonb_build_object("));
});
test('country distribution uses normalized profile countries', () => {
  assert.ok(migration.includes('from public.profiles'));
  assert.ok(migration.includes("when 'egypt' then 'مصر'"));
  assert.ok(analytics.includes('Top countries by users'));
  assert.ok(analytics.includes('countryFlag'));
});
test('activity includes registration, saved opportunities, applications and admin audit', () => {
  for (const event of ['USER_REGISTERED','OPPORTUNITY_SAVED','APPLICATION_UPDATED','INSERT:OPPORTUNITIES']) assert.ok(migration.includes(event) || admin.includes(event), 'Missing: '+event);
  assert.ok(analytics.includes('Latest platform activity'));
});
test('provider acceptance is not presented as confirmed end-user delivery', () => {
  assert.ok(analytics.includes('Acceptance does not guarantee delivery'));
  assert.ok(analytics.includes('Provider acceptance is not proof of end-user delivery'));
});
test('trend chart uses smooth bezier curves and gradient areas', () => {
  assert.ok(admin.includes('export function TrendChart({rows=[]'));
  assert.ok(admin.includes('const linePath=k=>'));
  assert.ok(admin.includes("return path+' C '+middle"));
  assert.ok(admin.includes('linearGradient'));
  assert.ok(admin.includes('areaPath(k)'));
});
test('reference layout is compact and responsive', () => {
  assert.ok(css.includes('grid-template-columns:224px minmax(0,1fr)'));
  assert.ok(css.includes('--admin-nav-height:58px'));
  assert.ok(css.includes('.analytics-growth.positive'));
  assert.ok(css.includes('.analytics-country-name>i{display:inline'));
  assert.ok(css.includes('@media(max-width:620px)'));
});
test('admin analytics RPCs remain permission-gated and unavailable to anonymous callers', () => {
  assert.ok(migration.includes("forsa_private.has_admin_permission('dashboard.view')"));
  assert.ok(migration.includes('drop function if exists public.forsa_admin_dashboard(integer)'));
  assert.ok(migration.includes('revoke all on function public.forsa_admin_dashboard(integer, date, date) from public, anon'));
  assert.ok(migration.includes('revoke all on function public.forsa_admin_activity(integer) from public, anon'));
  const securityMigration = read('../supabase/migrations/20261212014354_admin_analytics_rpc_hardening.sql');
  assert.ok(securityMigration.includes('set schema forsa_private'));
  assert.ok(securityMigration.includes('security invoker'));
});


test('reference analytics uses a compact five-card row and balanced chart-to-insights ratio', () => {
  assert.ok(pageCss.includes('grid-template-columns:repeat(5,minmax(0,1fr))'));
  assert.ok(pageCss.includes('min-height:94px'));
  assert.ok(pageCss.includes('grid-template-columns:minmax(270px,.75fr) minmax(0,2.35fr)'));
  assert.ok(pageCss.includes('grid-template-columns:30px minmax(0,1fr) auto'));
  assert.ok(pageCss.includes('grid-template-columns:repeat(3,minmax(0,1fr))'));
});

test('reference toolbar places the date range before quick period choices and keeps the activity table compact', () => {
  assert.ok(analytics.indexOf('className="analytics-period-label"') < analytics.indexOf('className="analytics-periods"'));
  assert.ok(analytics.includes('activity.rows.slice(0, 3)'));
  assert.ok(pageCss.includes('.analytics-title h1{font-size:clamp(21px,1.7vw,24px)'));
});


test('analytics title includes the compact breadcrumb used in the reference header', () => {
  assert.ok(analytics.includes("analytics-breadcrumb"));
  assert.ok(analytics.includes("t('Dashboard', 'لوحة المتابعة')"));
  assert.ok(pageCss.includes('padding-inline:18px 36px'));
  assert.ok(pageCss.includes('html[dir=rtl] .admin-shell .admin-analytics-page .analytics-breadcrumb svg{transform:rotate(180deg)}'));
});

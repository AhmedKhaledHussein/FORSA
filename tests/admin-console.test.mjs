import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const admin = read('../app/admin-console.jsx');
const workspace = read('../app/workspace-tools.jsx');
const home = read('../app/home-client.jsx');
const profileBuilder = read('../app/profile-builder.jsx');

test('opportunity operations use secure paginated RPCs and explicit review decisions', () => {
  assert.ok(admin.includes('export function AdminOpportunityTable'));
  assert.ok(admin.includes("db.rpc('forsa_admin_opportunities'"));
  assert.ok(admin.includes("db.rpc('forsa_admin_bulk_opportunities'"));
  assert.ok(admin.includes("db.rpc('forsa_admin_review_opportunity'"));
  assert.ok(admin.includes("decision:'request_changes'"));
});

test('homepage CMS separates draft save from publish and supports version restore', () => {
  assert.ok(admin.includes("db.rpc('forsa_admin_save_homepage_draft'"));
  assert.ok(admin.includes("db.rpc('forsa_admin_publish_homepage'"));
  assert.ok(admin.includes("db.rpc('forsa_admin_discard_homepage_drafts'"));
  assert.ok(admin.includes("db.rpc('forsa_admin_restore_homepage_version'"));
});

test('reports can be assigned to database-backed administrators', () => {
  const reports = read('../app/reports-center.jsx');
  assert.ok(reports.includes("db.rpc('forsa_admin_assignees'"));
  assert.ok(reports.includes("db.rpc('forsa_admin_update_report'"));
  assert.ok(reports.includes("p_assigned_to: value('assigned_to') || null"));
});

test('source registry distinguishes metadata from configured ingestion', () => {
  assert.ok(admin.includes('automated fetching is not configured'));
  assert.ok(workspace.includes('source_owner'));
  assert.ok(workspace.includes('source_type'));
});

test('admin audit feed includes notification campaign actions', () => {
  assert.ok(admin.includes("db.rpc('forsa_admin_activity'"));
  const sql = read('../supabase/migrations/20261211201419_admin_unified_audit_feed.sql');
  assert.ok(sql.includes('public.notification_audit_logs'));
});

test('admin navigation exposes permission-filtered tasks inside descriptive sections', () => {
  assert.ok(home.includes('admin-header-search'));
  assert.ok(home.includes('admin-section-nav'));
  assert.ok(home.includes('admin-nav-group-toggle'));
  assert.ok(home.includes('admin-nav-link'));
  assert.ok(home.includes('aria-expanded={open}'));
  assert.ok(home.includes('isAdminGroupOpen(key)'));
  assert.ok(home.includes('itemDescription'));
  assert.ok(home.includes('admin-hub-tabs'));
  assert.ok(home.includes('pages.filter(canAdminPage)'));
  for (const page of ['admin-skills','admin-languages','admin-education','admin-majors']) {
    assert.ok(home.includes(page));
  }
});

test('opportunities support reversible archive and restore actions', () => {
  const sql = read('../supabase/migrations/20261211201822_admin_opportunity_archive.sql');
  assert.ok(sql.includes("'archived'::text"));
  assert.ok(sql.includes("p_action not in ('suspend','request_review','expire','archive','restore')"));
  assert.ok(admin.includes("bulk('archive')"));
  assert.ok(admin.includes("bulk('restore')"));
});

test('roles directory uses a server-side staff-only filter', () => {
  assert.ok(workspace.includes("p_role:rolesOnly?'staff':''"));
  const sql = read('../supabase/migrations/20261211202123_admin_user_directory_staff_filter.sql');
  assert.ok(sql.includes("p_role='staff' and coalesce(m.role,'user')<>'user'"));
});

test('user directory exposes complete profile and last sign-in fields', () => {
  const sql = read('../supabase/migrations/20261211202345_admin_user_directory_profile_details.sql');
  for (const field of ['major text','skills text','languages text','experience_years integer','graduation_year integer','last_sign_in_at timestamptz']) {
    assert.ok(sql.includes(field));
  }
  const profileDetail = read('../app/admin-user-profile-detail.jsx');
  const profileMigration = read('../supabase/migrations/20261212065451_profile_admin_matching_privacy.sql');
  assert.ok(profileDetail.includes('account.last_sign_in_at'));
  assert.ok(profileDetail.includes('details?.skills'));
  assert.ok(profileDetail.includes('details.education') && profileDetail.includes('details.certifications'));
  assert.ok(profileDetail.includes('details.links'));
  assert.ok(profileMigration.includes('forsa_admin_user_profile_details'));
});

test('editors can resubmit opportunities after requested corrections', () => {
  const sql = read('../supabase/migrations/20261211202554_admin_editor_changes_and_directory_acl.sql');
  assert.ok(sql.includes("'changes_requested'::text"));
  assert.ok(sql.includes('opportunities_authenticated_update'));
});

test('data quality report lists duplicate opportunity records', () => {
  const sql = read('../supabase/migrations/20261211203012_admin_quality_duplicate_records.sql');
  assert.ok(sql.includes("'possible_duplicate'"));
  assert.ok(sql.includes('d.title_key'));
});

test('admin RPCs are not executable by anonymous callers', () => {
  const sql = read('../supabase/migrations/20261211202811_restrict_admin_rpc_execute.sql');
  assert.ok(sql.includes('revoke all on function public.%I(%s) from public, anon'));
  assert.ok(sql.includes('grant execute on function public.%I(%s) to authenticated'));
});

test('admin overview exposes correction backlog and archive counts', () => {
  const sql = read('../supabase/migrations/20261211202700_admin_dashboard_review_states.sql');
  assert.ok(sql.includes("'opportunities_changes_requested'"));
  assert.ok(sql.includes("'opportunities_archived'"));
  assert.ok(admin.includes("archived:t('Archived','مؤرشفة')"));
});

test('opportunity selection is cleared when the active filters or page change', () => {
  assert.ok(admin.includes('setSelected([])},[status,category,search,offset]'));
});

test('course opportunities remain reachable from the opportunities section', () => {
  assert.ok(home.includes("['admin-opportunities','admin-review','admin-courses']"));
});

test('source owner writes an empty string instead of null when unassigned', () => {
  assert.ok(workspace.includes('data.source_owner=draft.source_owner.trim()'));
  assert.ok(!workspace.includes('data.source_owner=draft.source_owner.trim()||null'));
});

test('master data catalog drives profile and opportunity field suggestions', () => {
  assert.ok(profileBuilder.includes("catalogOptions('education_level')"));
  assert.ok(profileBuilder.includes("db.from('skill_catalog')"));
  assert.ok(profileBuilder.includes("db.from('skill_relations')"));
  assert.ok(profileBuilder.includes('is_custom:true'));
  assert.ok(profileBuilder.includes("catalogOptions('language')"));
  assert.ok(profileBuilder.includes("catalogOptions('major')"));
  assert.ok(home.includes("const ProfileBuilder=dynamic(()=>import('./profile-builder'))"));
  assert.ok(home.includes('categoryCatalog.filter(x=>x.enabled)'));
});

test('enabled category master data drives public discovery and custom category routes', () => {
  assert.ok(home.includes("const activeCategories=categoryCatalog.length?categoryCatalog.filter(x=>x.enabled).map(x=>x.name):cats"));
  assert.ok(home.includes("if(c&&!categoryPaths[c])params.set('category',c)"));
  assert.ok(home.includes('activeCategories.map(c=>'));
  assert.ok(home.includes("descriptions[c]?.[ar?1:0]"));
});

test('admin opportunity filters use the same dynamic category catalog', () => {
  assert.ok(admin.includes('(categories||['));
  assert.ok(home.includes('categories={activeCategories}'));
});

test('admin overview uses live dashboard extras for active users and recent opportunities', () => {
  const sql = read('../supabase/migrations/20261211205527_admin_dashboard_recent_activity.sql');
  assert.ok(sql.includes("'users_active'"));
  assert.ok(sql.includes("'recent_opportunities'"));
  assert.ok(sql.includes('last_sign_in_at'));
  assert.ok(sql.includes('order by created_at desc'));
  assert.ok(admin.includes("db.rpc('forsa_admin_dashboard_extras'"));
});

test('admin overview follows the reference dashboard composition with real status distribution', () => {
  assert.ok(admin.includes('admin-dashboard-main-grid'));
  assert.ok(admin.includes('admin-dashboard-bottom-grid'));
  assert.ok(admin.includes('OpportunityDonut'));
  assert.ok(admin.includes('RecentOpportunitiesPanel'));
  assert.ok(admin.includes('AdminOperationsStatus'));
  assert.ok(admin.includes("data?.opportunities_by_status||[]"));
  assert.ok(admin.includes("extras?.recent_opportunities||[]"));
});

test('dashboard quick actions navigate to existing admin workflows', () => {
  for (const page of ['admin-roles','admin-notifications','admin-review','admin-opportunities']) {
    assert.ok(admin.includes("go('"+page+"')"));
  }
});

test('dashboard notification rate is calculated from recorded provider outcomes', () => {
  assert.ok(admin.includes('Number(n.accepted||0)+Number(n.failed||0)+Number(n.uncertain||0)'));
  assert.ok(admin.includes("t('Provider acceptance rate','نسبة قبول مزود الإشعارات')"));
  assert.ok(admin.includes('No opportunities have been added yet'));
});

test('reference admin layout isolates public CTA styles and uses logical grid areas',()=>{
 const css=read('../app/admin-reference.css');
 const experience=read('../app/experience.css');
 assert.ok(experience.includes(':not(.admin-stat-card):not(.admin-button):not(.admin-link):not(.admin-action-list button)'));
 assert.ok(css.includes('grid-template-areas:"distribution trend tasks"'));
 assert.ok(css.includes('grid-template-areas:"recent activity system"'));
 assert.ok(css.includes('.admin-nav-label{width:auto'));
 assert.ok(css.includes('section.admin-card{margin:0'));
 assert.ok(read('../app/layout.jsx').includes("import './admin-reference.css'"));
 assert.ok(admin.includes('const visibleActions=actions.filter'));
 assert.ok(admin.includes('Number(r[k])||0'));
});

test('platform typography separates the Arabic UI from the existing brand font',()=>{
 const css=read('../app/typography.css');
 assert.ok(css.includes('--ui-font-ar:var(--forsa-platform-font'));
 assert.ok(css.includes('IBM Plex Sans Arabic'));
 assert.ok(css.includes('--brand-font-ar:var(--forsa-brand-arabic-font),Alexandria'));
 assert.ok(css.includes('.brand b'));
 assert.ok(read('../app/layout.jsx').includes("import './typography.css'"));
 assert.ok(admin.includes('id="admin-report-period"'));
 assert.ok(admin.includes('className="admin-period-select"'));
 assert.ok(css.includes('text-align:right'));
});

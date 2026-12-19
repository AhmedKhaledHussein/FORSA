import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolveRoute} from '../lib/routes.mjs';import {safeDestination} from '../lib/pwa.mjs';import {shouldShowNotificationOnboarding} from '../lib/notifications-client.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('notification center routes resolve',()=>{assert.equal(resolveRoute('/admin/notifications').page,'admin-notifications');assert.equal(resolveRoute('/workspace/notifications').page,'notifications');assert.equal(safeDestination('//evil.example'),'/workspace/notifications')});
test('first app launch asks for notification consent only when supported and not already enabled',()=>{
 const base={installed:true,supported:true,permission:'default',configured:true,deviceRegistered:false,pushEnabled:false,dismissed:false};
 assert.equal(shouldShowNotificationOnboarding(base),true);
 assert.equal(shouldShowNotificationOnboarding({...base,installed:false}),false);
 assert.equal(shouldShowNotificationOnboarding({...base,supported:false}),false);
 assert.equal(shouldShowNotificationOnboarding({...base,configured:false}),false);
 assert.equal(shouldShowNotificationOnboarding({...base,permission:'denied'}),false);
 assert.equal(shouldShowNotificationOnboarding({...base,permission:'granted',deviceRegistered:true,pushEnabled:true}),false);
 assert.equal(shouldShowNotificationOnboarding({...base,permission:'granted',deviceRegistered:true,pushEnabled:false}),true);
 assert.equal(shouldShowNotificationOnboarding({...base,dismissed:true}),false);
});
test('notification schema denies browser access to subscription data and worker RPCs',()=>{const sql=read('supabase/notification_core.sql');assert.ok(sql.includes('alter table public.push_subscriptions enable row level security'));assert.ok(sql.includes('revoke all on public.push_subscriptions from public,anon,authenticated'));assert.ok(sql.includes('grant update(read_at,deleted_at,clicked_at)'));assert.ok(sql.includes('revoke all on function public.forsa_claim_notification_recipients(integer) from public,anon,authenticated'));assert.ok(sql.includes('for update of r skip locked'));assert.ok(sql.includes("status='uncertain'"));});
test('worker sends the authored localized title and body in encrypted Web Push payloads',()=>{const s=read('supabase/functions/forsa-notifications/index.ts'),sw=read('scripts/service-worker.template.js'),ui=read('app/notification-ui.jsx'),center=read('app/notification-center.jsx');assert.ok(s.includes("select('user_id,campaign_id,deleted_at,title,body')"));assert.ok(s.includes('title:n.title,body:n.body'));assert.ok(s.includes("npm:web-push@3.6.7"));assert.ok(s.includes('webpush.generateRequestDetails'));assert.ok(s.includes('svc.auth.getUser(token)'));assert.ok(s.includes('await admin(uid)'));assert.ok(s.includes("redirect:'error'"));assert.ok(s.includes("if([404,410].includes(response.status))"));assert.ok(s.includes("env('FORSA_VAPID_PRIVATE_KEY')"));assert.ok(sw.includes('showNotification(title,{body,icon:'));assert.ok(sw.includes('data.title'));assert.ok(sw.includes('data.body'));assert.ok(!sw.includes('FORSA | فرصة'));assert.ok(!sw.includes('لديك تنبيه جديد'));assert.ok(center.includes("draft['title_' + previewLang]"));assert.ok(center.includes("draft['body_' + previewLang]"));assert.ok(!ui.includes('FORSA | فرصة'));assert.ok(!ui.includes('Sensitive content remains in your account.'));assert.ok(!ui.includes('Full message details are visible only after sign-in.'));assert.ok(!s.includes('console.log'));});
test('push subscription permission is explicit and logout revokes local subscription',()=>{const c=read('lib/notifications-client.mjs'),p=read('app/home-client.jsx');assert.ok(c.includes('Notification.requestPermission()'));assert.ok(c.includes('navigator.serviceWorker.ready'));assert.ok(c.includes('owner()!==user.id'));assert.ok(c.includes('await sub.unsubscribe()'));assert.ok(p.includes('await releaseOnLogout(db,user)'));assert.ok(p.includes('<NotificationBell'));assert.ok(p.includes('<NotificationOnboarding'));assert.ok(read('app/notification-ui.jsx').includes('sessionStorage.setItem(dismissKey.current,\'dismissed\')'));});
test('deadline reminders use a unique dedupe key and explicit consent',()=>{const sql=read('supabase/notification_automation.sql');assert.ok(sql.includes("p.push_enabled and p.opportunity_alerts and p.deadline_reminders"));assert.ok(sql.includes("'deadline:'||opportunity_id"));assert.ok(sql.includes('on conflict(user_id,dedupe_key) do nothing'));});
test('untargeted notification audiences use the database JSON null default instead of inserting SQL NULL',()=>{const edge=read('supabase/functions/forsa-notifications/index.ts'),sql=read('supabase/notification_core.sql');assert.ok(edge.includes('audience_kind:kind,...(target===null?{}:{audience_value:target})'));assert.ok(sql.includes("audience_value jsonb not null default 'null'::jsonb"));assert.ok(sql.includes("when 'all' then true"));});

test('header notification popover is viewport-anchored, animated and isolated from the admin preview',()=>{
 const ui=readFileSync(new URL('../app/notification-ui.jsx',import.meta.url),'utf8');
 const bell=ui.slice(ui.indexOf('export function NotificationBell'),ui.indexOf('export function NotificationSettings'));
 const pwa=read('app/pwa.css'),styles=read('app/notifications.css');
 assert.ok(bell.includes('items.slice(0,3)'));
 assert.ok(bell.includes("update(item.id,'click')"));
 assert.ok(bell.includes('safeDestination(item.destination)'));
 assert.ok(bell.includes("go('notifications')"));
 assert.ok(bell.includes('aria-expanded={open}'));
 assert.ok(bell.includes('createPortal('));
 assert.ok(bell.includes('getBoundingClientRect()'));
 assert.ok(bell.includes('getNotificationPanelPosition'));
 assert.ok(bell.includes('<Glass className={\\'notification-bell-panel'));
 assert.ok(bell.includes('viewportWidth:window.innerWidth'));
 assert.ok(!bell.includes('viewport?.offsetTop'));
 assert.ok(bell.includes('window.visualViewport'));
 assert.ok(bell.includes('panelRef.current?.contains(event.target)'));
 assert.ok(!bell.includes('className="notification-preview"'));
 assert.ok(pwa.includes('.notification-popover'));
 assert.ok(!pwa.includes('.notification-preview{'));
 assert.ok(styles.includes('.notification-bell-panel.is-open'));
 assert.ok(styles.includes('transform:translateY(0) scale(1)'));
 assert.ok(styles.includes('prefers-reduced-motion:reduce'));
 assert.ok(styles.includes('.notification-preview{min-height:180px;border-radius:20px;background:linear-gradient'));
 assert.ok(bell.indexOf('navigate(destination)')<bell.indexOf("update(item.id,'click')"),'navigation must not wait for the read-status update');
});


test('workspace notification center matches the four-tab dashboard structure and keeps live notification actions',()=>{
 const ui=read('app/notification-ui.jsx'),styles=read('app/notifications.css'),home=read('app/home-client.jsx');
 for(const token of ['Notification center','Notification settings','Connected devices','Upcoming deadlines','totalCount','notificationDayLabel','Mark all as read','Mark as unread','safeDestination(path)','NotificationDeadlineList','useNotificationSettings'])assert.ok(ui.includes(token),token);
 assert.ok(ui.includes("role=\"tablist\""));
 assert.ok(ui.includes("role=\"menu\""));
 assert.ok(ui.includes("inbox.update(id,kind)"));
 assert.ok(home.includes('deadlineRemindersEnabled={!!prefs.deadline_reminders}'));
 assert.ok(home.includes('onOpenDeadline={openDetail}'));
 for(const selector of ['.nc-center-tabs','.nc-center-stats','.nc-notification-row','.nc-summary-grid','.nc-device-list'])assert.ok(styles.includes(selector),selector);
 assert.ok(styles.includes('@media(max-width:760px)'));
 assert.ok(styles.includes('@media(max-width:440px)'));
 assert.ok(styles.includes('var(--surface)')&&styles.includes('var(--accent)'));
});

test('notification preferences and connected devices are separated into dedicated tabs without removing account settings controls',()=>{
 const ui=read('app/notification-ui.jsx'),home=read('app/home-client.jsx');
 assert.ok(ui.includes('view="all"'));
 assert.ok(ui.includes('view="preferences"'));
 assert.ok(ui.includes('view="devices"'));
 for(const key of ['opportunity_alerts','application_alerts','system_alerts','marketing_alerts','deadline_reminders','quiet_start','quiet_end','timezone','reminder_hours'])assert.ok(ui.includes(key),key);
 assert.ok(ui.includes('revokeDevice(db,user,d.id)'));
 assert.ok(home.includes('<NotificationSettings key={user.id} db={db} user={user} t={t} pwa={pwa}/>'));
});

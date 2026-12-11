
-- Additive notification schema; private push endpoints and secrets never exposed to browser roles.
create table public.notification_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 push_enabled boolean not null default false,
 opportunity_alerts boolean not null default true,
 application_alerts boolean not null default true,
 system_alerts boolean not null default true,
 marketing_alerts boolean not null default false,
 deadline_reminders boolean not null default true,
 reminder_hours integer[] not null default array[168,72,24,1],
 quiet_start time, quiet_end time, timezone text not null default 'UTC',
 updated_at timestamptz not null default now(),
 check ((quiet_start is null)=(quiet_end is null)),
 check (quiet_start is null or quiet_start<>quiet_end),
 check (reminder_hours <@ array[168,72,24,1]::integer[])
);
create table public.app_installations (
 user_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null,
 platform text not null check (platform in ('ios','android','desktop','other')),
 evidence text not null check (evidence in ('standalone','appinstalled')),
 origin text not null check(length(origin)<=255),
 first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now(),
 primary key (user_id,device_id,origin)
);
create table public.push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null, endpoint text not null unique check (length(endpoint) between 20 and 2048),
 p256dh text not null check(length(p256dh) between 80 and 100),
 auth_key text not null check(length(auth_key) between 20 and 32),
 platform text not null check(platform in ('ios','android','desktop','other')),
 origin text not null check(length(origin)<=255),
 standalone boolean not null default false,
 valid boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 invalidated_at timestamptz,
 unique(user_id,device_id,origin)
);
create index push_subscriptions_owner_valid on public.push_subscriptions(user_id,valid);
create table public.notification_campaigns (
 id uuid primary key default gen_random_uuid(), request_key uuid not null,
 created_by uuid references auth.users(id) on delete set null,
 title_en text not null check(length(title_en) between 1 and 100), title_ar text not null check(length(title_ar) between 1 and 100),
 body_en text not null check(length(body_en) between 1 and 500), body_ar text not null check(length(body_ar) between 1 and 500),
 destination text not null default '/workspace/notifications' check(length(destination)<=512 and left(destination,1)='/' and left(destination,2)<>'//'),
 category text not null check(category in ('opportunity','application','system','marketing')),
 audience_kind text not null check(audience_kind in ('all','ios','android','desktop','installed_mobile','user','users','country','major','education','interest','saved','deadline')),
 audience_value jsonb not null default 'null'::jsonb,
 priority text not null default 'normal' check(priority in ('low','normal','high')),
 status text not null default 'draft' check(status in ('draft','scheduled','queued','completed','canceled','expired')),
 scheduled_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '1 day',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(expires_at>scheduled_at),unique(created_by,request_key)
);
create index notification_campaigns_due on public.notification_campaigns(status,scheduled_at);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 campaign_id uuid references public.notification_campaigns(id) on delete set null,
 title text not null check(length(title) between 1 and 100),
 body text not null check(length(body) between 1 and 500), destination text not null default '/workspace/notifications',
 category text not null check(category in ('opportunity','application','system','marketing')),
 language text not null default 'en' check(language in ('ar','en')),
 dedupe_key text not null, created_at timestamptz not null default now(), read_at timestamptz, deleted_at timestamptz, clicked_at timestamptz, expires_at timestamptz,
 unique(user_id,dedupe_key)
);
create index notifications_owner_unread on public.notifications(user_id,created_at desc) where deleted_at is null;
create table public.notification_recipients (
 id uuid primary key default gen_random_uuid(),
 campaign_id uuid references public.notification_campaigns(id) on delete cascade,
 notification_id uuid not null references public.notifications(id) on delete cascade,
 subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','sending','accepted','failed','invalid','canceled','expired','uncertain')),
 attempts integer not null default 0 check(attempts between 0 and 5),
 next_attempt_at timestamptz not null default now(), claimed_at timestamptz, finished_at timestamptz,
 last_http_status integer, last_error text check(length(last_error)<=100),
 unique(notification_id,subscription_id)
);
create index notification_recipients_due on public.notification_recipients(status,next_attempt_at);
create index notification_recipients_campaign on public.notification_recipients(campaign_id,status);
create table public.notification_delivery_logs (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references public.notification_recipients(id) on delete cascade,
 outcome text not null check(outcome in ('accepted','retry','failed','invalid','uncertain','canceled','expired')),
 http_status integer, attempt integer not null, created_at timestamptz not null default now()
);
create table public.notification_templates (
 id uuid primary key default gen_random_uuid(), template_key text not null unique,
 category text not null check(category in ('opportunity','application','system','marketing')),
 title_en text not null, title_ar text not null, body_en text not null, body_ar text not null
);
create table public.notification_audit_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
 campaign_id uuid references public.notification_campaigns(id) on delete set null,
 action text not null, created_at timestamptz not null default now()
);
create table public.notification_rate_limits (
 user_id uuid not null references auth.users(id) on delete cascade,
 action text not null, bucket timestamptz not null, hits integer not null default 1,
 primary key(user_id,action,bucket)
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from public,anon,authenticated;
grant select,insert,update,delete on public.notification_preferences to service_role;
alter table public.app_installations enable row level security;
revoke all on public.app_installations from public,anon,authenticated;
grant select,insert,update,delete on public.app_installations to service_role;
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public,anon,authenticated;
grant select,insert,update,delete on public.push_subscriptions to service_role;
alter table public.notification_campaigns enable row level security;
revoke all on public.notification_campaigns from public,anon,authenticated;
grant select,insert,update,delete on public.notification_campaigns to service_role;
alter table public.notifications enable row level security;
revoke all on public.notifications from public,anon,authenticated;
grant select,insert,update,delete on public.notifications to service_role;
alter table public.notification_recipients enable row level security;
revoke all on public.notification_recipients from public,anon,authenticated;
grant select,insert,update,delete on public.notification_recipients to service_role;
alter table public.notification_delivery_logs enable row level security;
revoke all on public.notification_delivery_logs from public,anon,authenticated;
grant select,insert,update,delete on public.notification_delivery_logs to service_role;
alter table public.notification_templates enable row level security;
revoke all on public.notification_templates from public,anon,authenticated;
grant select,insert,update,delete on public.notification_templates to service_role;
alter table public.notification_audit_logs enable row level security;
revoke all on public.notification_audit_logs from public,anon,authenticated;
grant select,insert,update,delete on public.notification_audit_logs to service_role;
alter table public.notification_rate_limits enable row level security;
revoke all on public.notification_rate_limits from public,anon,authenticated;
grant select,insert,update,delete on public.notification_rate_limits to service_role;
grant select on public.notifications to authenticated;
grant update(read_at,deleted_at,clicked_at) on public.notifications to authenticated;
create policy notification_own_read on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notification_own_update on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
-- Device data, consent and all administration are available only via authenticated Edge Function.
create function public.forsa_notification_rate(p_user uuid,p_action text,p_limit integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.notification_rate_limits(user_id,action,bucket) values(p_user,p_action,date_trunc('minute',now()))
 on conflict(user_id,action,bucket) do update set hits=public.notification_rate_limits.hits+1
 returning hits into n;
 return n<=p_limit;
end $$;
create function public.forsa_prepare_notification_campaigns(p_limit integer default 5)
returns integer language plpgsql security invoker set search_path='' as $$
declare c public.notification_campaigns%rowtype; n integer:=0;
begin
 update public.notification_campaigns set status='expired',updated_at=now() where status in ('draft','scheduled') and expires_at<=now();
 for c in select * from public.notification_campaigns where status='scheduled' and scheduled_at<=now() and expires_at>now() order by scheduled_at limit least(greatest(p_limit,1),10) for update skip locked loop
  -- Do not process campaigns created by accounts whose admin access has been removed.
  if not exists(select 1 from public.admin_members a where a.user_id=c.created_by and a.role in ('admin','super_admin')) then
   update public.notification_campaigns set status='canceled',updated_at=now() where id=c.id; continue;
  end if;
  with eligible as (
    select distinct s.user_id,coalesce(up.language,'en') as language
    from public.push_subscriptions s
    join public.notification_preferences p on p.user_id=s.user_id
    left join public.user_preferences up on up.user_id=s.user_id
    left join public.profiles pr on pr.user_id=s.user_id
    where s.valid and p.push_enabled and case c.category when 'opportunity' then p.opportunity_alerts when 'application' then p.application_alerts when 'system' then p.system_alerts when 'marketing' then p.marketing_alerts else false end
    and case c.audience_kind
     when 'all' then true
     when 'ios' then s.platform='ios'
     when 'android' then s.platform='android'
     when 'desktop' then s.platform='desktop'
     when 'installed_mobile' then s.platform in ('ios','android') and s.standalone
     when 'user' then to_jsonb(s.user_id::text)=c.audience_value
     when 'users' then c.audience_value ? s.user_id::text
     when 'country' then to_jsonb(lower(pr.country))=c.audience_value
     when 'major' then to_jsonb(lower(pr.major))=c.audience_value
     when 'education' then to_jsonb(lower(pr.education_level))=c.audience_value
     when 'interest' then to_jsonb(pr.preferred_category)=c.audience_value
     when 'saved' then exists(select 1 from public.saved_opportunities so where so.user_id=s.user_id and to_jsonb(so.opportunity_id::text)=c.audience_value)
     when 'deadline' then exists(select 1 from public.saved_opportunities so join public.opportunities o on o.id=so.opportunity_id where so.user_id=s.user_id and o.status='active' and o.last_verified_at is not null and o.deadline_at>now() and o.deadline_at<=now()+interval '7 days')
     else false end
  )
  insert into public.notifications(user_id,campaign_id,title,body,destination,category,language,dedupe_key,expires_at)
  select user_id,c.id,case when language='ar' then c.title_ar else c.title_en end,case when language='ar' then c.body_ar else c.body_en end,c.destination,c.category,case when language='ar' then 'ar' else 'en' end,'campaign:'||c.id::text,c.expires_at from eligible
  on conflict(user_id,dedupe_key) do nothing;
  insert into public.notification_recipients(campaign_id,notification_id,subscription_id)
  select c.id,n.id,s.id from public.notifications n join public.push_subscriptions s on s.user_id=n.user_id and s.valid
  where n.campaign_id=c.id and case c.audience_kind when 'ios' then s.platform='ios' when 'android' then s.platform='android' when 'desktop' then s.platform='desktop' when 'installed_mobile' then s.platform in ('ios','android') and s.standalone else true end
  on conflict(notification_id,subscription_id) do nothing;
  update public.notification_campaigns set status='queued',updated_at=now() where id=c.id;n:=n+1;
 end loop;
 return n;
end $$;
create function public.forsa_claim_notification_recipients(p_limit integer default 10)
returns table(recipient_id uuid,subscription_id uuid,notification_id uuid,endpoint text,p256dh text,auth_key text,language text,category text,destination text,attempt integer,expires_at timestamptz,priority text)
language plpgsql security invoker set search_path='' as $$
begin
 -- Do not blindly retry interrupted sends: their delivery is unknown.
 update public.notification_recipients r set status='uncertain',finished_at=now(),last_error='Worker interrupted; delivery unknown' where r.status='sending' and r.claimed_at<now()-interval '5 minutes';
 update public.notification_recipients r set status='expired',finished_at=now() from public.notifications n where r.notification_id=n.id and r.status='pending' and n.expires_at<=now();
 update public.notification_recipients r set status='canceled',finished_at=now() from public.push_subscriptions s,public.notifications n where r.subscription_id=s.id and r.notification_id=n.id and r.status='pending' and (not s.valid or s.user_id<>n.user_id or exists(select 1 from public.notification_campaigns c where c.id=r.campaign_id and c.status in ('canceled','expired')) or not exists(select 1 from public.notification_preferences p where p.user_id=s.user_id and p.push_enabled and case n.category when 'opportunity' then p.opportunity_alerts when 'application' then p.application_alerts when 'system' then p.system_alerts when 'marketing' then p.marketing_alerts else false end));
 return query with selected as (
  select r.id from public.notification_recipients r join public.notifications n on n.id=r.notification_id join public.push_subscriptions s on s.id=r.subscription_id join public.notification_preferences p on p.user_id=s.user_id
  where r.status='pending' and r.next_attempt_at<=now() and r.attempts<5 and s.valid and s.user_id=n.user_id and (n.expires_at is null or n.expires_at>now())
  and (p.quiet_start is null or not(case when p.quiet_start<p.quiet_end then (now() at time zone p.timezone)::time>=p.quiet_start and (now() at time zone p.timezone)::time<p.quiet_end else (now() at time zone p.timezone)::time>=p.quiet_start or (now() at time zone p.timezone)::time<p.quiet_end end))
  order by r.next_attempt_at limit least(greatest(p_limit,1),25) for update of r skip locked
 ), claimed as (
  update public.notification_recipients r set status='sending',attempts=r.attempts+1,claimed_at=now() from selected q where r.id=q.id returning r.*
 )
 select q.id,s.id,n.id,s.endpoint,s.p256dh,s.auth_key,n.language,n.category,n.destination,q.attempts,n.expires_at,coalesce(c.priority,'normal') from claimed q join public.notifications n on n.id=q.notification_id join public.push_subscriptions s on s.id=q.subscription_id left join public.notification_campaigns c on c.id=q.campaign_id;
end $$;
create function public.forsa_finish_notification_recipient(p_id uuid,p_attempt integer,p_status text,p_http integer,p_error text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare r public.notification_recipients%rowtype; outcome text;
begin
 if p_status not in ('accepted','pending','failed','invalid','uncertain','canceled','expired') then raise exception 'Invalid outcome';end if;
 select * into r from public.notification_recipients where id=p_id and status='sending' and attempts=p_attempt for update;
 if not found then return false;end if;
 outcome:=case when p_status='pending' and p_attempt>=5 then 'failed' else p_status end;
 update public.notification_recipients set status=outcome,finished_at=case when outcome='pending' then null else now() end,next_attempt_at=case when outcome='pending' then now()+make_interval(mins=>least(60,5*p_attempt*p_attempt)) else next_attempt_at end,last_http_status=p_http,last_error=left(p_error,100) where id=p_id;
 insert into public.notification_delivery_logs(recipient_id,outcome,http_status,attempt) values(p_id,case when outcome='pending' then 'retry' else outcome end,p_http,p_attempt);
 if outcome='invalid' then update public.push_subscriptions set valid=false,invalidated_at=now() where id=r.subscription_id;end if;
 return true;
end $$;
create function public.forsa_complete_notification_campaigns()
returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 update public.notification_campaigns c set status='completed',updated_at=now() where c.status='queued' and not exists(select 1 from public.notification_recipients r where r.campaign_id=c.id and r.status in ('pending','sending'));
 get diagnostics n=row_count;return n;
end $$;
create function public.forsa_notification_metrics()
returns jsonb language sql security invoker set search_path='' as $$
select jsonb_build_object(
 'detected_installs',(select count(*) from public.app_installations),
 'valid_devices',(select count(*) from public.push_subscriptions where valid),
 'invalid_devices',(select count(*) from public.push_subscriptions where not valid),
 'opted_in_users',(select count(*) from public.notification_preferences where push_enabled),
 'ios',(select count(*) from public.push_subscriptions where valid and platform='ios'),
 'android',(select count(*) from public.push_subscriptions where valid and platform='android'),
 'desktop',(select count(*) from public.push_subscriptions where valid and platform='desktop'),
 'accepted',(select count(*) from public.notification_recipients where status='accepted'),
 'failed',(select count(*) from public.notification_recipients where status in ('failed','invalid')),
 'uncertain',(select count(*) from public.notification_recipients where status='uncertain'),
 'pending',(select count(*) from public.notification_recipients where status in ('pending','sending')),
 'clicks',(select count(*) from public.notifications where clicked_at is not null),
 'inbox_notifications',(select count(*) from public.notifications)
)
$$;
revoke all on function public.forsa_notification_rate(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.forsa_notification_rate(uuid,text,integer) to service_role;
revoke all on function public.forsa_prepare_notification_campaigns(integer) from public,anon,authenticated;
grant execute on function public.forsa_prepare_notification_campaigns(integer) to service_role;
revoke all on function public.forsa_claim_notification_recipients(integer) from public,anon,authenticated;
grant execute on function public.forsa_claim_notification_recipients(integer) to service_role;
revoke all on function public.forsa_finish_notification_recipient(uuid,integer,text,integer,text) from public,anon,authenticated;
grant execute on function public.forsa_finish_notification_recipient(uuid,integer,text,integer,text) to service_role;
revoke all on function public.forsa_complete_notification_campaigns() from public,anon,authenticated;
grant execute on function public.forsa_complete_notification_campaigns() to service_role;
revoke all on function public.forsa_notification_metrics() from public,anon,authenticated;
grant execute on function public.forsa_notification_metrics() to service_role;
insert into public.notification_templates(template_key,category,title_en,title_ar,body_en,body_ar) values
 ('new-opportunity','opportunity','New opportunity','فرصة جديدة','Explore the latest published opportunities.','استكشف أحدث الفرص المنشورة.'),
 ('scholarship','opportunity','Scholarship alert','تنبيه منحة','A new scholarship is available to explore.','توجد منحة جديدة يمكنك استكشافها.'),
 ('internship','opportunity','Internship alert','تنبيه تدريب','Discover a new training opportunity.','اكتشف فرصة تدريب جديدة.'),
 ('job','opportunity','Job alert','تنبيه وظيفة','Discover career opportunities.','اكتشف الفرص المهنية.'),
 ('deadline','opportunity','Application deadline','موعد التقديم','Review the deadline in your saved opportunities.','راجع موعد التقديم في فرصك المحفوظة.'),
 ('saved-update','opportunity','Saved opportunity update','تحديث فرصة محفوظة','Review the official details of your saved opportunity.','راجع التفاصيل الرسمية لفرصتك المحفوظة.'),
 ('recommendation','opportunity','Personalized recommendation','ترشيح مخصص','Explore recommendations based on your profile.','استكشف الترشيحات حسب ملفك.'),
 ('announcement','system','FORSA announcement','إعلان فرصة','Open FORSA for the latest platform update.','افتح فرصة لمعرفة أحدث تحديثات المنصة.'),
 ('maintenance','system','System maintenance','صيانة المنصة','Review the latest platform service notice.','راجع آخر تنبيهات خدمة المنصة.'),
 ('welcome','system','Welcome to FORSA','مرحبًا بك في فرصة','Explore opportunities and complete your profile.','استكشف الفرص وأكمل ملفك.'),
 ('application','application','Application reminder','تذكير بالتقديم','Review your application tracker.','راجع سجل متابعة تقديماتك.');

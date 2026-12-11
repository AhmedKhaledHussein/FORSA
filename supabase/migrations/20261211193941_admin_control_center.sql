
-- FORSA Admin Control Center: additive schema, permissions, analytics and workflows.
alter table public.catalog_entries
  add column if not exists source_type text not null default 'manual',
  add column if not exists last_reviewed_at timestamptz,
  add column if not exists last_reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists last_review_note text not null default '',
  add column if not exists source_owner text not null default '';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='catalog_entries_source_type_check') then
    alter table public.catalog_entries add constraint catalog_entries_source_type_check check (source_type in ('manual','api','rss','partner'));
  end if;
end $$;

alter table public.opportunities
  add column if not exists review_note text not null default '',
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

alter table public.feedback_reports
  add column if not exists priority text not null default 'normal',
  add column if not exists category text not null default 'general',
  add column if not exists assigned_to uuid references auth.users(id) on delete set null,
  add column if not exists resolution_note text not null default '',
  add column if not exists updated_at timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conname='feedback_reports_priority_check') then
    alter table public.feedback_reports add constraint feedback_reports_priority_check check (priority in ('low','normal','high','urgent'));
  end if;
  if not exists (select 1 from pg_constraint where conname='feedback_reports_status_admin_check') then
    alter table public.feedback_reports add constraint feedback_reports_status_admin_check check (status in ('open','in_progress','resolved','closed')) not valid;
  end if;
end $$;
alter table public.feedback_reports validate constraint feedback_reports_status_admin_check;

alter table public.audit_logs
  add column if not exists entity_type text,
  add column if not exists entity_id text,
  add column if not exists details jsonb not null default '{}'::jsonb;
create index if not exists audit_logs_created_at_id_idx on public.audit_logs(created_at desc,id desc);
create index if not exists audit_logs_entity_idx on public.audit_logs(entity_type,entity_id,created_at desc);
create index if not exists feedback_reports_status_priority_created_idx on public.feedback_reports(status,priority,created_at desc);
create index if not exists catalog_entries_source_review_idx on public.catalog_entries(kind,enabled,last_reviewed_at);

create table if not exists public.admin_role_permissions (
  role text not null check (role in ('editor','admin')),
  permission text not null check (permission in (
    'dashboard.view','opportunities.edit_own','opportunities.manage','opportunities.review',
    'catalog.manage','sources.manage','eligibility.manage','matching.manage','cms.manage',
    'users.view','roles.manage','reports.manage','audit.view','analytics.view',
    'notifications.manage','system.view','system.manage','quality.view'
  )),
  enabled boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key(role,permission)
);
alter table public.admin_role_permissions enable row level security;
revoke all on public.admin_role_permissions from anon,authenticated;

insert into public.admin_role_permissions(role,permission,enabled) values
 ('editor','opportunities.edit_own',true),
 ('admin','dashboard.view',true),
 ('admin','opportunities.manage',true),
 ('admin','opportunities.review',true),
 ('admin','catalog.manage',true),
 ('admin','sources.manage',true),
 ('admin','eligibility.manage',true),
 ('admin','matching.manage',true),
 ('admin','cms.manage',true),
 ('admin','users.view',true),
 ('admin','reports.manage',true),
 ('admin','audit.view',true),
 ('admin','analytics.view',true),
 ('admin','notifications.manage',true),
 ('admin','system.view',true),
 ('admin','system.manage',true),
 ('admin','quality.view',true)
on conflict(role,permission) do nothing;

create or replace function forsa_private.has_admin_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path=''
as $$
  select exists(
    select 1
    from public.admin_members m
    where m.user_id=auth.uid()
      and (
        m.role='super_admin'
        or exists(
          select 1 from public.admin_role_permissions p
          where p.role=m.role and p.permission=p_permission and p.enabled
        )
      )
  );
$$;
revoke all on function forsa_private.has_admin_permission(text) from public,anon;
grant execute on function forsa_private.has_admin_permission(text) to authenticated;

create or replace function public.forsa_admin_my_permissions()
returns text[]
language sql
stable
security definer
set search_path=''
as $$
  select case
    when exists(select 1 from public.admin_members where user_id=auth.uid() and role='super_admin') then
      array['dashboard.view','opportunities.manage','opportunities.review','catalog.manage','sources.manage','eligibility.manage','matching.manage','cms.manage','users.view','roles.manage','reports.manage','audit.view','analytics.view','notifications.manage','system.view','system.manage','quality.view']::text[]
    else coalesce((
      select array_agg(p.permission order by p.permission)
      from public.admin_members m
      join public.admin_role_permissions p on p.role=m.role and p.enabled
      where m.user_id=auth.uid()
    ),array[]::text[])
  end;
$$;
revoke all on function public.forsa_admin_my_permissions() from public,anon;
grant execute on function public.forsa_admin_my_permissions() to authenticated;

create or replace function public.forsa_admin_role_permissions()
returns table(role text,permission text,enabled boolean)
language plpgsql
security definer
set search_path=''
as $$
begin
  if auth.uid() is null or not exists(select 1 from public.admin_members where user_id=auth.uid() and role='super_admin') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  return query
    select p.role,p.permission,p.enabled
    from public.admin_role_permissions p
    order by p.role,p.permission;
end;
$$;
revoke all on function public.forsa_admin_role_permissions() from public,anon;
grant execute on function public.forsa_admin_role_permissions() to authenticated;

create or replace function public.forsa_admin_set_role_permission(p_role text,p_permission text,p_enabled boolean)
returns void
language plpgsql
security definer
set search_path=''
as $$
begin
  if auth.uid() is null or not exists(select 1 from public.admin_members where user_id=auth.uid() and role='super_admin') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  if p_role not in ('editor','admin') or p_permission not in (
    'dashboard.view','opportunities.edit_own','opportunities.manage','opportunities.review',
    'catalog.manage','sources.manage','eligibility.manage','matching.manage','cms.manage',
    'users.view','reports.manage','audit.view','analytics.view','notifications.manage',
    'system.view','system.manage','quality.view'
  ) then
    raise exception 'Invalid role permission';
  end if;
  insert into public.admin_role_permissions(role,permission,enabled,updated_by,updated_at)
  values(p_role,p_permission,p_enabled,auth.uid(),now())
  on conflict(role,permission) do update set enabled=excluded.enabled,updated_by=excluded.updated_by,updated_at=now();
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'ROLE_PERMISSION_UPDATED','admin_role_permissions',p_role||':'||p_permission,
    jsonb_build_object('role',p_role,'permission',p_permission,'enabled',p_enabled));
end;
$$;
revoke all on function public.forsa_admin_set_role_permission(text,text,boolean) from public,anon;
grant execute on function public.forsa_admin_set_role_permission(text,text,boolean) to authenticated;

create table if not exists public.homepage_content (
  content_key text primary key check (content_key in (
    'hero_eyebrow','hero_title','hero_accent','hero_description','hero_search_placeholder',
    'seo_title','seo_description'
  )),
  value_en text not null default '',
  value_ar text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.homepage_content enable row level security;
revoke all on public.homepage_content from anon,authenticated;
grant select on public.homepage_content to anon,authenticated;
drop policy if exists homepage_content_public_read on public.homepage_content;
create policy homepage_content_public_read on public.homepage_content for select to anon,authenticated using(true);

create table if not exists public.homepage_content_versions (
  id uuid primary key default gen_random_uuid(),
  content_key text not null,
  version integer not null,
  value_en text not null,
  value_ar text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(content_key,version)
);
alter table public.homepage_content_versions enable row level security;
revoke all on public.homepage_content_versions from anon,authenticated;

create or replace function forsa_private.snapshot_homepage_content()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare v_version integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.content_key));
  select coalesce(max(v.version),0)+1 into v_version
  from public.homepage_content_versions v where v.content_key=new.content_key;
  insert into public.homepage_content_versions(content_key,version,value_en,value_ar,created_by)
  values(new.content_key,v_version,new.value_en,new.value_ar,auth.uid());
  return new;
end;
$$;
drop trigger if exists homepage_content_snapshot on public.homepage_content;
create trigger homepage_content_snapshot after insert or update of value_en,value_ar on public.homepage_content
for each row execute function forsa_private.snapshot_homepage_content();

create table if not exists public.matching_config (
  config_key text primary key default 'default' check(config_key='default'),
  weights jsonb not null default '{"academic":25,"eligibility":25,"skills":20,"language":10,"experience":10,"preferences":10}'::jsonb,
  rules jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.matching_config(config_key) values('default') on conflict(config_key) do nothing;
alter table public.matching_config enable row level security;
revoke all on public.matching_config from anon,authenticated;
grant select on public.matching_config to anon,authenticated;
drop policy if exists matching_config_public_read on public.matching_config;
create policy matching_config_public_read on public.matching_config for select to anon,authenticated using(true);

create table if not exists public.matching_config_versions (
  id uuid primary key default gen_random_uuid(),
  version integer not null,
  weights jsonb not null,
  rules jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(version)
);
alter table public.matching_config_versions enable row level security;
revoke all on public.matching_config_versions from anon,authenticated;
insert into public.matching_config_versions(version,weights,rules)
select version,weights,rules from public.matching_config where config_key='default'
on conflict(version) do nothing;

create or replace function public.forsa_admin_get_matching_config()
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_current jsonb; v_versions jsonb;
begin
  if not forsa_private.has_admin_permission('matching.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  select to_jsonb(c) into v_current from public.matching_config c where config_key='default';
  select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'version',v.version,'created_at',v.created_at,'created_by',v.created_by) order by v.version desc),'[]'::jsonb)
    into v_versions from public.matching_config_versions v;
  return jsonb_build_object('current',v_current,'versions',v_versions);
end;
$$;
revoke all on function public.forsa_admin_get_matching_config() from public,anon;
grant execute on function public.forsa_admin_get_matching_config() to authenticated;

create or replace function public.forsa_admin_update_matching_config(p_weights jsonb,p_rules jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_key text; v_total numeric:=0; v_value numeric; v_version integer;
begin
  if not forsa_private.has_admin_permission('matching.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  if jsonb_typeof(p_weights)<>'object' or jsonb_typeof(p_rules)<>'array' or jsonb_array_length(p_rules)>50 then raise exception 'Invalid matching configuration'; end if;
  foreach v_key in array array['academic','eligibility','skills','language','experience','preferences'] loop
    if jsonb_typeof(p_weights->v_key)<>'number' then raise exception 'Each matching weight must be numeric'; end if;
    v_value:=(p_weights->>v_key)::numeric;
    if v_value<0 or v_value>100 then raise exception 'Matching weights must be between 0 and 100'; end if;
    v_total:=v_total+v_value;
  end loop;
  if v_total<>100 then raise exception 'Matching weights must total exactly 100'; end if;
  select version+1 into v_version from public.matching_config where config_key='default' for update;
  update public.matching_config set weights=p_weights,rules=p_rules,version=v_version,updated_by=auth.uid(),updated_at=now() where config_key='default';
  insert into public.matching_config_versions(version,weights,rules,created_by) values(v_version,p_weights,p_rules,auth.uid());
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'MATCHING_CONFIG_UPDATED','matching_config','default',jsonb_build_object('version',v_version,'weights',p_weights));
  return jsonb_build_object('version',v_version,'weights',p_weights,'rules',p_rules);
end;
$$;
revoke all on function public.forsa_admin_update_matching_config(jsonb,jsonb) from public,anon;
grant execute on function public.forsa_admin_update_matching_config(jsonb,jsonb) to authenticated;

create or replace function public.forsa_admin_restore_matching_config(p_version_id uuid)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_weights jsonb; v_rules jsonb; v_version integer;
begin
  if not forsa_private.has_admin_permission('matching.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  select weights,rules into v_weights,v_rules from public.matching_config_versions where id=p_version_id;
  if v_weights is null then raise exception 'Matching version not found'; end if;
  select version+1 into v_version from public.matching_config where config_key='default' for update;
  update public.matching_config set weights=v_weights,rules=v_rules,version=v_version,updated_by=auth.uid(),updated_at=now() where config_key='default';
  insert into public.matching_config_versions(version,weights,rules,created_by) values(v_version,v_weights,v_rules,auth.uid());
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'MATCHING_CONFIG_RESTORED','matching_config','default',jsonb_build_object('version',v_version,'restored_from',p_version_id));
  return jsonb_build_object('version',v_version,'weights',v_weights,'rules',v_rules);
end;
$$;
revoke all on function public.forsa_admin_restore_matching_config(uuid) from public,anon;
grant execute on function public.forsa_admin_restore_matching_config(uuid) to authenticated;

create or replace function public.forsa_admin_update_homepage_content(p_content jsonb)
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare v_item record; v_count integer:=0;
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  if jsonb_typeof(p_content)<>'object' then raise exception 'Invalid homepage content'; end if;
  for v_item in select key,value from jsonb_each(p_content) loop
    if v_item.key not in ('hero_eyebrow','hero_title','hero_accent','hero_description','hero_search_placeholder','seo_title','seo_description') then
      raise exception 'Unknown homepage content key';
    end if;
    if jsonb_typeof(v_item.value)<>'object'
       or length(coalesce(v_item.value->>'en',''))>2000
       or length(coalesce(v_item.value->>'ar',''))>2000 then
      raise exception 'Invalid homepage content value';
    end if;
    insert into public.homepage_content(content_key,value_en,value_ar,updated_by,updated_at)
    values(v_item.key,coalesce(v_item.value->>'en',''),coalesce(v_item.value->>'ar',''),auth.uid(),now())
    on conflict(content_key) do update set value_en=excluded.value_en,value_ar=excluded.value_ar,updated_by=auth.uid(),updated_at=now();
    v_count:=v_count+1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.forsa_admin_update_homepage_content(jsonb) from public,anon;
grant execute on function public.forsa_admin_update_homepage_content(jsonb) to authenticated;

create or replace function public.forsa_admin_homepage_versions(p_limit integer default 30)
returns table(id uuid,content_key text,version integer,value_en text,value_ar text,created_at timestamptz,created_by uuid)
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  return query select v.id,v.content_key,v.version,v.value_en,v.value_ar,v.created_at,v.created_by
    from public.homepage_content_versions v order by v.created_at desc limit least(greatest(p_limit,1),100);
end;
$$;
revoke all on function public.forsa_admin_homepage_versions(integer) from public,anon;
grant execute on function public.forsa_admin_homepage_versions(integer) to authenticated;

create or replace function forsa_private.audit_admin_change()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare v_row jsonb; v_id text; v_details jsonb;
begin
  v_row:=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_id:=coalesce(v_row->>'id',v_row->>'section_key',v_row->>'content_key',v_row->>'user_id','unknown');
  v_details:=jsonb_strip_nulls(jsonb_build_object(
    'kind',v_row->>'kind','name',v_row->>'name','status',v_row->>'status',
    'role',v_row->>'role','section_key',v_row->>'section_key',
    'content_key',v_row->>'content_key','enabled',v_row->>'enabled'
  ));
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),tg_op||':'||tg_table_name,tg_table_name,v_id,v_details);
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function forsa_private.audit_opportunity()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin
  insert into public.audit_logs(actor_id,action,opportunity_id,entity_type,entity_id,details)
  values(
    auth.uid(),
    tg_op||':opportunities',
    new.id,
    'opportunity',
    new.id::text,
    jsonb_strip_nulls(jsonb_build_object(
      'title',new.title,'status',new.status,
      'previous_status',case when tg_op='UPDATE' then old.status else null end,
      'organization',new.organization
    ))
  );
  return new;
end;
$$;

drop trigger if exists audit_catalog_entries_admin on public.catalog_entries;
create trigger audit_catalog_entries_admin after insert or update or delete on public.catalog_entries
for each row execute function forsa_private.audit_admin_change();
drop trigger if exists audit_homepage_sections_admin on public.homepage_sections;
create trigger audit_homepage_sections_admin after insert or update or delete on public.homepage_sections
for each row execute function forsa_private.audit_admin_change();
drop trigger if exists audit_homepage_content_admin on public.homepage_content;
create trigger audit_homepage_content_admin after insert or update or delete on public.homepage_content
for each row execute function forsa_private.audit_admin_change();
drop trigger if exists audit_feedback_reports_admin on public.feedback_reports;
create trigger audit_feedback_reports_admin after update on public.feedback_reports
for each row execute function forsa_private.audit_admin_change();
drop trigger if exists audit_admin_members_admin on public.admin_members;
create trigger audit_admin_members_admin after insert or update or delete on public.admin_members
for each row execute function forsa_private.audit_admin_change();

create or replace function public.forsa_admin_dashboard(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_days integer:=least(greatest(coalesce(p_days,30),7),90);
begin
  if not forsa_private.has_admin_permission('dashboard.view') then raise exception 'Forbidden' using errcode='42501'; end if;
  return jsonb_build_object(
    'generated_at',now(),
    'period_days',v_days,
    'metrics',jsonb_build_object(
      'users_total',(select count(*) from auth.users),
      'users_new',(select count(*) from auth.users where created_at>=now()-make_interval(days=>v_days)),
      'opportunities_total',(select count(*) from public.opportunities),
      'opportunities_active',(select count(*) from public.opportunities where status='active' and last_verified_at is not null and (deadline_at is null or deadline_at>now())),
      'opportunities_pending',(select count(*) from public.opportunities where status='pending_review'),
      'opportunities_draft',(select count(*) from public.opportunities where status='draft'),
      'opportunities_expired',(select count(*) from public.opportunities where status='expired' or (status='active' and deadline_at is not null and deadline_at<=now())),
      'reports_open',(select count(*) from public.feedback_reports where status in ('open','in_progress')),
      'sources_total',(select count(*) from public.catalog_entries where kind='source' and enabled),
      'sources_need_review',(select count(*) from public.catalog_entries where kind='source' and enabled and (url is null or last_reviewed_at is null or last_reviewed_at<now()-interval '30 days')),
      'applications_total',(select count(*) from public.applications),
      'saved_total',(select count(*) from public.saved_opportunities),
      'notification_campaigns',(select count(*) from public.notification_campaigns),
      'notification_failed',(select count(*) from public.notification_recipients where status in ('failed','invalid')),
      'notification_pending',(select count(*) from public.notification_recipients where status in ('pending','sending'))
    ),
    'daily',coalesce((
      select jsonb_agg(jsonb_build_object(
        'date',d::date,
        'users',(select count(*) from auth.users u where u.created_at>=d and u.created_at<d+interval '1 day'),
        'opportunities',(select count(*) from public.opportunities o where o.created_at>=d and o.created_at<d+interval '1 day'),
        'applications',(select count(*) from public.applications a where a.updated_at>=d and a.updated_at<d+interval '1 day')
      ) order by d)
      from generate_series(current_date-(v_days-1),current_date,interval '1 day') d
    ),'[]'::jsonb),
    'categories',coalesce((
      select jsonb_agg(jsonb_build_object('label',x.category,'count',x.total) order by x.total desc)
      from (select category,count(*) total from public.opportunities group by category) x
    ),'[]'::jsonb),
    'countries',coalesce((
      select jsonb_agg(jsonb_build_object('label',x.country,'count',x.total) order by x.total desc)
      from (select nullif(trim(country),'') country,count(*) total from public.opportunities where nullif(trim(country),'') is not null group by nullif(trim(country),'') order by count(*) desc limit 8) x
    ),'[]'::jsonb),
    'notifications',coalesce(public.forsa_notification_metrics(),'{}'::jsonb)
  );
end;
$$;
revoke all on function public.forsa_admin_dashboard(integer) from public,anon;
grant execute on function public.forsa_admin_dashboard(integer) to authenticated;

create or replace function public.forsa_admin_activity(p_limit integer default 30)
returns table(id bigint,actor_email text,action text,entity_type text,entity_id text,opportunity_id uuid,details jsonb,created_at timestamptz)
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('audit.view') and not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  return query
    select l.id,u.email::text,l.action,l.entity_type,l.entity_id,l.opportunity_id,l.details,l.created_at
    from public.audit_logs l left join auth.users u on u.id=l.actor_id
    order by l.created_at desc,l.id desc limit least(greatest(p_limit,1),100);
end;
$$;
revoke all on function public.forsa_admin_activity(integer) from public,anon;
grant execute on function public.forsa_admin_activity(integer) to authenticated;

create or replace function public.forsa_admin_opportunities(
  p_limit integer default 25,p_offset integer default 0,p_status text default null,
  p_category text default null,p_query text default '',p_review_only boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_rows jsonb; v_total bigint;
begin
  if p_review_only then
    if not forsa_private.has_admin_permission('opportunities.review') then raise exception 'Forbidden' using errcode='42501'; end if;
  elsif not forsa_private.has_admin_permission('opportunities.manage') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  select count(*) into v_total from public.opportunities o
  where (p_review_only is false or o.status='pending_review')
    and (p_status is null or o.status=p_status)
    and (p_category is null or o.category=p_category)
    and (coalesce(p_query,'')='' or o.title ilike '%'||p_query||'%' or o.organization ilike '%'||p_query||'%' or o.country ilike '%'||p_query||'%');
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_rows
  from (
    select o.* from public.opportunities o
    where (p_review_only is false or o.status='pending_review')
      and (p_status is null or o.status=p_status)
      and (p_category is null or o.category=p_category)
      and (coalesce(p_query,'')='' or o.title ilike '%'||p_query||'%' or o.organization ilike '%'||p_query||'%' or o.country ilike '%'||p_query||'%')
    order by o.created_at desc
    limit least(greatest(p_limit,1),100) offset greatest(p_offset,0)
  ) x;
  return jsonb_build_object('items',v_rows,'total',v_total,'limit',least(greatest(p_limit,1),100),'offset',greatest(p_offset,0));
end;
$$;
revoke all on function public.forsa_admin_opportunities(integer,integer,text,text,text,boolean) from public,anon;
grant execute on function public.forsa_admin_opportunities(integer,integer,text,text,text,boolean) to authenticated;

create or replace function public.forsa_admin_review_opportunity(p_id uuid,p_decision text,p_note text default '')
returns void
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('opportunities.review') then raise exception 'Forbidden' using errcode='42501'; end if;
  if p_decision not in ('approve','reject','request_changes') then raise exception 'Invalid review decision'; end if;
  if length(coalesce(p_note,''))>4000 then raise exception 'Review note is too long'; end if;
  update public.opportunities
  set status=case when p_decision='approve' then 'active' else 'rejected' end,
      last_verified_at=case when p_decision='approve' then now() else null end,
      reviewed_by=auth.uid(),reviewed_at=now(),review_note=coalesce(p_note,'')
  where id=p_id and status='pending_review';
  if not found then raise exception 'Opportunity is no longer awaiting review'; end if;
end;
$$;
revoke all on function public.forsa_admin_review_opportunity(uuid,text,text) from public,anon;
grant execute on function public.forsa_admin_review_opportunity(uuid,text,text) to authenticated;

create or replace function public.forsa_admin_bulk_opportunities(p_ids uuid[],p_action text)
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare v_count integer;
begin
  if not forsa_private.has_admin_permission('opportunities.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  if coalesce(cardinality(p_ids),0)=0 or cardinality(p_ids)>100 then raise exception 'Select between 1 and 100 opportunities'; end if;
  if p_action not in ('suspend','request_review','expire') then raise exception 'Invalid bulk action'; end if;
  update public.opportunities
  set status=case p_action when 'suspend' then 'suspended' when 'request_review' then 'pending_review' else 'expired' end
  where id=any(p_ids)
    and case p_action
      when 'suspend' then status='active'
      when 'request_review' then status in ('draft','rejected')
      else status in ('active','suspended')
    end;
  get diagnostics v_count=row_count;
  return v_count;
end;
$$;
revoke all on function public.forsa_admin_bulk_opportunities(uuid[],text) from public,anon;
grant execute on function public.forsa_admin_bulk_opportunities(uuid[],text) to authenticated;

create or replace function public.forsa_admin_mark_source_reviewed(p_source_id uuid,p_note text default '')
returns void
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('sources.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  if length(coalesce(p_note,''))>2000 then raise exception 'Review note is too long'; end if;
  update public.catalog_entries
  set last_reviewed_at=now(),last_reviewed_by=auth.uid(),last_review_note=coalesce(p_note,'')
  where id=p_source_id and kind='source';
  if not found then raise exception 'Source not found'; end if;
end;
$$;
revoke all on function public.forsa_admin_mark_source_reviewed(uuid,text) from public,anon;
grant execute on function public.forsa_admin_mark_source_reviewed(uuid,text) to authenticated;

create or replace function public.forsa_admin_update_report(
  p_id uuid,p_status text,p_priority text,p_category text,p_assigned_to uuid,p_resolution_note text default ''
)
returns void
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('reports.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  if p_status not in ('open','in_progress','resolved','closed') or p_priority not in ('low','normal','high','urgent') then
    raise exception 'Invalid report status or priority';
  end if;
  if length(coalesce(p_category,''))>80 or length(coalesce(p_resolution_note,''))>4000 then raise exception 'Report fields exceed limits'; end if;
  if p_assigned_to is not null and not exists(select 1 from public.admin_members where user_id=p_assigned_to) then
    raise exception 'Assignee must be an administrator';
  end if;
  update public.feedback_reports
  set status=p_status,priority=p_priority,category=coalesce(nullif(trim(p_category),''),'general'),
      assigned_to=p_assigned_to,resolution_note=coalesce(p_resolution_note,''),updated_at=now()
  where id=p_id;
  if not found then raise exception 'Report not found'; end if;
end;
$$;
revoke all on function public.forsa_admin_update_report(uuid,text,text,text,uuid,text) from public,anon;
grant execute on function public.forsa_admin_update_report(uuid,text,text,text,uuid,text) to authenticated;

create or replace function public.forsa_admin_quality_report()
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('quality.view') and not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  return jsonb_build_object(
    'missing_official_url',(select count(*) from public.opportunities where nullif(trim(official_url),'') is null),
    'missing_source',(select count(*) from public.opportunities where source_entry_id is null),
    'missing_deadline',(select count(*) from public.opportunities where deadline_at is null and status not in ('expired','rejected')),
    'missing_organization',(select count(*) from public.opportunities where organization_entry_id is null),
    'unverified_active',(select count(*) from public.opportunities where status='active' and last_verified_at is null),
    'possible_duplicates',(select count(*) from (select lower(trim(title)),lower(trim(organization)) from public.opportunities group by lower(trim(title)),lower(trim(organization)) having count(*)>1) d),
    'items',coalesce((
      select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'status',x.status,'issues',x.issues) order by x.created_at desc)
      from (
        select o.id,o.title,o.status,o.created_at,
          array_remove(array[
            case when nullif(trim(o.official_url),'') is null then 'missing_official_url' end,
            case when o.source_entry_id is null then 'missing_source' end,
            case when o.deadline_at is null and o.status not in ('expired','rejected') then 'missing_deadline' end,
            case when o.organization_entry_id is null then 'missing_organization' end,
            case when o.status='active' and o.last_verified_at is null then 'unverified_active' end
          ],null) issues
        from public.opportunities o
        where nullif(trim(o.official_url),'') is null or o.source_entry_id is null or
          (o.deadline_at is null and o.status not in ('expired','rejected')) or
          o.organization_entry_id is null or (o.status='active' and o.last_verified_at is null)
        order by o.created_at desc limit 50
      ) x
    ),'[]'::jsonb)
  );
end;
$$;
revoke all on function public.forsa_admin_quality_report() from public,anon;
grant execute on function public.forsa_admin_quality_report() to authenticated;

create or replace function public.forsa_admin_user_directory(
  p_limit integer default 25,p_offset integer default 0,p_query text default '',p_role text default ''
)
returns table(
  user_id uuid,email text,created_at timestamptz,confirmed boolean,role text,
  full_name text,country text,education_level text,applications_count bigint,saved_count bigint
)
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('users.view') then raise exception 'Forbidden' using errcode='42501'; end if;
  return query
  select u.id,u.email::text,u.created_at,(u.email_confirmed_at is not null),
    coalesce(m.role,'user'),coalesce(p.full_name,''),coalesce(p.country,''),
    coalesce(p.education_level,''),
    (select count(*) from public.applications a where a.user_id=u.id),
    (select count(*) from public.saved_opportunities s where s.user_id=u.id)
  from auth.users u
  left join public.admin_members m on m.user_id=u.id
  left join public.profiles p on p.user_id=u.id
  where (coalesce(p_query,'')='' or u.email ilike '%'||p_query||'%' or p.full_name ilike '%'||p_query||'%')
    and (coalesce(p_role,'')='' or coalesce(m.role,'user')=p_role)
  order by u.created_at desc
  limit least(greatest(p_limit,1),100) offset greatest(p_offset,0);
end;
$$;
revoke all on function public.forsa_admin_user_directory(integer,integer,text,text) from public,anon;
grant execute on function public.forsa_admin_user_directory(integer,integer,text,text) to authenticated;

-- Replace existing policy gates with explicit permission checks. Editor draft policies remain unchanged.
drop policy if exists admin_audit_read on public.audit_logs;
create policy admin_audit_read on public.audit_logs for select to authenticated
using(forsa_private.has_admin_permission('audit.view') or forsa_private.has_admin_permission('dashboard.view'));

drop policy if exists catalog_admin_read on public.catalog_entries;
create policy catalog_admin_read on public.catalog_entries for select to authenticated
using(
  (kind='source' and forsa_private.has_admin_permission('sources.manage'))
  or (kind<>'source' and forsa_private.has_admin_permission('catalog.manage'))
);
drop policy if exists catalog_admin_insert on public.catalog_entries;
create policy catalog_admin_insert on public.catalog_entries for insert to authenticated
with check(
  (kind='source' and forsa_private.has_admin_permission('sources.manage'))
  or (kind<>'source' and forsa_private.has_admin_permission('catalog.manage'))
);
drop policy if exists catalog_admin_update on public.catalog_entries;
create policy catalog_admin_update on public.catalog_entries for update to authenticated
using(
  (kind='source' and forsa_private.has_admin_permission('sources.manage'))
  or (kind<>'source' and forsa_private.has_admin_permission('catalog.manage'))
)
with check(
  (kind='source' and forsa_private.has_admin_permission('sources.manage'))
  or (kind<>'source' and forsa_private.has_admin_permission('catalog.manage'))
);

drop policy if exists homepage_admin_insert on public.homepage_sections;
create policy homepage_admin_insert on public.homepage_sections for insert to authenticated
with check(forsa_private.has_admin_permission('cms.manage'));
drop policy if exists homepage_admin_update on public.homepage_sections;
create policy homepage_admin_update on public.homepage_sections for update to authenticated
using(forsa_private.has_admin_permission('cms.manage'))
with check(forsa_private.has_admin_permission('cms.manage'));

drop policy if exists feedback_admin_read on public.feedback_reports;
create policy feedback_admin_read on public.feedback_reports for select to authenticated
using(forsa_private.has_admin_permission('reports.manage'));
drop policy if exists feedback_admin_update on public.feedback_reports;
create policy feedback_admin_update on public.feedback_reports for update to authenticated
using(forsa_private.has_admin_permission('reports.manage'))
with check(forsa_private.has_admin_permission('reports.manage'));

drop policy if exists admin_opportunity_insert on public.opportunities;
create policy admin_opportunity_insert on public.opportunities for insert to authenticated
with check(forsa_private.has_admin_permission('opportunities.manage'));
drop policy if exists admin_opportunity_read on public.opportunities;
create policy admin_opportunity_read on public.opportunities for select to authenticated
using(forsa_private.has_admin_permission('opportunities.manage') or forsa_private.has_admin_permission('opportunities.review'));
drop policy if exists admin_opportunity_update on public.opportunities;
create policy admin_opportunity_update on public.opportunities for update to authenticated
using(forsa_private.has_admin_permission('opportunities.manage') or forsa_private.has_admin_permission('opportunities.review'))
with check(forsa_private.has_admin_permission('opportunities.manage') or forsa_private.has_admin_permission('opportunities.review'));

-- Ensure role and review workflows leave an explicit audit trail.

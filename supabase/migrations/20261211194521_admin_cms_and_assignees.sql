-- Complete the homepage draft/publish workflow and operational indexes.
create table if not exists public.homepage_content_drafts (
  content_key text primary key check (content_key in (
    'hero_eyebrow','hero_title','hero_accent','hero_description','hero_search_placeholder',
    'seo_title','seo_description'
  )),
  value_en text not null default '',
  value_ar text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.homepage_content_drafts enable row level security;
revoke all on public.homepage_content_drafts from anon,authenticated;

drop trigger if exists audit_homepage_content_drafts_admin on public.homepage_content_drafts;
create trigger audit_homepage_content_drafts_admin after insert or update or delete on public.homepage_content_drafts
for each row execute function forsa_private.audit_admin_change();

create or replace function public.forsa_admin_get_homepage_draft()
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_draft jsonb;
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  select coalesce(jsonb_object_agg(d.content_key,jsonb_build_object('en',d.value_en,'ar',d.value_ar)),'{}'::jsonb)
  into v_draft from public.homepage_content_drafts d;
  return v_draft;
end;
$$;
revoke all on function public.forsa_admin_get_homepage_draft() from public,anon;
grant execute on function public.forsa_admin_get_homepage_draft() to authenticated;

create or replace function public.forsa_admin_save_homepage_draft(p_content jsonb)
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare v_item record; v_count integer:=0;
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  if jsonb_typeof(p_content)<>'object' then raise exception 'Invalid homepage draft'; end if;
  for v_item in select key,value from jsonb_each(p_content) loop
    if v_item.key not in ('hero_eyebrow','hero_title','hero_accent','hero_description','hero_search_placeholder','seo_title','seo_description') then
      raise exception 'Unknown homepage content key';
    end if;
    if jsonb_typeof(v_item.value)<>'object'
       or length(coalesce(v_item.value->>'en',''))>2000
       or length(coalesce(v_item.value->>'ar',''))>2000 then
      raise exception 'Invalid homepage content value';
    end if;
    insert into public.homepage_content_drafts(content_key,value_en,value_ar,updated_by,updated_at)
    values(v_item.key,coalesce(v_item.value->>'en',''),coalesce(v_item.value->>'ar',''),auth.uid(),now())
    on conflict(content_key) do update
      set value_en=excluded.value_en,value_ar=excluded.value_ar,updated_by=auth.uid(),updated_at=now();
    v_count:=v_count+1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.forsa_admin_save_homepage_draft(jsonb) from public,anon;
grant execute on function public.forsa_admin_save_homepage_draft(jsonb) to authenticated;

create or replace function public.forsa_admin_publish_homepage()
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare v_count integer;
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  insert into public.homepage_content(content_key,value_en,value_ar,updated_by,updated_at)
  select d.content_key,d.value_en,d.value_ar,auth.uid(),now()
  from public.homepage_content_drafts d
  on conflict(content_key) do update
    set value_en=excluded.value_en,value_ar=excluded.value_ar,updated_by=auth.uid(),updated_at=now()
    where public.homepage_content.value_en is distinct from excluded.value_en
       or public.homepage_content.value_ar is distinct from excluded.value_ar;
  get diagnostics v_count=row_count;
  delete from public.homepage_content_drafts;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'HOMEPAGE_PUBLISHED','homepage_content','homepage',jsonb_build_object('published_fields',v_count));
  return v_count;
end;
$$;
revoke all on function public.forsa_admin_publish_homepage() from public,anon;
grant execute on function public.forsa_admin_publish_homepage() to authenticated;

create or replace function public.forsa_admin_discard_homepage_drafts()
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare v_count integer;
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  delete from public.homepage_content_drafts;
  get diagnostics v_count=row_count;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'HOMEPAGE_DRAFTS_DISCARDED','homepage_content','homepage',jsonb_build_object('discarded_fields',v_count));
  return v_count;
end;
$$;
revoke all on function public.forsa_admin_discard_homepage_drafts() from public,anon;
grant execute on function public.forsa_admin_discard_homepage_drafts() to authenticated;

create or replace function public.forsa_admin_restore_homepage_version(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path=''
as $$
declare v_row public.homepage_content_versions%rowtype;
begin
  if not forsa_private.has_admin_permission('cms.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  select * into v_row from public.homepage_content_versions where id=p_version_id;
  if not found then raise exception 'Homepage version not found'; end if;
  insert into public.homepage_content_drafts(content_key,value_en,value_ar,updated_by,updated_at)
  values(v_row.content_key,v_row.value_en,v_row.value_ar,auth.uid(),now())
  on conflict(content_key) do update
    set value_en=excluded.value_en,value_ar=excluded.value_ar,updated_by=auth.uid(),updated_at=now();
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'HOMEPAGE_VERSION_RESTORED','homepage_content',v_row.content_key,jsonb_build_object('restored_version',v_row.version,'version_id',p_version_id));
end;
$$;
revoke all on function public.forsa_admin_restore_homepage_version(uuid) from public,anon;
grant execute on function public.forsa_admin_restore_homepage_version(uuid) to authenticated;

create or replace function public.forsa_admin_assignees()
returns table(user_id uuid,email text,role text)
language plpgsql
security definer
set search_path=''
as $$
begin
  if not forsa_private.has_admin_permission('reports.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
  return query
    select m.user_id,u.email::text,m.role
    from public.admin_members m join auth.users u on u.id=m.user_id
    where m.role in ('admin','super_admin')
    order by case when m.role='super_admin' then 0 else 1 end,u.email;
end;
$$;
revoke all on function public.forsa_admin_assignees() from public,anon;
grant execute on function public.forsa_admin_assignees() to authenticated;

create index if not exists admin_role_permissions_updated_by_idx on public.admin_role_permissions(updated_by);
create index if not exists catalog_entries_last_reviewed_by_idx on public.catalog_entries(last_reviewed_by);
create index if not exists feedback_reports_assigned_to_idx on public.feedback_reports(assigned_to);
create index if not exists feedback_reports_user_id_idx on public.feedback_reports(user_id);
create index if not exists feedback_reports_opportunity_id_idx on public.feedback_reports(opportunity_id);
create index if not exists audit_logs_actor_id_idx on public.audit_logs(actor_id);
create index if not exists homepage_content_updated_by_idx on public.homepage_content(updated_by);
create index if not exists homepage_content_versions_created_by_idx on public.homepage_content_versions(created_by);
create index if not exists matching_config_updated_by_idx on public.matching_config(updated_by);
create index if not exists matching_config_versions_created_by_idx on public.matching_config_versions(created_by);
create index if not exists opportunities_reviewed_by_idx on public.opportunities(reviewed_by);
create index if not exists applications_opportunity_id_idx on public.applications(opportunity_id);
create index if not exists notification_recipients_subscription_id_idx on public.notification_recipients(subscription_id);
create index if not exists notifications_campaign_id_idx on public.notifications(campaign_id);

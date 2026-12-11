-- Tighten role-specific permissions and support paginated editor-owned opportunity records.
alter table public.feedback_reports drop constraint if exists feedback_reports_status_check;
alter table public.feedback_reports validate constraint feedback_reports_status_admin_check;

drop policy if exists admin_opportunity_update on public.opportunities;
create policy admin_opportunity_update on public.opportunities for update to authenticated
using(forsa_private.has_admin_permission('opportunities.manage'))
with check(forsa_private.has_admin_permission('opportunities.manage'));

create or replace function public.forsa_admin_opportunities(
  p_limit integer default 25,p_offset integer default 0,p_status text default null,
  p_category text default null,p_query text default '',p_review_only boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare v_rows jsonb; v_total bigint; v_manage boolean; v_editor boolean;
begin
  v_manage:=forsa_private.has_admin_permission('opportunities.manage');
  v_editor:=forsa_private.has_admin_permission('opportunities.edit_own');
  if p_review_only then
    if not forsa_private.has_admin_permission('opportunities.review') then raise exception 'Forbidden' using errcode='42501'; end if;
  elsif not v_manage and not v_editor then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  select count(*) into v_total from public.opportunities o
  where (p_review_only is false or o.status='pending_review')
    and (v_manage or (v_editor and o.created_by=auth.uid()))
    and (p_status is null or o.status=p_status)
    and (p_category is null or o.category=p_category)
    and (coalesce(p_query,'')='' or o.title ilike '%'||p_query||'%' or o.organization ilike '%'||p_query||'%' or o.country ilike '%'||p_query||'%');
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_rows
  from (
    select o.* from public.opportunities o
    where (p_review_only is false or o.status='pending_review')
      and (v_manage or (v_editor and o.created_by=auth.uid()))
      and (p_status is null or o.status=p_status)
      and (p_category is null or o.category=p_category)
      and (coalesce(p_query,'')='' or o.title ilike '%'||p_query||'%' or o.organization ilike '%'||p_query||'%' or o.country ilike '%'||p_query||'%')
    order by o.created_at desc
    limit least(greatest(p_limit,1),100) offset greatest(p_offset,0)
  ) x;
  return jsonb_build_object('items',v_rows,'total',v_total,'limit',least(greatest(p_limit,1),100),'offset',greatest(p_offset,0));
end;
$$;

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
  if not forsa_private.has_admin_permission('users.view') and not forsa_private.has_admin_permission('roles.manage') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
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

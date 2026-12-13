-- Support a dedicated staff-only view in the paginated admin user directory.
create or replace function public.forsa_admin_user_directory(
  p_limit integer default 25,
  p_offset integer default 0,
  p_query text default '',
  p_role text default ''
)
returns table(
  user_id uuid,
  email text,
  created_at timestamptz,
  confirmed boolean,
  role text,
  full_name text,
  country text,
  education_level text,
  applications_count bigint,
  saved_count bigint
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not forsa_private.has_admin_permission('users.view')
     and not forsa_private.has_admin_permission('roles.manage') then
    raise exception 'Forbidden' using errcode='42501';
  end if;

  return query
  select
    u.id,
    u.email::text,
    u.created_at,
    (u.email_confirmed_at is not null),
    coalesce(m.role,'user'),
    coalesce(p.full_name,''),
    coalesce(p.country,''),
    coalesce(p.education_level,''),
    (select count(*) from public.applications a where a.user_id=u.id),
    (select count(*) from public.saved_opportunities s where s.user_id=u.id)
  from auth.users u
  left join public.admin_members m on m.user_id=u.id
  left join public.profiles p on p.user_id=u.id
  where (
      coalesce(p_query,'')=''
      or u.email ilike '%'||p_query||'%'
      or p.full_name ilike '%'||p_query||'%'
    )
    and (
      coalesce(p_role,'')=''
      or (p_role='staff' and coalesce(m.role,'user')<>'user')
      or coalesce(m.role,'user')=p_role
    )
  order by u.created_at desc
  limit least(greatest(p_limit,1),100)
  offset greatest(p_offset,0);
end;
$function$;

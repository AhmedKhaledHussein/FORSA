-- Dashboard-only data that is useful for the redesigned operations overview.
create or replace function public.forsa_admin_dashboard_extras(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_days integer := least(greatest(coalesce(p_days,30),7),90);
begin
  if not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode='42501';
  end if;

  return jsonb_build_object(
    'users_active',
      (select count(*) from auth.users
       where last_sign_in_at >= now() - make_interval(days => v_days)),
    'recent_opportunities',
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',x.id,
          'title',x.title,
          'organization',x.organization,
          'category',x.category,
          'status',x.status,
          'created_at',x.created_at,
          'deadline_at',x.deadline_at
        ) order by x.created_at desc)
        from (
          select id,title,organization,category,status,created_at,deadline_at
          from public.opportunities
          order by created_at desc
          limit 6
        ) x
      ),'[]'::jsonb)
  );
end;
$function$;

revoke all on function public.forsa_admin_dashboard_extras(integer) from public, anon;
grant execute on function public.forsa_admin_dashboard_extras(integer) to authenticated;

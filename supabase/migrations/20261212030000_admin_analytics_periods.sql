-- Analytics page data: longer periods (up to one year), period-start comparisons
-- for totals that have reliable timestamps, and user countries from profiles.
-- The overview dashboard keeps using forsa_admin_dashboard unchanged.
create or replace function public.forsa_admin_analytics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_days integer := least(greatest(coalesce(p_days,30),7),366);
  v_start timestamptz := (current_date-(v_days-1))::timestamptz;
  v_previous_start timestamptz := (current_date-(2*v_days-1))::timestamptz;
begin
  if not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode='42501';
  end if;

  return jsonb_build_object(
    'generated_at',now(),
    'period_days',v_days,
    'period_start',v_start,
    'previous_start',v_previous_start,
    -- Totals now versus the same total at the start of the period.
    'since_start',jsonb_build_object(
      'users_total',jsonb_build_object(
        'current',(select count(*) from auth.users),
        'start',(select count(*) from auth.users where created_at<v_start)),
      'users_verified',jsonb_build_object(
        'current',(select count(*) from auth.users where email_confirmed_at is not null),
        'start',(select count(*) from auth.users where email_confirmed_at is not null and email_confirmed_at<v_start)),
      'saved_total',jsonb_build_object(
        'current',(select count(*) from public.saved_opportunities),
        'start',(select count(*) from public.saved_opportunities where saved_at<v_start)),
      'notifications_accepted',jsonb_build_object(
        'current',(select count(*) from public.notification_recipients where status='accepted'),
        'start',(select count(*) from public.notification_recipients where status='accepted' and finished_at<v_start))
    ),
    -- Activity in the selected period versus the period of equal length before it.
    'period_activity',jsonb_build_object(
      'users_new',jsonb_build_object(
        'current',(select count(*) from auth.users where created_at>=v_start),
        'previous',(select count(*) from auth.users where created_at>=v_previous_start and created_at<v_start)),
      'opportunities_new',jsonb_build_object(
        'current',(select count(*) from public.opportunities where created_at>=v_start),
        'previous',(select count(*) from public.opportunities where created_at>=v_previous_start and created_at<v_start)),
      'applications_updated',jsonb_build_object(
        'current',(select count(*) from public.applications where updated_at>=v_start),
        'previous',(select count(*) from public.applications where updated_at>=v_previous_start and updated_at<v_start))
    ),
    'daily',coalesce((
      with days as (
        select d::date as day from generate_series(v_start::date,current_date,interval '1 day') d
      ),
      u as (select created_at::date as day,count(*) as total from auth.users where created_at>=v_start group by 1),
      o as (select created_at::date as day,count(*) as total from public.opportunities where created_at>=v_start group by 1),
      a as (select updated_at::date as day,count(*) as total from public.applications where updated_at>=v_start group by 1)
      select jsonb_agg(jsonb_build_object(
        'date',days.day,
        'users',coalesce(u.total,0),
        'opportunities',coalesce(o.total,0),
        'applications',coalesce(a.total,0)
      ) order by days.day)
      from days
      left join u on u.day=days.day
      left join o on o.day=days.day
      left join a on a.day=days.day
    ),'[]'::jsonb),
    'user_countries',coalesce((
      select jsonb_agg(jsonb_build_object('label',x.country,'count',x.total) order by x.total desc)
      from (
        select trim(country) as country,count(*) as total
        from public.profiles
        where nullif(trim(country),'') is not null
        group by trim(country)
        order by count(*) desc
        limit 8
      ) x
    ),'[]'::jsonb)
  );
end;
$function$;

revoke all on function public.forsa_admin_analytics(integer) from public, anon;
grant execute on function public.forsa_admin_analytics(integer) to authenticated;

-- Add explicit counts for records awaiting corrections and archived opportunities.
create or replace function public.forsa_admin_dashboard(p_days integer default 30)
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
    'generated_at',now(),
    'period_days',v_days,
    'metrics',jsonb_build_object(
      'users_total',(select count(*) from auth.users),
      'users_new',(select count(*) from auth.users where created_at>=now()-make_interval(days=>v_days)),
      'users_unverified',(select count(*) from auth.users where email_confirmed_at is null),
      'opportunities_total',(select count(*) from public.opportunities),
      'opportunities_active',(select count(*) from public.opportunities where status='active' and last_verified_at is not null and (deadline_at is null or deadline_at>now())),
      'opportunities_pending',(select count(*) from public.opportunities where status='pending_review'),
      'opportunities_changes_requested',(select count(*) from public.opportunities where status='changes_requested'),
      'opportunities_archived',(select count(*) from public.opportunities where status='archived'),
      'opportunities_draft',(select count(*) from public.opportunities where status='draft'),
      'opportunities_expired',(select count(*) from public.opportunities where status='expired' or (status='active' and deadline_at is not null and deadline_at<=now())),
      'reports_open',(select count(*) from public.feedback_reports where status in ('open','in_progress')),
      'sources_total',(select count(*) from public.catalog_entries where kind='source' and enabled),
      'sources_need_review',(select count(*) from public.catalog_entries where kind='source' and enabled and (url is null or last_reviewed_at is null or last_reviewed_at<now()-interval '30 days')),
      'applications_total',(select count(*) from public.applications),
      'saved_total',(select count(*) from public.saved_opportunities),
      'notification_campaigns',(select count(*) from public.notification_campaigns),
      'notification_failed',(select count(*) from public.notification_recipients where status in ('failed','invalid')),
      'notification_pending',(select count(*) from public.notification_recipients where status in ('pending','sending')),
      'profiles_total',(select count(*) from public.profiles),
      'profiles_complete',(select count(*) from public.profiles where nullif(trim(full_name),'') is not null and nullif(trim(country),'') is not null and nullif(trim(education_level),'') is not null and nullif(trim(major),'') is not null and nullif(trim(skills),'') is not null and nullif(trim(languages),'') is not null),
      'profile_completion_rate',(select coalesce(round(100.0*avg(((nullif(trim(full_name),'') is not null)::int+(nullif(trim(country),'') is not null)::int+(nullif(trim(education_level),'') is not null)::int+(nullif(trim(major),'') is not null)::int+(nullif(trim(skills),'') is not null)::int+(nullif(trim(languages),'') is not null)::int)/6.0),1),0) from public.profiles)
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
    'application_statuses',coalesce((
      select jsonb_agg(jsonb_build_object('label',x.status,'count',x.total) order by x.total desc)
      from (select coalesce(nullif(trim(status),''),'unknown') status,count(*) total from public.applications group by coalesce(nullif(trim(status),''),'unknown')) x
    ),'[]'::jsonb),
    'opportunities_by_status',coalesce((
      select jsonb_agg(jsonb_build_object('label',x.status,'count',x.total) order by x.total desc)
      from (select status,count(*) total from public.opportunities group by status) x
    ),'[]'::jsonb),
    'notifications',coalesce(public.forsa_notification_metrics(),'{}'::jsonb)
  );
end;
$function$;

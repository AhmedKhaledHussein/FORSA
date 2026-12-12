-- Bring analytics in line with the super-admin reference using live FORSA records.
-- Period comparisons are event-based (selected period vs the immediately preceding period).

create index if not exists saved_opportunities_saved_at_analytics_idx on public.saved_opportunities (saved_at desc);
create index if not exists applications_updated_at_analytics_idx on public.applications (updated_at desc);
create index if not exists notification_delivery_logs_created_at_analytics_idx on public.notification_delivery_logs (created_at desc);
create index if not exists audit_logs_created_at_analytics_idx on public.audit_logs (created_at desc);
create index if not exists profiles_country_analytics_idx on public.profiles (lower(btrim(country))) where nullif(btrim(country), '') is not null;

drop function if exists public.forsa_admin_dashboard(integer);

create function public.forsa_admin_dashboard(p_days integer default 30, p_start_date date default null, p_end_date date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  v_start date;
  v_end date;
  v_previous_start date;
begin
  if not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if (p_start_date is null) <> (p_end_date is null) then
    raise exception 'Both start and end dates are required.' using errcode = '22023';
  end if;
  if p_start_date is not null then
    if p_start_date > p_end_date or p_end_date > current_date then
      raise exception 'Invalid analytics date range.' using errcode = '22023';
    end if;
    v_start := p_start_date;
    v_end := p_end_date + 1;
    v_days := v_end - v_start;
    if v_days > 365 then
      raise exception 'Analytics date range cannot exceed 365 days.' using errcode = '22023';
    end if;
  else
    v_start := current_date - (v_days - 1);
    v_end := current_date + 1;
  end if;
  v_previous_start := v_start - v_days;

  return jsonb_build_object(
    'generated_at', now(), 'period_days', v_days, 'period_start', v_start, 'period_end', v_end - 1,
    'metrics', jsonb_build_object(
      'users_total', (select count(*) from auth.users),
      'users_confirmed', (select count(*) from auth.users where confirmed_at is not null),
      'users_unverified', (select count(*) from auth.users where confirmed_at is null),
      'users_new', (select count(*) from auth.users where created_at >= v_start::timestamptz and created_at < v_end::timestamptz),
      'users_active', (select count(*) from auth.users where last_sign_in_at >= v_start::timestamptz and last_sign_in_at < v_end::timestamptz),
      'opportunities_total', (select count(*) from public.opportunities),
      'opportunities_active', (select count(*) from public.opportunities where status = 'active' and last_verified_at is not null and (deadline_at is null or deadline_at > now())),
      'opportunities_pending', (select count(*) from public.opportunities where status = 'pending_review'),
      'opportunities_changes_requested', (select count(*) from public.opportunities where status = 'changes_requested'),
      'opportunities_archived', (select count(*) from public.opportunities where status = 'archived'),
      'opportunities_draft', (select count(*) from public.opportunities where status = 'draft'),
      'opportunities_expired', (select count(*) from public.opportunities where status = 'expired' or (status = 'active' and deadline_at is not null and deadline_at <= now())),
      'opportunities_expiring_soon', (select count(*) from public.opportunities where status = 'active' and deadline_at > now() and deadline_at <= now() + interval '7 days'),
      'reports_open', (select count(*) from public.feedback_reports where status in ('open', 'in_progress')),
      'sources_total', (select count(*) from public.catalog_entries where kind = 'source' and enabled),
      'sources_need_review', (select count(*) from public.catalog_entries where kind = 'source' and enabled and (url is null or last_reviewed_at is null or last_reviewed_at < now() - interval '30 days')),
      'applications_total', (select count(*) from public.applications),
      'saved_total', (select count(*) from public.saved_opportunities),
      'notification_campaigns', (select count(*) from public.notification_campaigns),
      'notification_failed', (select count(*) from public.notification_recipients where status in ('failed', 'invalid')),
      'notification_pending', (select count(*) from public.notification_recipients where status in ('pending', 'sending')),
      'profiles_total', (select count(*) from public.profiles),
      'profiles_complete', (select count(*) from public.profiles where nullif(trim(full_name), '') is not null and nullif(trim(country), '') is not null and nullif(trim(education_level), '') is not null and nullif(trim(major), '') is not null and nullif(trim(skills), '') is not null and nullif(trim(languages), '') is not null),
      'profile_completion_rate', (select coalesce(round(100.0 * avg(((nullif(trim(full_name), '') is not null)::int + (nullif(trim(country), '') is not null)::int + (nullif(trim(education_level), '') is not null)::int + (nullif(trim(major), '') is not null)::int + (nullif(trim(skills), '') is not null)::int + (nullif(trim(languages), '') is not null)::int) / 6.0), 1), 0) from public.profiles)
    ),
    'period_comparison', jsonb_build_object(
      'current', jsonb_build_object(
        'users', (select count(*) from auth.users where created_at >= v_start::timestamptz and created_at < v_end::timestamptz),
        'verified_users', (select count(*) from auth.users where confirmed_at >= v_start::timestamptz and confirmed_at < v_end::timestamptz),
        'published_opportunities', (select count(distinct l.opportunity_id) from public.audit_logs l where l.entity_type = 'opportunity' and l.details->>'status' = 'active' and coalesce(l.details->>'previous_status', '') <> 'active' and l.created_at >= v_start::timestamptz and l.created_at < v_end::timestamptz),
        'saved_opportunities', (select count(*) from public.saved_opportunities where saved_at >= v_start::timestamptz and saved_at < v_end::timestamptz),
        'provider_accepted_notifications', (select count(*) from public.notification_delivery_logs where outcome = 'accepted' and created_at >= v_start::timestamptz and created_at < v_end::timestamptz)
      ),
      'previous', jsonb_build_object(
        'users', (select count(*) from auth.users where created_at >= v_previous_start::timestamptz and created_at < v_start::timestamptz),
        'verified_users', (select count(*) from auth.users where confirmed_at >= v_previous_start::timestamptz and confirmed_at < v_start::timestamptz),
        'published_opportunities', (select count(distinct l.opportunity_id) from public.audit_logs l where l.entity_type = 'opportunity' and l.details->>'status' = 'active' and coalesce(l.details->>'previous_status', '') <> 'active' and l.created_at >= v_previous_start::timestamptz and l.created_at < v_start::timestamptz),
        'saved_opportunities', (select count(*) from public.saved_opportunities where saved_at >= v_previous_start::timestamptz and saved_at < v_start::timestamptz),
        'provider_accepted_notifications', (select count(*) from public.notification_delivery_logs where outcome = 'accepted' and created_at >= v_previous_start::timestamptz and created_at < v_start::timestamptz)
      )
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', d::date,
        'users', (select count(*) from auth.users u where u.created_at >= d and u.created_at < d + interval '1 day'),
        'opportunities', (select count(*) from public.opportunities o where o.created_at >= d and o.created_at < d + interval '1 day'),
        'applications', (select count(*) from public.applications a where a.updated_at >= d and a.updated_at < d + interval '1 day')
      ) order by d)
      from generate_series(v_start::timestamp, (v_end - 1)::timestamp, interval '1 day') d
    ), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('label', x.category, 'count', x.total) order by x.total desc)
      from (select category, count(*) total from public.opportunities group by category) x
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('label', x.country, 'count', x.total) order by x.total desc)
      from (
        select normalized.country, count(*) as total
        from (
          select case lower(btrim(country))
            when 'egypt' then 'مصر' when 'مصر' then 'مصر' when 'جمهورية مصر العربية' then 'مصر'
            when 'saudi arabia' then 'السعودية' when 'السعودية' then 'السعودية' when 'المملكة العربية السعودية' then 'السعودية'
            when 'united arab emirates' then 'الإمارات' when 'uae' then 'الإمارات' when 'الإمارات' then 'الإمارات' when 'الإمارات العربية المتحدة' then 'الإمارات'
            when 'jordan' then 'الأردن' when 'الأردن' then 'الأردن'
            when 'morocco' then 'المغرب' when 'المغرب' then 'المغرب'
            when 'kuwait' then 'الكويت' when 'الكويت' then 'الكويت'
            when 'qatar' then 'قطر' when 'قطر' then 'قطر'
            when 'bahrain' then 'البحرين' when 'البحرين' then 'البحرين'
            when 'oman' then 'عمان' when 'عمان' then 'عمان'
            else btrim(country)
          end as country
          from public.profiles where nullif(btrim(country), '') is not null
        ) normalized
        group by normalized.country order by count(*) desc limit 8
      ) x
    ), '[]'::jsonb),
    'application_statuses', coalesce((
      select jsonb_agg(jsonb_build_object('label', x.status, 'count', x.total) order by x.total desc)
      from (select coalesce(nullif(trim(status), ''), 'unknown') status, count(*) total from public.applications group by coalesce(nullif(trim(status), ''), 'unknown')) x
    ), '[]'::jsonb),
    'opportunities_by_status', coalesce((
      select jsonb_agg(jsonb_build_object('label', x.status, 'count', x.total) order by x.total desc)
      from (select status, count(*) total from public.opportunities group by status) x
    ), '[]'::jsonb),
    'notifications', coalesce(public.forsa_notification_metrics(), '{}'::jsonb)
  );
end;
$function$;

create or replace function public.forsa_admin_activity(p_limit integer default 30)
returns table(id bigint, actor_email text, action text, entity_type text, entity_id text, opportunity_id uuid, details jsonb, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not forsa_private.has_admin_permission('audit.view')
     and not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
  select activity.id, activity.actor_email, activity.action, activity.entity_type,
         activity.entity_id, activity.opportunity_id, activity.details, activity.created_at
  from (
    select l.id, u.email::text as actor_email, l.action, l.entity_type, l.entity_id, l.opportunity_id, l.details, l.created_at
    from public.audit_logs l left join auth.users u on u.id = l.actor_id

    union all

    select -(('x' || substr(md5('notification:' || n.id::text), 1, 15))::bit(60)::bigint) as id,
           u.email::text as actor_email, n.action, 'notification_campaign'::text as entity_type,
           n.campaign_id::text as entity_id, null::uuid as opportunity_id,
           jsonb_build_object('title', 'Notification campaign', 'campaign_id', n.campaign_id) as details, n.created_at
    from public.notification_audit_logs n left join auth.users u on u.id = n.actor_id

    union all

    select -(('x' || substr(md5('user:' || u.id::text), 1, 15))::bit(60)::bigint) as id,
           u.email::text as actor_email, 'USER_REGISTERED'::text as action, 'user'::text as entity_type,
           u.id::text as entity_id, null::uuid as opportunity_id,
           jsonb_build_object('title', 'User registration') as details, u.created_at
    from auth.users u

    union all

    select -(('x' || substr(md5('saved:' || s.user_id::text || ':' || s.opportunity_id::text || ':' || s.saved_at::text), 1, 15))::bit(60)::bigint) as id,
           u.email::text as actor_email, 'OPPORTUNITY_SAVED'::text as action, 'saved_opportunity'::text as entity_type,
           s.opportunity_id::text as entity_id, s.opportunity_id,
           jsonb_build_object('title', o.title) as details, s.saved_at as created_at
    from public.saved_opportunities s join auth.users u on u.id = s.user_id
    left join public.opportunities o on o.id = s.opportunity_id

    union all

    select -(('x' || substr(md5('application:' || a.user_id::text || ':' || a.opportunity_id::text || ':' || a.updated_at::text), 1, 15))::bit(60)::bigint) as id,
           u.email::text as actor_email, 'APPLICATION_UPDATED'::text as action, 'application'::text as entity_type,
           a.opportunity_id::text as entity_id, a.opportunity_id,
           jsonb_build_object('title', o.title, 'status', a.status) as details, a.updated_at as created_at
    from public.applications a join auth.users u on u.id = a.user_id
    left join public.opportunities o on o.id = a.opportunity_id
  ) activity
  order by activity.created_at desc, activity.id desc
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
end;
$function$;

revoke all on function public.forsa_admin_dashboard(integer, date, date) from public, anon;
grant execute on function public.forsa_admin_dashboard(integer, date, date) to authenticated;
revoke all on function public.forsa_admin_activity(integer) from public, anon;
grant execute on function public.forsa_admin_activity(integer) to authenticated;

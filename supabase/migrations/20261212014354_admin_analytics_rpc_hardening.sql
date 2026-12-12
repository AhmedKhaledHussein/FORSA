-- Keep the admin analytics implementation outside PostgREST's exposed public schema.
-- Public RPCs are SECURITY INVOKER wrappers; implementation functions retain their internal permission checks.

alter function public.forsa_admin_dashboard(integer, date, date) set schema forsa_private;
alter function public.forsa_admin_activity(integer) set schema forsa_private;

grant usage on schema forsa_private to authenticated;
revoke all on function forsa_private.forsa_admin_dashboard(integer, date, date) from public, anon;
grant execute on function forsa_private.forsa_admin_dashboard(integer, date, date) to authenticated;
revoke all on function forsa_private.forsa_admin_activity(integer) from public, anon;
grant execute on function forsa_private.forsa_admin_activity(integer) to authenticated;

create function public.forsa_admin_dashboard(
  p_days integer default 30,
  p_start_date date default null,
  p_end_date date default null
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select forsa_private.forsa_admin_dashboard(p_days, p_start_date, p_end_date);
$function$;

create function public.forsa_admin_activity(p_limit integer default 30)
returns table(
  id bigint,
  actor_email text,
  action text,
  entity_type text,
  entity_id text,
  opportunity_id uuid,
  details jsonb,
  created_at timestamptz
)
language sql
security invoker
set search_path = ''
as $function$
  select activity.id, activity.actor_email, activity.action, activity.entity_type,
         activity.entity_id, activity.opportunity_id, activity.details, activity.created_at
  from forsa_private.forsa_admin_activity(p_limit) as activity;
$function$;

revoke all on function public.forsa_admin_dashboard(integer, date, date) from public, anon;
grant execute on function public.forsa_admin_dashboard(integer, date, date) to authenticated;
revoke all on function public.forsa_admin_activity(integer) from public, anon;
grant execute on function public.forsa_admin_activity(integer) to authenticated;

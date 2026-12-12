grant usage on schema forsa_private to authenticated;

alter function public.forsa_admin_user_profile_details(uuid) set schema forsa_private;
alter function forsa_private.forsa_admin_user_profile_details(uuid) rename to forsa_admin_user_profile_details_internal;
revoke all on function forsa_private.forsa_admin_user_profile_details_internal(uuid) from public,anon;
grant execute on function forsa_private.forsa_admin_user_profile_details_internal(uuid) to authenticated;

create or replace function public.forsa_admin_user_profile_details(p_user_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
select forsa_private.forsa_admin_user_profile_details_internal(p_user_id);
$function$;
revoke all on function public.forsa_admin_user_profile_details(uuid) from public,anon;
grant execute on function public.forsa_admin_user_profile_details(uuid) to authenticated;

alter function public.forsa_admin_dashboard(integer,date,date) rename to forsa_admin_dashboard_with_profile_completion;
alter function public.forsa_admin_dashboard_with_profile_completion(integer,date,date) set schema forsa_private;
revoke all on function forsa_private.forsa_admin_dashboard_with_profile_completion(integer,date,date) from public,anon;
grant execute on function forsa_private.forsa_admin_dashboard_with_profile_completion(integer,date,date) to authenticated;

create or replace function public.forsa_admin_dashboard(
  p_days integer default 30,
  p_start_date date default null,
  p_end_date date default null
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
select forsa_private.forsa_admin_dashboard_with_profile_completion(p_days,p_start_date,p_end_date);
$function$;
revoke all on function public.forsa_admin_dashboard(integer,date,date) from public,anon;
grant execute on function public.forsa_admin_dashboard(integer,date,date) to authenticated;

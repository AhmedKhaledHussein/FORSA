create or replace function public.forsa_admin_dashboard(
  p_days integer default 30,
  p_start_date date default null,
  p_end_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_data jsonb;
  v_profiles_complete bigint;
  v_profile_completion_rate numeric;
begin
  if not coalesce(forsa_private.has_admin_permission('dashboard.view'),false) then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  v_data := forsa_private.forsa_admin_dashboard(p_days,p_start_date,p_end_date);
  with profile_sections as (
    select p.user_id,(
      (case when nullif(trim(p.full_name),'') is not null and nullif(trim(p.country),'') is not null and p.user_type is not null and nullif(trim(p.headline),'') is not null and nullif(trim(p.summary),'') is not null then 1 else 0 end) +
      (case when exists(select 1 from public.profile_education e where e.user_id=p.user_id) then 1 else 0 end) +
      (case when exists(select 1 from public.profile_experiences e where e.user_id=p.user_id) then 1 else 0 end) +
      (case when (select count(*) from public.profile_skills s where s.user_id=p.user_id)>=3 then 1 else 0 end) +
      (case when exists(select 1 from public.profile_projects x where x.user_id=p.user_id) then 1 else 0 end) +
      (case when exists(select 1 from public.profile_certifications c where c.user_id=p.user_id) then 1 else 0 end) +
      (case when exists(select 1 from public.profile_languages l where l.user_id=p.user_id) then 1 else 0 end) +
      (case when exists(select 1 from public.profile_social_links l where l.user_id=p.user_id) then 1 else 0 end) +
      (case when cardinality(coalesce(p.target_opportunity_types,'{}'))>0 or cardinality(coalesce(p.interest_areas,'{}'))>0 or cardinality(coalesce(p.target_roles,'{}'))>0 or cardinality(coalesce(p.target_countries,'{}'))>0 or cardinality(coalesce(p.preferred_work_modes,'{}'))>0 then 1 else 0 end)
    ) as completed_sections
    from public.profiles p
  )
  select count(*) filter (where completed_sections=9),coalesce(round(100.0*avg(completed_sections)/9.0,1),0)
  into v_profiles_complete,v_profile_completion_rate
  from profile_sections;
  v_data := jsonb_set(v_data,'{metrics,profiles_complete}',to_jsonb(coalesce(v_profiles_complete,0)),true);
  v_data := jsonb_set(v_data,'{metrics,profile_completion_rate}',to_jsonb(coalesce(v_profile_completion_rate,0)),true);
  return v_data;
end;
$function$;
revoke all on function public.forsa_admin_dashboard(integer,date,date) from public,anon;
grant execute on function public.forsa_admin_dashboard(integer,date,date) to authenticated;

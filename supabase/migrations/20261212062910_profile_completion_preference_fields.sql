create or replace function public.forsa_my_profile_completion()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
with p as (
  select * from public.profiles where user_id=(select auth.uid())
),
c as (
  select
    (select count(*)::integer from public.profile_education where user_id=(select auth.uid())) as education_count,
    (select count(*)::integer from public.profile_experiences where user_id=(select auth.uid())) as experience_count,
    (select count(*)::integer from public.profile_skills where user_id=(select auth.uid())) as skills_count,
    (select count(*)::integer from public.profile_projects where user_id=(select auth.uid())) as projects_count,
    (select count(*)::integer from public.profile_certifications where user_id=(select auth.uid())) as certifications_count,
    (select count(*)::integer from public.profile_languages where user_id=(select auth.uid())) as languages_count,
    (select count(*)::integer from public.profile_social_links where user_id=(select auth.uid())) as links_count
)
select jsonb_build_object(
  'completion', case when p.user_id is null then 0 else round(100.0 * (
    (case when nullif(trim(p.full_name),'') is not null and nullif(trim(p.country),'') is not null and p.user_type is not null and nullif(trim(p.headline),'') is not null and nullif(trim(p.summary),'') is not null then 1 else 0 end) +
    (case when c.education_count>0 then 1 else 0 end) +
    (case when c.experience_count>0 then 1 else 0 end) +
    (case when c.skills_count>=3 then 1 else 0 end) +
    (case when c.projects_count>0 then 1 else 0 end) +
    (case when c.certifications_count>0 then 1 else 0 end) +
    (case when c.languages_count>0 then 1 else 0 end) +
    (case when c.links_count>0 then 1 else 0 end) +
    (case when cardinality(coalesce(p.target_opportunity_types,'{}'))>0 or cardinality(coalesce(p.interest_areas,'{}'))>0 or cardinality(coalesce(p.target_roles,'{}'))>0 or cardinality(coalesce(p.target_countries,'{}'))>0 or cardinality(coalesce(p.preferred_work_modes,'{}'))>0 then 1 else 0 end)
  ) / 9.0)::integer end,
  'education_count',coalesce(c.education_count,0),
  'experience_count',coalesce(c.experience_count,0),
  'skills_count',coalesce(c.skills_count,0),
  'projects_count',coalesce(c.projects_count,0),
  'certifications_count',coalesce(c.certifications_count,0),
  'languages_count',coalesce(c.languages_count,0),
  'links_count',coalesce(c.links_count,0)
)
from (select 1) seed
left join p on true
cross join c;
$function$;
revoke all on function public.forsa_my_profile_completion() from public, anon;
grant execute on function public.forsa_my_profile_completion() to authenticated;

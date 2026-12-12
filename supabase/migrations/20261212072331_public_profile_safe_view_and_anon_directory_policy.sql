create or replace view public.forsa_public_profile_data
with (security_barrier=true)
as
select
  p.public_profile_slug,
  jsonb_build_object(
    'full_name',p.full_name,
    'headline',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.headline else null end,
    'summary',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.summary else null end,
    'country',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.country else null end,
    'city',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.city else null end,
    'user_type',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.user_type else null end,
    'institution_name',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.institution_name else null end
  ) as profile,
  coalesce(p.public_profile_sections,'{}') as sections,
  case when 'education'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('institution_name',e.institution_name,'institution_name_en',e.institution_name_en,'institution_country_code',e.institution_country_code,'degree_level',e.degree_level,'field_of_study',e.field_of_study,'start_year',e.start_year,'end_year',e.end_year,'is_current',e.is_current,'grade',e.grade,'description',e.description) order by e.is_current desc,e.end_year desc nulls first) from public.profile_education e where e.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as education,
  case when 'experience'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('experience_type',e.experience_type,'role_title',e.role_title,'organization_name',e.organization_name,'location',e.location,'employment_type',e.employment_type,'start_date',e.start_date,'end_date',e.end_date,'is_current',e.is_current,'description',e.description) order by e.is_current desc,e.start_date desc nulls last) from public.profile_experiences e where e.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as experience,
  case when 'skills'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('skill_name',s.skill_name,'proficiency',s.proficiency,'is_featured',s.is_featured) order by s.is_featured desc,s.sort_order,s.skill_name) from public.profile_skills s where s.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as skills,
  case when 'projects'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('title',x.title,'description',x.description,'role',x.role,'technologies',x.technologies,'repository_url',x.repository_url,'live_url',x.live_url,'cover_image_url',x.cover_image_url,'start_date',x.start_date,'end_date',x.end_date,'is_featured',x.is_featured) order by x.is_featured desc,x.sort_order,x.created_at desc) from public.profile_projects x where x.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as projects,
  case when 'certifications'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('name',c.name,'issuing_organization',c.issuing_organization,'credential_url',c.credential_url,'issue_date',c.issue_date,'expiry_date',c.expiry_date,'no_expiry',c.no_expiry,'description',c.description) order by c.issue_date desc nulls last) from public.profile_certifications c where c.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as certifications,
  case when 'languages'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('language_name',l.language_name,'proficiency',l.proficiency) order by l.language_name) from public.profile_languages l where l.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as languages,
  case when 'links'=any(coalesce(p.public_profile_sections,'{}')) then
    coalesce((select jsonb_agg(jsonb_build_object('platform',l.platform,'label',l.label,'url',l.url) order by l.sort_order,l.platform) from public.profile_social_links l where l.user_id=p.user_id),'[]'::jsonb)
    else '[]'::jsonb end as links
from public.profiles p
where p.profile_visibility='public'
  and nullif(trim(p.public_profile_slug),'') is not null;

revoke all on public.forsa_public_profile_data from public;
grant select on public.forsa_public_profile_data to anon,authenticated;

create or replace function public.forsa_public_profile(p_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
select jsonb_build_object(
  'profile',d.profile,'sections',d.sections,'education',d.education,
  'experience',d.experience,'skills',d.skills,'projects',d.projects,
  'certifications',d.certifications,'languages',d.languages,'links',d.links
)
from public.forsa_public_profile_data d
where lower(d.public_profile_slug)=lower(trim(coalesce(p_slug,'')));
$function$;
revoke all on function public.forsa_public_profile(text) from public;
grant execute on function public.forsa_public_profile(text) to anon,authenticated;

drop policy if exists institution_suggestions_public_approved on public.institution_suggestions;
create policy institution_suggestions_public_approved
on public.institution_suggestions
for select
to anon
using (status='approved');

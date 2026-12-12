alter table public.profiles
  add column if not exists profile_visibility text not null default 'private',
  add column if not exists public_profile_slug text,
  add column if not exists public_profile_sections text[] not null default '{}';
alter table public.profile_languages alter column proficiency set default 'conversational';

do $$ begin
  if not exists (select 1 from pg_constraint where conname='profiles_profile_visibility_check') then
    alter table public.profiles add constraint profiles_profile_visibility_check check (profile_visibility in ('private','public'));
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_public_profile_slug_check') then
    alter table public.profiles add constraint profiles_public_profile_slug_check check (public_profile_slug is null or public_profile_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_public_profile_sections_check') then
    alter table public.profiles add constraint profiles_public_profile_sections_check check (public_profile_sections <@ array['education','experience','skills','projects','certifications','languages','links']::text[]);
  end if;
end $$;
create unique index if not exists profiles_public_profile_slug_uidx on public.profiles (lower(public_profile_slug)) where public_profile_slug is not null;

insert into public.profile_skills (user_id, skill_name)
select p.user_id, trim(value)
from public.profiles p
cross join lateral regexp_split_to_table(coalesce(p.skills,''), '[,;،\n|/•·]+') as value
where trim(value) <> ''
  and not exists (select 1 from public.profile_skills s where s.user_id=p.user_id and lower(trim(s.skill_name))=lower(trim(value)));

insert into public.profile_languages (user_id, language_name, proficiency)
select p.user_id, trim(value), 'conversational'
from public.profiles p
cross join lateral regexp_split_to_table(coalesce(p.languages,''), '[,;،\n|/•·]+|[[:space:]]+\.[[:space:]]*') as value
where trim(value) <> ''
  and not exists (select 1 from public.profile_languages l where l.user_id=p.user_id and lower(trim(l.language_name))=lower(trim(value)));

insert into public.profile_education (user_id,institution_name,institution_country_code,degree_level,field_of_study,end_year,is_current)
select p.user_id,coalesce(p.institution_name,''),coalesce(p.institution_country_code,''),coalesce(p.education_level,''),coalesce(p.major,''),p.graduation_year,false
from public.profiles p
where (nullif(trim(p.education_level),'') is not null or nullif(trim(p.major),'') is not null or nullif(trim(p.institution_name),'') is not null or p.graduation_year is not null)
  and not exists (select 1 from public.profile_education e where e.user_id=p.user_id);

create or replace function public.forsa_admin_user_profile_details(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
declare result jsonb;
begin
  if p_user_id is null then raise exception 'User ID is required' using errcode='22023'; end if;
  if not coalesce(forsa_private.has_admin_permission('users.view'),false)
     and not coalesce(forsa_private.has_admin_permission('roles.manage'),false) then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  select jsonb_build_object(
    'account',jsonb_build_object('user_id',u.id,'email',u.email,'created_at',u.created_at,'confirmed',u.email_confirmed_at is not null,'last_sign_in_at',u.last_sign_in_at,'role',coalesce(am.role,'user')),
    'profile',case when p.user_id is null then null else to_jsonb(p) end,
    'education',coalesce((select jsonb_agg(to_jsonb(e) order by e.is_current desc,e.end_year desc nulls first,e.created_at) from public.profile_education e where e.user_id=u.id),'[]'::jsonb),
    'experience',coalesce((select jsonb_agg(to_jsonb(e) order by e.is_current desc,e.start_date desc nulls last,e.created_at) from public.profile_experiences e where e.user_id=u.id),'[]'::jsonb),
    'skills',coalesce((select jsonb_agg(to_jsonb(s) order by s.is_featured desc,s.sort_order,s.skill_name) from public.profile_skills s where s.user_id=u.id),'[]'::jsonb),
    'projects',coalesce((select jsonb_agg(to_jsonb(x) order by x.is_featured desc,x.sort_order,x.created_at desc) from public.profile_projects x where x.user_id=u.id),'[]'::jsonb),
    'certifications',coalesce((select jsonb_agg(to_jsonb(c) order by c.issue_date desc nulls last,c.created_at desc) from public.profile_certifications c where c.user_id=u.id),'[]'::jsonb),
    'languages',coalesce((select jsonb_agg(to_jsonb(l) order by l.language_name) from public.profile_languages l where l.user_id=u.id),'[]'::jsonb),
    'links',coalesce((select jsonb_agg(to_jsonb(l) order by l.sort_order,l.platform) from public.profile_social_links l where l.user_id=u.id),'[]'::jsonb),
    'counts',jsonb_build_object(
      'education',(select count(*) from public.profile_education where user_id=u.id),
      'experience',(select count(*) from public.profile_experiences where user_id=u.id),
      'skills',(select count(*) from public.profile_skills where user_id=u.id),
      'projects',(select count(*) from public.profile_projects where user_id=u.id),
      'certifications',(select count(*) from public.profile_certifications where user_id=u.id),
      'languages',(select count(*) from public.profile_languages where user_id=u.id),
      'links',(select count(*) from public.profile_social_links where user_id=u.id),
      'applications',(select count(*) from public.applications where user_id=u.id),
      'saved',(select count(*) from public.saved_opportunities where user_id=u.id)
    ),
    'profile_completion',case when p.user_id is null then 0 else round(100.0 * (
      (case when nullif(trim(p.full_name),'') is not null and nullif(trim(p.country),'') is not null and p.user_type is not null and nullif(trim(p.headline),'') is not null and nullif(trim(p.summary),'') is not null then 1 else 0 end) +
      (case when (select count(*) from public.profile_education where user_id=u.id)>0 then 1 else 0 end) +
      (case when (select count(*) from public.profile_experiences where user_id=u.id)>0 then 1 else 0 end) +
      (case when (select count(*) from public.profile_skills where user_id=u.id)>=3 then 1 else 0 end) +
      (case when (select count(*) from public.profile_projects where user_id=u.id)>0 then 1 else 0 end) +
      (case when (select count(*) from public.profile_certifications where user_id=u.id)>0 then 1 else 0 end) +
      (case when (select count(*) from public.profile_languages where user_id=u.id)>0 then 1 else 0 end) +
      (case when (select count(*) from public.profile_social_links where user_id=u.id)>0 then 1 else 0 end) +
      (case when cardinality(coalesce(p.target_opportunity_types,'{}'))>0 or cardinality(coalesce(p.interest_areas,'{}'))>0 or cardinality(coalesce(p.target_roles,'{}'))>0 or cardinality(coalesce(p.target_countries,'{}'))>0 or cardinality(coalesce(p.preferred_work_modes,'{}'))>0 then 1 else 0 end)
    ) / 9.0)::integer end
  ) into result
  from auth.users u left join public.admin_members am on am.user_id=u.id left join public.profiles p on p.user_id=u.id
  where u.id=p_user_id;
  if result is null then raise exception 'User not found' using errcode='P0002'; end if;
  return result;
end;
$function$;
revoke all on function public.forsa_admin_user_profile_details(uuid) from public,anon;
grant execute on function public.forsa_admin_user_profile_details(uuid) to authenticated;

drop policy if exists profile_avatars_admin_read on storage.objects;
create policy profile_avatars_admin_read on storage.objects for select to authenticated
using (bucket_id='profile-avatars' and ((select forsa_private.has_admin_permission('users.view')) or (select forsa_private.has_admin_permission('roles.manage'))));
drop policy if exists profile_resumes_admin_read on storage.objects;
create policy profile_resumes_admin_read on storage.objects for select to authenticated
using (bucket_id='profile-resumes' and ((select forsa_private.has_admin_permission('users.view')) or (select forsa_private.has_admin_permission('roles.manage'))));

create or replace function public.forsa_public_profile(p_slug text)
returns jsonb language sql stable security definer set search_path = ''
as $function$
select jsonb_build_object(
  'profile',jsonb_build_object('full_name',p.full_name,'headline',p.headline,'summary',p.summary,'country',p.country,'city',p.city,'user_type',p.user_type,'institution_name',p.institution_name),
  'sections',coalesce(p.public_profile_sections,'{}'),
  'education',case when 'education'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('institution_name',e.institution_name,'institution_name_en',e.institution_name_en,'institution_country_code',e.institution_country_code,'degree_level',e.degree_level,'field_of_study',e.field_of_study,'start_year',e.start_year,'end_year',e.end_year,'is_current',e.is_current,'grade',e.grade,'description',e.description) order by e.is_current desc,e.end_year desc nulls first) from public.profile_education e where e.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end,
  'experience',case when 'experience'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('experience_type',e.experience_type,'role_title',e.role_title,'organization_name',e.organization_name,'location',e.location,'employment_type',e.employment_type,'start_date',e.start_date,'end_date',e.end_date,'is_current',e.is_current,'description',e.description) order by e.is_current desc,e.start_date desc nulls last) from public.profile_experiences e where e.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end,
  'skills',case when 'skills'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('skill_name',s.skill_name,'proficiency',s.proficiency,'is_featured',s.is_featured) order by s.is_featured desc,s.sort_order,s.skill_name) from public.profile_skills s where s.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end,
  'projects',case when 'projects'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('title',x.title,'description',x.description,'role',x.role,'technologies',x.technologies,'repository_url',x.repository_url,'live_url',x.live_url,'cover_image_url',x.cover_image_url,'start_date',x.start_date,'end_date',x.end_date,'is_featured',x.is_featured) order by x.is_featured desc,x.sort_order,x.created_at desc) from public.profile_projects x where x.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end,
  'certifications',case when 'certifications'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('name',c.name,'issuing_organization',c.issuing_organization,'credential_url',c.credential_url,'issue_date',c.issue_date,'expiry_date',c.expiry_date,'no_expiry',c.no_expiry,'description',c.description) order by c.issue_date desc nulls last) from public.profile_certifications c where c.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end,
  'languages',case when 'languages'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('language_name',l.language_name,'proficiency',l.proficiency) order by l.language_name) from public.profile_languages l where l.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end,
  'links',case when 'links'=any(coalesce(p.public_profile_sections,'{}')) then coalesce((select jsonb_agg(jsonb_build_object('platform',l.platform,'label',l.label,'url',l.url) order by l.sort_order,l.platform) from public.profile_social_links l where l.user_id=p.user_id),'[]'::jsonb) else '[]'::jsonb end
)
from public.profiles p
where lower(p.public_profile_slug)=lower(trim(coalesce(p_slug,''))) and p.profile_visibility='public' and nullif(trim(p.public_profile_slug),'') is not null;
$function$;
revoke all on function public.forsa_public_profile(text) from public;
grant execute on function public.forsa_public_profile(text) to anon,authenticated;

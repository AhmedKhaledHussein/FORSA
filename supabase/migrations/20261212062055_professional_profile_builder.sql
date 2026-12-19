-- FORSA Professional Profile Builder: structured career data, directory submissions and private profile assets.

alter table public.profiles
  add column if not exists country_code text not null default '',
  add column if not exists city text not null default '',
  add column if not exists user_type text,
  add column if not exists other_user_type text not null default '',
  add column if not exists headline text not null default '',
  add column if not exists summary text not null default '',
  add column if not exists institution_name text not null default '',
  add column if not exists institution_country_code text not null default '',
  add column if not exists institution_classification text not null default '',
  add column if not exists institution_ownership text not null default '',
  add column if not exists target_roles text[] not null default '{}',
  add column if not exists interest_areas text[] not null default '{}',
  add column if not exists target_countries text[] not null default '{}',
  add column if not exists target_opportunity_types text[] not null default '{}',
  add column if not exists preferred_work_modes text[] not null default '{}',
  add column if not exists avatar_path text,
  add column if not exists resume_path text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='profiles_user_type_check') then
    alter table public.profiles add constraint profiles_user_type_check
      check (user_type is null or user_type in ('student','graduate','employee','postgraduate','researcher','freelancer','entrepreneur','employer','other'));
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_country_code_check') then
    alter table public.profiles add constraint profiles_country_code_check check (length(country_code)<=2 and length(institution_country_code)<=2);
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_headline_length_check') then
    alter table public.profiles add constraint profiles_headline_length_check check (length(headline)<=180 and length(summary)<=3000 and length(other_user_type)<=100 and length(city)<=120 and length(institution_name)<=240);
  end if;
end $$;

create table if not exists public.profile_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_name text not null check (length(trim(skill_name)) between 1 and 100),
  proficiency text not null default 'intermediate' check (proficiency in ('beginner','intermediate','advanced','expert')),
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profile_skills_user_name_uidx on public.profile_skills(user_id, lower(trim(skill_name)));
create index if not exists profile_skills_user_order_idx on public.profile_skills(user_id, is_featured desc, sort_order, created_at);

create table if not exists public.profile_education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  institution_name text not null default '' check (length(institution_name)<=240),
  institution_name_en text not null default '' check (length(institution_name_en)<=240),
  institution_country_code text not null default '' check (length(institution_country_code)<=2),
  institution_source_id text not null default '',
  institution_classification text not null default '',
  institution_ownership text not null default '',
  degree_level text not null default '' check (length(degree_level)<=80),
  field_of_study text not null default '' check (length(field_of_study)<=160),
  start_year integer,
  end_year integer,
  is_current boolean not null default false,
  grade text not null default '' check (length(grade)<=80),
  description text not null default '' check (length(description)<=2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_year is null or start_year between 1950 and 2200),
  check (end_year is null or end_year between 1950 and 2200),
  check (start_year is null or end_year is null or end_year>=start_year)
);
create index if not exists profile_education_user_idx on public.profile_education(user_id, is_current desc, end_year desc nulls first);

create table if not exists public.profile_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  experience_type text not null default 'job' check (experience_type in ('job','internship','freelance','volunteering','student_activity','research','apprenticeship')),
  role_title text not null check (length(trim(role_title)) between 1 and 160),
  organization_name text not null default '' check (length(organization_name)<=200),
  location text not null default '' check (length(location)<=160),
  employment_type text not null default '' check (length(employment_type)<=60),
  start_date date,
  end_date date,
  is_current boolean not null default false,
  description text not null default '' check (length(description)<=3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date>=start_date)
);
create index if not exists profile_experiences_user_idx on public.profile_experiences(user_id, is_current desc, start_date desc nulls last);

create table if not exists public.profile_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 180),
  description text not null default '' check (length(description)<=4000),
  role text not null default '' check (length(role)<=160),
  technologies text[] not null default '{}',
  repository_url text not null default '' check (repository_url='' or repository_url ~ '^https://[^[:space:]]+$'),
  live_url text not null default '' check (live_url='' or live_url ~ '^https://[^[:space:]]+$'),
  cover_image_url text not null default '' check (cover_image_url='' or cover_image_url ~ '^https://[^[:space:]]+$'),
  start_date date,
  end_date date,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date>=start_date)
);
create index if not exists profile_projects_user_idx on public.profile_projects(user_id, is_featured desc, sort_order, created_at desc);

create table if not exists public.profile_certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 180),
  issuing_organization text not null default '' check (length(issuing_organization)<=180),
  credential_id text not null default '' check (length(credential_id)<=160),
  credential_url text not null default '' check (credential_url='' or credential_url ~ '^https://[^[:space:]]+$'),
  issue_date date,
  expiry_date date,
  no_expiry boolean not null default false,
  description text not null default '' check (length(description)<=1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (issue_date is null or expiry_date is null or expiry_date>=issue_date)
);
create index if not exists profile_certifications_user_idx on public.profile_certifications(user_id, issue_date desc nulls last);

create table if not exists public.profile_languages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language_name text not null check (length(trim(language_name)) between 1 and 80),
  proficiency text not null default 'intermediate' check (proficiency in ('basic','conversational','professional','fluent','native')),
  created_at timestamptz not null default now()
);
create unique index if not exists profile_languages_user_name_uidx on public.profile_languages(user_id, lower(trim(language_name)));

create table if not exists public.profile_social_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('linkedin','github','portfolio','behance','dribbble','x','instagram','youtube','website','other')),
  label text not null default '' check (length(label)<=80),
  url text not null check (url ~ '^https://[^[:space:]]+$' and length(url)<=2048),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profile_social_links_user_platform_uidx on public.profile_social_links(user_id, platform) where platform<>'other';
create index if not exists profile_social_links_user_order_idx on public.profile_social_links(user_id, sort_order);

create table if not exists public.institution_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 240),
  country_code text not null check (length(country_code)=2),
  city text not null default '' check (length(city)<=120),
  institution_type text not null default 'university' check (institution_type in ('university','college','institute','academy','technical','other')),
  ownership text not null default 'unknown' check (ownership in ('public','private','national','international','government_supervised','military','unknown')),
  website text not null default '' check (website='' or website ~ '^https://[^[:space:]]+$'),
  notes text not null default '' check (length(notes)<=1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  review_note text not null default '' check (length(review_note)<=1000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists institution_suggestions_status_idx on public.institution_suggestions(status, created_at desc);
create index if not exists institution_suggestions_user_idx on public.institution_suggestions(user_id, created_at desc);

-- Every profile-owned table is private to its owner.
do $$ declare t text; begin
  foreach t in array array['profile_skills','profile_education','profile_experiences','profile_projects','profile_certifications','profile_languages','profile_social_links','institution_suggestions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

drop policy if exists profile_skills_select_own on public.profile_skills;
create policy profile_skills_select_own on public.profile_skills for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_skills_insert_own on public.profile_skills;
create policy profile_skills_insert_own on public.profile_skills for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_skills_update_own on public.profile_skills;
create policy profile_skills_update_own on public.profile_skills for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_skills_delete_own on public.profile_skills;
create policy profile_skills_delete_own on public.profile_skills for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists profile_education_select_own on public.profile_education;
create policy profile_education_select_own on public.profile_education for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_education_insert_own on public.profile_education;
create policy profile_education_insert_own on public.profile_education for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_education_update_own on public.profile_education;
create policy profile_education_update_own on public.profile_education for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_education_delete_own on public.profile_education;
create policy profile_education_delete_own on public.profile_education for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists profile_experiences_select_own on public.profile_experiences;
create policy profile_experiences_select_own on public.profile_experiences for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_experiences_insert_own on public.profile_experiences;
create policy profile_experiences_insert_own on public.profile_experiences for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_experiences_update_own on public.profile_experiences;
create policy profile_experiences_update_own on public.profile_experiences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_experiences_delete_own on public.profile_experiences;
create policy profile_experiences_delete_own on public.profile_experiences for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists profile_projects_select_own on public.profile_projects;
create policy profile_projects_select_own on public.profile_projects for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_projects_insert_own on public.profile_projects;
create policy profile_projects_insert_own on public.profile_projects for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_projects_update_own on public.profile_projects;
create policy profile_projects_update_own on public.profile_projects for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_projects_delete_own on public.profile_projects;
create policy profile_projects_delete_own on public.profile_projects for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists profile_certifications_select_own on public.profile_certifications;
create policy profile_certifications_select_own on public.profile_certifications for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_certifications_insert_own on public.profile_certifications;
create policy profile_certifications_insert_own on public.profile_certifications for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_certifications_update_own on public.profile_certifications;
create policy profile_certifications_update_own on public.profile_certifications for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_certifications_delete_own on public.profile_certifications;
create policy profile_certifications_delete_own on public.profile_certifications for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists profile_languages_select_own on public.profile_languages;
create policy profile_languages_select_own on public.profile_languages for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_languages_insert_own on public.profile_languages;
create policy profile_languages_insert_own on public.profile_languages for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_languages_update_own on public.profile_languages;
create policy profile_languages_update_own on public.profile_languages for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_languages_delete_own on public.profile_languages;
create policy profile_languages_delete_own on public.profile_languages for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists profile_social_links_select_own on public.profile_social_links;
create policy profile_social_links_select_own on public.profile_social_links for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists profile_social_links_insert_own on public.profile_social_links;
create policy profile_social_links_insert_own on public.profile_social_links for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists profile_social_links_update_own on public.profile_social_links;
create policy profile_social_links_update_own on public.profile_social_links for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists profile_social_links_delete_own on public.profile_social_links;
create policy profile_social_links_delete_own on public.profile_social_links for delete to authenticated using ((select auth.uid())=user_id);

drop policy if exists institution_suggestions_select_owner_or_admin on public.institution_suggestions;
create policy institution_suggestions_select_owner_or_admin on public.institution_suggestions for select to authenticated using ((select auth.uid())=user_id or (select forsa_private.has_admin_permission('catalog.manage')));
drop policy if exists institution_suggestions_insert_own on public.institution_suggestions;
create policy institution_suggestions_insert_own on public.institution_suggestions for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists institution_suggestions_update_admin on public.institution_suggestions;
create policy institution_suggestions_update_admin on public.institution_suggestions for update to authenticated using ((select forsa_private.has_admin_permission('catalog.manage'))) with check ((select forsa_private.has_admin_permission('catalog.manage')));

-- Private file buckets; each user's files live under their own auth UUID folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-avatars','profile-avatars',false,3145728,array['image/jpeg','image/png','image/webp']),
  ('profile-resumes','profile-resumes',false,8388608,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists profile_avatars_select_own on storage.objects;
create policy profile_avatars_select_own on storage.objects for select to authenticated using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_avatars_insert_own on storage.objects;
create policy profile_avatars_insert_own on storage.objects for insert to authenticated with check (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_avatars_update_own on storage.objects;
create policy profile_avatars_update_own on storage.objects for update to authenticated using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text) with check (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_avatars_delete_own on storage.objects;
create policy profile_avatars_delete_own on storage.objects for delete to authenticated using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists profile_resumes_select_own on storage.objects;
create policy profile_resumes_select_own on storage.objects for select to authenticated using (bucket_id='profile-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_resumes_insert_own on storage.objects;
create policy profile_resumes_insert_own on storage.objects for insert to authenticated with check (bucket_id='profile-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_resumes_update_own on storage.objects;
create policy profile_resumes_update_own on storage.objects for update to authenticated using (bucket_id='profile-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text) with check (bucket_id='profile-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_resumes_delete_own on storage.objects;
create policy profile_resumes_delete_own on storage.objects for delete to authenticated using (bucket_id='profile-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);


-- One consistent completion calculation for the dashboard and profile builder.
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
    (case when cardinality(coalesce(p.target_opportunity_types,'{}'))>0 or cardinality(coalesce(p.interest_areas,'{}'))>0 or cardinality(coalesce(p.target_countries,'{}'))>0 then 1 else 0 end)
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

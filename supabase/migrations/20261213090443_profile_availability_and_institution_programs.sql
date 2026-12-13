-- Keep the schema history in Git aligned with the production migration.
alter table public.profile_education
  add column if not exists gpa numeric,
  add column if not exists institution_logo_url text not null default '',
  add column if not exists institution_website text not null default '',
  add column if not exists institution_city text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profile_education_gpa_range_check'
      and conrelid = 'public.profile_education'::regclass
  ) then
    alter table public.profile_education
      add constraint profile_education_gpa_range_check
      check (gpa is null or (gpa >= 0 and gpa <= 4));
  end if;
end $$;

create table if not exists public.profile_availability (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  timezone text not null default 'UTC',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_availability_valid_range check (end_time > start_time),
  constraint profile_availability_unique_slot unique (user_id, day_of_week, start_time, end_time)
);

create index if not exists profile_availability_user_day_idx
  on public.profile_availability(user_id, day_of_week, start_time);

alter table public.profile_availability enable row level security;

drop policy if exists profile_availability_owner_select on public.profile_availability;
create policy profile_availability_owner_select on public.profile_availability
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists profile_availability_owner_insert on public.profile_availability;
create policy profile_availability_owner_insert on public.profile_availability
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists profile_availability_owner_update on public.profile_availability;
create policy profile_availability_owner_update on public.profile_availability
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists profile_availability_owner_delete on public.profile_availability;
create policy profile_availability_owner_delete on public.profile_availability
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.profile_availability to authenticated;

create table if not exists public.institution_programs (
  id uuid primary key default gen_random_uuid(),
  institution_source_id text not null,
  institution_name text not null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  program_name text not null,
  program_name_ar text not null default '',
  degree_level text not null default '',
  source_url text not null default '',
  verified boolean not null default false,
  enabled boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists institution_programs_lookup_idx
  on public.institution_programs(institution_source_id, enabled, verified, program_name);

alter table public.institution_programs enable row level security;

drop policy if exists institution_programs_verified_read on public.institution_programs;
create policy institution_programs_verified_read on public.institution_programs
  for select to anon, authenticated using (enabled = true and verified = true);

drop policy if exists institution_programs_catalog_admin on public.institution_programs;
create policy institution_programs_catalog_admin on public.institution_programs
  for all to authenticated
  using (forsa_private.has_admin_permission('catalog.manage'))
  with check (forsa_private.has_admin_permission('catalog.manage'));

grant select on public.institution_programs to anon, authenticated;
grant insert, update, delete on public.institution_programs to authenticated;

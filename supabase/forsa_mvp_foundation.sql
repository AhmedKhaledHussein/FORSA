
create table public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '' check(length(full_name)<=120),
 country text not null default '' check(length(country)<=100),
 education_level text not null default '' check(length(education_level)<=80),
 major text not null default '' check(length(major)<=120),
 skills text not null default '' check(length(skills)<=2000),
 preferred_category text not null default '' check(preferred_category in ('','scholarship','internship','job','course','program','competition')),
 updated_at timestamptz not null default now()
);
create table public.admin_members (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.opportunities (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(trim(title)) between 1 and 200),
 organization text not null check(length(trim(organization)) between 1 and 200),
 category text not null check(category in ('scholarship','internship','job','course','program','competition')),
 summary text not null check(length(summary) between 1 and 10000),
 country text not null default '',
 official_url text not null check(official_url ~ '^https://[^[:space:]]+$' and length(official_url)<=2048),
 eligibility text not null default '',
 required_country text not null default '',
 required_education text not null default '',
 deadline_at timestamptz,
 last_verified_at timestamptz,
 status text not null default 'draft' check(status in ('draft','active','suspended','expired')),
 created_at timestamptz not null default now(),
 check(status <> 'active' or last_verified_at is not null)
);
create index opportunities_status_deadline on public.opportunities(status,deadline_at);
create index opportunities_category on public.opportunities(category);
create table public.saved_opportunities (
 user_id uuid not null references auth.users(id) on delete cascade,
 opportunity_id uuid not null references public.opportunities(id) on delete cascade,
 saved_at timestamptz not null default now(),
 primary key(user_id,opportunity_id)
);
create table public.applications (
 user_id uuid not null references auth.users(id) on delete cascade,
 opportunity_id uuid not null references public.opportunities(id) on delete cascade,
 status text not null default 'interested' check(status in ('interested','preparing','applied','interview','accepted','rejected','withdrawn')),
 notes text not null default '' check(length(notes)<=5000),
 updated_at timestamptz not null default now(),
 primary key(user_id,opportunity_id)
);
create table public.audit_logs (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null,
 opportunity_id uuid,
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.admin_members enable row level security;
alter table public.opportunities enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.profiles, public.admin_members, public.opportunities, public.saved_opportunities, public.applications, public.audit_logs from anon, authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.admin_members to authenticated;
grant select on public.opportunities to anon,authenticated;
grant insert,update on public.opportunities to authenticated;
grant select,insert,delete on public.saved_opportunities to authenticated;
grant select,insert,update,delete on public.applications to authenticated;
grant select on public.audit_logs to authenticated;
create policy own_profile_read on public.profiles for select to authenticated using ((select auth.uid())=user_id);
create policy own_profile_insert on public.profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_profile_update on public.profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_admin_membership on public.admin_members for select to authenticated using ((select auth.uid())=user_id);
create policy visible_opportunities on public.opportunities for select to anon, authenticated using (status='active' and last_verified_at is not null and (deadline_at is null or deadline_at>now()));
create policy admin_opportunity_read on public.opportunities for select to authenticated using (exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy admin_opportunity_insert on public.opportunities for insert to authenticated with check (exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy admin_opportunity_update on public.opportunities for update to authenticated using (exists(select 1 from public.admin_members where user_id=(select auth.uid()))) with check (exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy own_saved_read on public.saved_opportunities for select to authenticated using ((select auth.uid())=user_id);
create policy own_saved_insert on public.saved_opportunities for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.opportunities o where o.id=opportunity_id and o.status='active' and (o.deadline_at is null or o.deadline_at>now())));
create policy own_saved_delete on public.saved_opportunities for delete to authenticated using ((select auth.uid())=user_id);
create policy own_app_read on public.applications for select to authenticated using ((select auth.uid())=user_id);
create policy own_app_insert on public.applications for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.opportunities o where o.id=opportunity_id and o.status='active' and (o.deadline_at is null or o.deadline_at>now())));
create policy own_app_update on public.applications for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_app_delete on public.applications for delete to authenticated using ((select auth.uid())=user_id);
create policy admin_audit_read on public.audit_logs for select to authenticated using (exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create schema if not exists forsa_private;
create function forsa_private.audit_opportunity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit_logs(actor_id,action,opportunity_id) values(auth.uid(),tg_op,new.id);
 return new;
end; $$;
revoke all on function forsa_private.audit_opportunity() from public,anon,authenticated;
create trigger audit_opportunity after insert or update on public.opportunities for each row execute function forsa_private.audit_opportunity();

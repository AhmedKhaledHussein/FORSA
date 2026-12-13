
alter table public.admin_members add column if not exists role text not null default 'admin' check(role in ('admin','super_admin'));
create table public.catalog_entries(
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('organization','country','source','category')),
 name text not null check(length(trim(name)) between 1 and 200), description text not null default '' check(length(description)<=4000),
 url text check(url is null or (url ~ '^https://[^[:space:]]+$' and length(url)<=2048)),
 enabled boolean not null default true, created_at timestamptz not null default now(), unique(kind,name)
);
create table public.homepage_sections(
 section_key text primary key check(section_key in ('intro','latest','steps','career','categories','countries','destinations','matching','learn','courses','category_rows','numbers','community','faq','cta')),
 position integer not null check(position between 0 and 100), visible boolean not null default true
);
insert into public.homepage_sections(section_key,position) select k,n-1 from unnest(array['intro','latest','steps','career','categories','countries','destinations','matching','learn','courses','category_rows','numbers','community','faq','cta']) with ordinality as x(k,n);
insert into public.catalog_entries(kind,name) values ('category','scholarship'),('category','internship'),('category','job'),('category','course'),('category','program'),('category','competition');
create table public.user_preferences(
 user_id uuid primary key references auth.users(id) on delete cascade, language text not null default 'en' check(language in ('en','ar')),
 appearance text not null default 'dark' check(appearance in ('dark','light','system')),
 deadline_reminders boolean not null default true
);
create table public.feedback_reports(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 opportunity_id uuid references public.opportunities(id) on delete set null,
 message text not null check(length(trim(message)) between 5 and 4000), status text not null default 'open' check(status in ('open','resolved')),
 created_at timestamptz not null default now()
);
alter table public.catalog_entries enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.user_preferences enable row level security;
alter table public.feedback_reports enable row level security;
revoke all on public.catalog_entries,public.homepage_sections,public.user_preferences,public.feedback_reports from anon,authenticated;
grant select on public.catalog_entries,public.homepage_sections to anon,authenticated;
grant insert,update on public.catalog_entries,public.homepage_sections to authenticated;
grant select,insert,update on public.user_preferences to authenticated;
grant select,insert on public.feedback_reports to authenticated;
grant update(status) on public.feedback_reports to authenticated;
create policy catalog_read on public.catalog_entries for select to anon,authenticated using(enabled);
create policy catalog_admin_read on public.catalog_entries for select to authenticated using(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy catalog_admin_insert on public.catalog_entries for insert to authenticated with check(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy catalog_admin_update on public.catalog_entries for update to authenticated using(exists(select 1 from public.admin_members where user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy homepage_read on public.homepage_sections for select to anon,authenticated using(true);
create policy homepage_admin_insert on public.homepage_sections for insert to authenticated with check(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy homepage_admin_update on public.homepage_sections for update to authenticated using(exists(select 1 from public.admin_members where user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy preferences_owner_read on public.user_preferences for select to authenticated using(user_id=(select auth.uid()));
create policy preferences_owner_insert on public.user_preferences for insert to authenticated with check(user_id=(select auth.uid()));
create policy preferences_owner_update on public.user_preferences for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy feedback_owner_read on public.feedback_reports for select to authenticated using(user_id=(select auth.uid()));
create policy feedback_owner_insert on public.feedback_reports for insert to authenticated with check(user_id=(select auth.uid()) and status='open');
create policy feedback_admin_read on public.feedback_reports for select to authenticated using(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy feedback_admin_update on public.feedback_reports for update to authenticated using(exists(select 1 from public.admin_members where user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create function public.forsa_user_directory() returns table(user_id uuid,email text,created_at timestamptz,confirmed boolean,role text) language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members m where m.user_id=auth.uid()) then raise exception 'Forbidden' using errcode='42501';end if;
 return query select u.id,u.email::text,u.created_at,u.email_confirmed_at is not null,coalesce(m.role,'user') from auth.users u left join public.admin_members m on m.user_id=u.id order by u.created_at desc limit 250;
end;$$;
revoke all on function public.forsa_user_directory() from public,anon,authenticated;
grant execute on function public.forsa_user_directory() to authenticated;
create function public.forsa_set_role(target_id uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members m where m.user_id=auth.uid() and m.role='super_admin') then raise exception 'Forbidden' using errcode='42501';end if;
 if target_id=auth.uid() or new_role not in ('user','admin','super_admin') or new_role is null then raise exception 'Invalid role change';end if;
 if not exists(select 1 from auth.users u where u.id=target_id and u.email_confirmed_at is not null) then raise exception 'Verified account required';end if;
 if new_role='user' then delete from public.admin_members where user_id=target_id;else insert into public.admin_members(user_id,role) values(target_id,new_role) on conflict(user_id) do update set role=excluded.role;end if;
 insert into public.audit_logs(actor_id,action) values(auth.uid(),'ROLE_CHANGE:'||target_id::text||':'||new_role);
end;$$;
revoke all on function public.forsa_set_role(uuid,text) from public,anon,authenticated;
grant execute on function public.forsa_set_role(uuid,text) to authenticated;


alter table public.admin_members drop constraint admin_members_role_check;
alter table public.admin_members add constraint admin_members_role_check check(role in ('editor','admin','super_admin'));
alter table public.opportunities add column if not exists created_by uuid references auth.users(id) on delete set null default auth.uid();
alter policy catalog_admin_insert on public.catalog_entries with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy catalog_admin_read on public.catalog_entries using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy catalog_admin_update on public.catalog_entries using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin'))) with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy homepage_admin_insert on public.homepage_sections with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy homepage_admin_update on public.homepage_sections using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin'))) with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy feedback_admin_read on public.feedback_reports using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy feedback_admin_update on public.feedback_reports using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin'))) with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy admin_audit_read on public.audit_logs using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy admin_opportunity_insert on public.opportunities with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy admin_opportunity_read on public.opportunities using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
alter policy admin_opportunity_update on public.opportunities using (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin'))) with check (exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role in ('admin','super_admin')));
create policy editor_own_opportunities_read on public.opportunities for select to authenticated using(created_by=(select auth.uid()) and exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role='editor'));
create policy editor_own_opportunities_insert on public.opportunities for insert to authenticated with check(created_by=(select auth.uid()) and status in ('draft','pending_review') and last_verified_at is null and exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role='editor'));
create policy editor_own_opportunities_update on public.opportunities for update to authenticated using(created_by=(select auth.uid()) and status in ('draft','rejected') and exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role='editor')) with check(created_by=(select auth.uid()) and status in ('draft','pending_review') and last_verified_at is null and exists(select 1 from public.admin_members where user_id=(select auth.uid()) and role='editor'));
create or replace function forsa_private.forsa_user_directory() returns table(user_id uuid,email text,created_at timestamptz,confirmed boolean,role text) language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members m where m.user_id=auth.uid() and m.role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 return query select u.id,u.email::text,u.created_at,u.email_confirmed_at is not null,coalesce(m.role,'user') from auth.users u left join public.admin_members m on m.user_id=u.id order by u.created_at desc limit 250;
end;$$;
create or replace function forsa_private.forsa_set_role(target_id uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members m where m.user_id=auth.uid() and m.role='super_admin') then raise exception 'Forbidden' using errcode='42501';end if;
 if target_id=auth.uid() or new_role not in ('user','editor','admin','super_admin') or new_role is null then raise exception 'Invalid role change';end if;
 if not exists(select 1 from auth.users u where u.id=target_id and u.email_confirmed_at is not null) then raise exception 'Verified account required';end if;
 if new_role='user' then delete from public.admin_members where user_id=target_id;else insert into public.admin_members(user_id,role) values(target_id,new_role) on conflict(user_id) do update set role=excluded.role;end if;
 insert into public.audit_logs(actor_id,action) values(auth.uid(),'ROLE_CHANGE:'||target_id::text||':'||new_role);
end;$$;


alter function public.forsa_user_directory() set schema forsa_private;
alter function public.forsa_set_role(uuid,text) set schema forsa_private;
grant usage on schema forsa_private to authenticated;
grant execute on function forsa_private.forsa_user_directory() to authenticated;
grant execute on function forsa_private.forsa_set_role(uuid,text) to authenticated;
create function public.forsa_user_directory() returns table(user_id uuid,email text,created_at timestamptz,confirmed boolean,role text) language sql security invoker set search_path='' as $$select * from forsa_private.forsa_user_directory()$$;
create function public.forsa_set_role(target_id uuid,new_role text) returns void language sql security invoker set search_path='' as $$select forsa_private.forsa_set_role(target_id,new_role)$$;
revoke all on function public.forsa_user_directory() from public,anon,authenticated;
revoke all on function public.forsa_set_role(uuid,text) from public,anon,authenticated;
grant execute on function public.forsa_user_directory() to authenticated;
grant execute on function public.forsa_set_role(uuid,text) to authenticated;
alter table public.opportunities drop constraint opportunities_status_check;
alter table public.opportunities add constraint opportunities_status_check check(status in ('draft','pending_review','active','rejected','suspended','expired'));
alter table public.opportunities add column if not exists source_entry_id uuid references public.catalog_entries(id) on delete set null;
alter table public.opportunities add column if not exists organization_entry_id uuid references public.catalog_entries(id) on delete set null;
alter table public.opportunities add column if not exists country_entry_id uuid references public.catalog_entries(id) on delete set null;
create index if not exists catalog_entries_kind_enabled on public.catalog_entries(kind,enabled);

-- Let editors correct opportunities returned for changes and keep the admin directory private.
drop policy if exists opportunities_authenticated_update on public.opportunities;

create policy opportunities_authenticated_update
on public.opportunities
for update to authenticated
using (
  forsa_private.has_admin_permission('opportunities.manage')
  or (
    created_by=(select auth.uid())
    and status=any(array['draft'::text,'rejected'::text,'changes_requested'::text])
    and exists (
      select 1 from public.admin_members
      where user_id=(select auth.uid()) and role='editor'
    )
  )
)
with check (
  forsa_private.has_admin_permission('opportunities.manage')
  or (
    created_by=(select auth.uid())
    and status=any(array['draft'::text,'pending_review'::text])
    and last_verified_at is null
    and exists (
      select 1 from public.admin_members
      where user_id=(select auth.uid()) and role='editor'
    )
  )
);

revoke all on function public.forsa_admin_user_directory(integer,integer,text,text) from public, anon;
grant execute on function public.forsa_admin_user_directory(integer,integer,text,text) to authenticated;

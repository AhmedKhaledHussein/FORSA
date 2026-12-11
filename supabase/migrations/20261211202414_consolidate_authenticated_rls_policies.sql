-- Consolidate overlapping authenticated RLS policies without widening access.
-- Catalog: enabled rows remain public; authorized admins can also read disabled rows.
drop policy if exists catalog_admin_read on public.catalog_entries;
drop policy if exists catalog_read on public.catalog_entries;

create policy catalog_read_public
on public.catalog_entries
for select to anon
using (enabled);

create policy catalog_read_authenticated
on public.catalog_entries
for select to authenticated
using (
  enabled
  or (
    (kind='source' and forsa_private.has_admin_permission('sources.manage'))
    or (kind<>'source' and forsa_private.has_admin_permission('catalog.manage'))
  )
);

-- Feedback: owners can read their own reports; report managers can read all.
drop policy if exists feedback_admin_read on public.feedback_reports;
drop policy if exists feedback_owner_read on public.feedback_reports;

create policy feedback_read_authenticated
on public.feedback_reports
for select to authenticated
using (
  user_id=(select auth.uid())
  or forsa_private.has_admin_permission('reports.manage')
);

-- Opportunities: keep anonymous access limited to verified, active, unexpired records.
-- Authenticated users additionally receive their exact existing admin/editor read paths.
drop policy if exists admin_opportunity_insert on public.opportunities;
drop policy if exists editor_own_opportunities_insert on public.opportunities;

create policy opportunities_authenticated_insert
on public.opportunities
for insert to authenticated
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

drop policy if exists admin_opportunity_read on public.opportunities;
drop policy if exists editor_own_opportunities_read on public.opportunities;
drop policy if exists visible_opportunities on public.opportunities;

create policy opportunities_read_public
on public.opportunities
for select to anon
using (
  status='active'
  and last_verified_at is not null
  and (deadline_at is null or deadline_at>now())
);

create policy opportunities_read_authenticated
on public.opportunities
for select to authenticated
using (
  (
    status='active'
    and last_verified_at is not null
    and (deadline_at is null or deadline_at>now())
  )
  or forsa_private.has_admin_permission('opportunities.manage')
  or forsa_private.has_admin_permission('opportunities.review')
  or (
    created_by=(select auth.uid())
    and exists (
      select 1 from public.admin_members
      where user_id=(select auth.uid()) and role='editor'
    )
  )
);

drop policy if exists admin_opportunity_update on public.opportunities;
drop policy if exists editor_own_opportunities_update on public.opportunities;

create policy opportunities_authenticated_update
on public.opportunities
for update to authenticated
using (
  forsa_private.has_admin_permission('opportunities.manage')
  or (
    created_by=(select auth.uid())
    and status=any(array['draft'::text,'rejected'::text])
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

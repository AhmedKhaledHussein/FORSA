drop policy if exists institution_suggestions_public_approved on public.institution_suggestions;
create policy institution_suggestions_public_approved
on public.institution_suggestions
for select
to anon,authenticated
using (status='approved');

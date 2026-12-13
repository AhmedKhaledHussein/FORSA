-- Preserve a distinct review outcome when an opportunity needs corrections.
alter table public.opportunities
  drop constraint if exists opportunities_status_check;

alter table public.opportunities
  add constraint opportunities_status_check
  check (status = any (array[
    'draft'::text,
    'pending_review'::text,
    'active'::text,
    'rejected'::text,
    'suspended'::text,
    'expired'::text,
    'changes_requested'::text
  ]));

create or replace function public.forsa_admin_review_opportunity(
  p_id uuid,
  p_decision text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not forsa_private.has_admin_permission('opportunities.review') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  if p_decision not in ('approve','reject','request_changes') then
    raise exception 'Invalid review decision';
  end if;
  if length(coalesce(p_note,'')) > 4000 then
    raise exception 'Review note is too long';
  end if;
  if p_decision <> 'approve' and length(btrim(coalesce(p_note,''))) = 0 then
    raise exception 'A review note is required for this decision';
  end if;

  update public.opportunities
  set status = case
        when p_decision = 'approve' then 'active'
        when p_decision = 'request_changes' then 'changes_requested'
        else 'rejected'
      end,
      last_verified_at = case when p_decision = 'approve' then now() else null end,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      review_note = coalesce(p_note,'')
  where id = p_id and status = 'pending_review';

  if not found then
    raise exception 'Opportunity is no longer awaiting review';
  end if;
end;
$function$;

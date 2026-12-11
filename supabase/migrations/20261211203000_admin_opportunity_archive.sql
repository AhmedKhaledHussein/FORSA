-- Add a reversible archive state and guarded bulk archive/restore actions.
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
    'changes_requested'::text,
    'archived'::text
  ]));

create or replace function public.forsa_admin_bulk_opportunities(
  p_ids uuid[],
  p_action text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  if not forsa_private.has_admin_permission('opportunities.manage') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  if coalesce(cardinality(p_ids),0)=0 or cardinality(p_ids)>100 then
    raise exception 'Select between 1 and 100 opportunities';
  end if;
  if p_action not in ('suspend','request_review','expire','archive','restore') then
    raise exception 'Invalid bulk action';
  end if;

  update public.opportunities
  set status = case p_action
    when 'suspend' then 'suspended'
    when 'request_review' then 'pending_review'
    when 'expire' then 'expired'
    when 'archive' then 'archived'
    else 'draft'
  end
  where id = any(p_ids)
    and case p_action
      when 'suspend' then status='active'
      when 'request_review' then status in ('draft','rejected','changes_requested')
      when 'expire' then status in ('active','suspended')
      when 'archive' then status in ('active','suspended','expired','rejected','changes_requested')
      when 'restore' then status='archived'
      else false
    end;

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

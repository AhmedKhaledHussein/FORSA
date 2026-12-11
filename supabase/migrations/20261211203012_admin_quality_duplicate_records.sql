-- Include duplicate groups in the actionable data-quality record list.
create or replace function public.forsa_admin_quality_report()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not forsa_private.has_admin_permission('quality.view')
     and not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode='42501';
  end if;

  return jsonb_build_object(
    'missing_official_url',(select count(*) from public.opportunities where nullif(trim(official_url),'') is null),
    'missing_source',(select count(*) from public.opportunities where source_entry_id is null),
    'missing_deadline',(select count(*) from public.opportunities where deadline_at is null and status not in ('expired','rejected')),
    'missing_organization',(select count(*) from public.opportunities where organization_entry_id is null),
    'unverified_active',(select count(*) from public.opportunities where status='active' and last_verified_at is null),
    'possible_duplicates',(select count(*) from (
      select lower(trim(title)),lower(trim(coalesce(organization,'')))
      from public.opportunities
      where nullif(trim(title),'') is not null
      group by lower(trim(title)),lower(trim(coalesce(organization,'')))
      having count(*)>1
    ) d),
    'items',coalesce((
      select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'status',x.status,'issues',x.issues) order by x.created_at desc)
      from (
        select o.id,o.title,o.status,o.created_at,
          array_remove(array[
            case when nullif(trim(o.official_url),'') is null then 'missing_official_url' end,
            case when o.source_entry_id is null then 'missing_source' end,
            case when o.deadline_at is null and o.status not in ('expired','rejected') then 'missing_deadline' end,
            case when o.organization_entry_id is null then 'missing_organization' end,
            case when o.status='active' and o.last_verified_at is null then 'unverified_active' end,
            case when d.title_key is not null then 'possible_duplicate' end
          ],null) issues
        from public.opportunities o
        left join (
          select lower(trim(title)) title_key,
                 lower(trim(coalesce(organization,''))) organization_key
          from public.opportunities
          where nullif(trim(title),'') is not null
          group by lower(trim(title)),lower(trim(coalesce(organization,'')))
          having count(*)>1
        ) d
          on lower(trim(o.title)) is not distinct from d.title_key
         and lower(trim(coalesce(o.organization,''))) is not distinct from d.organization_key
        where nullif(trim(o.official_url),'') is null
          or o.source_entry_id is null
          or (o.deadline_at is null and o.status not in ('expired','rejected'))
          or o.organization_entry_id is null
          or (o.status='active' and o.last_verified_at is null)
          or d.title_key is not null
        order by o.created_at desc
        limit 50
      ) x
    ),'[]'::jsonb)
  );
end;
$function$;

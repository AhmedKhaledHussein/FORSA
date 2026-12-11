-- Include notification campaign actions in the unified administrator audit feed.
create or replace function public.forsa_admin_activity(p_limit integer default 30)
returns table(
  id bigint,
  actor_email text,
  action text,
  entity_type text,
  entity_id text,
  opportunity_id uuid,
  details jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not forsa_private.has_admin_permission('audit.view')
     and not forsa_private.has_admin_permission('dashboard.view') then
    raise exception 'Forbidden' using errcode='42501';
  end if;

  return query
  select activity.id,
         activity.actor_email,
         activity.action,
         activity.entity_type,
         activity.entity_id,
         activity.opportunity_id,
         activity.details,
         activity.created_at
  from (
    select l.id,
           u.email::text as actor_email,
           l.action,
           l.entity_type,
           l.entity_id,
           l.opportunity_id,
           l.details,
           l.created_at
    from public.audit_logs l
    left join auth.users u on u.id = l.actor_id

    union all

    select -(('x' || substr(md5(n.id::text),1,15))::bit(60)::bigint) as id,
           u.email::text as actor_email,
           n.action,
           'notification_campaign'::text as entity_type,
           n.campaign_id::text as entity_id,
           null::uuid as opportunity_id,
           jsonb_build_object('campaign_id',n.campaign_id) as details,
           n.created_at
    from public.notification_audit_logs n
    left join auth.users u on u.id = n.actor_id
  ) activity
  order by activity.created_at desc, activity.id desc
  limit least(greatest(p_limit,1),100);
end;
$function$;

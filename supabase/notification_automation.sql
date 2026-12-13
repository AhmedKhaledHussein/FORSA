
create function public.forsa_notification_campaign_history(p_limit integer default 30)
returns table(id uuid,title_en text,title_ar text,body_en text,body_ar text,destination text,category text,audience_kind text,audience_value jsonb,status text,scheduled_at timestamptz,expires_at timestamptz,created_at timestamptz,created_by uuid,recipients bigint,accepted bigint,failed bigint,pending bigint,uncertain bigint,clicks bigint)
language sql security invoker set search_path='' as $$
 select c.id,c.title_en,c.title_ar,c.body_en,c.body_ar,c.destination,c.category,c.audience_kind,c.audience_value,c.status,c.scheduled_at,c.expires_at,c.created_at,c.created_by,
 count(r.id),count(r.id) filter(where r.status='accepted'),count(r.id) filter(where r.status in ('failed','invalid')),count(r.id) filter(where r.status in ('pending','sending')),count(r.id) filter(where r.status='uncertain'),
 (select count(*) from public.notifications n where n.campaign_id=c.id and n.clicked_at is not null)
 from public.notification_campaigns c left join public.notification_recipients r on r.campaign_id=c.id group by c.id order by c.created_at desc limit least(greatest(p_limit,1),100);
$$;
create function public.forsa_enqueue_deadline_reminders()
returns integer language plpgsql security invoker set search_path='' as $$
declare added integer;
begin
 with candidates as (
 select distinct so.user_id,o.id as opportunity_id,o.title,o.deadline_at,h.hours,case when up.language='ar' then 'ar' else 'en' end as lang
 from public.saved_opportunities so join public.opportunities o on o.id=so.opportunity_id
 join public.notification_preferences p on p.user_id=so.user_id
 left join public.user_preferences up on up.user_id=so.user_id
 cross join lateral unnest(p.reminder_hours) as h(hours)
 where p.push_enabled and p.opportunity_alerts and p.deadline_reminders and coalesce(up.deadline_reminders,true)
 and o.status='active' and o.last_verified_at is not null and o.deadline_at>now()
 and o.deadline_at<=now()+make_interval(hours=>h.hours)
 and o.deadline_at>now()+make_interval(hours=>h.hours)-interval '15 minutes'
 and exists(select 1 from public.push_subscriptions s where s.user_id=so.user_id and s.valid)
 ), inserted as (
 insert into public.notifications(user_id,title,body,destination,category,language,dedupe_key,expires_at)
 select user_id,case when lang='ar' then 'اقتراب موعد التقديم' else 'Application deadline approaching' end,left(case when lang='ar' then 'راجع الموعد الرسمي للفرصة المحفوظة: ' else 'Check the official deadline for: ' end||title,500),'/opportunities/'||opportunity_id::text,'opportunity',lang,'deadline:'||opportunity_id::text||':'||extract(epoch from deadline_at)::text||':'||hours::text,deadline_at from candidates
 on conflict(user_id,dedupe_key) do nothing returning id,user_id
 )
 insert into public.notification_recipients(notification_id,subscription_id)
 select n.id,s.id from inserted n join public.push_subscriptions s on s.user_id=n.user_id and s.valid
 on conflict(notification_id,subscription_id) do nothing;
 get diagnostics added=row_count;return added;
end $$;
create function public.forsa_cleanup_notification_rate_limits()
returns void language sql security invoker set search_path='' as $$ delete from public.notification_rate_limits where bucket<now()-interval '1 day' $$;
revoke all on function public.forsa_notification_campaign_history(integer) from public,anon,authenticated;
grant execute on function public.forsa_notification_campaign_history(integer) to service_role;
revoke all on function public.forsa_enqueue_deadline_reminders() from public,anon,authenticated;
grant execute on function public.forsa_enqueue_deadline_reminders() to service_role;
revoke all on function public.forsa_cleanup_notification_rate_limits() from public,anon,authenticated;
grant execute on function public.forsa_cleanup_notification_rate_limits() to service_role;

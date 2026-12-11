-- Index application-owned foreign keys used by admin joins and cleanup operations.
create index if not exists homepage_content_drafts_updated_by_idx
  on public.homepage_content_drafts(updated_by);

create index if not exists notification_audit_logs_actor_id_idx
  on public.notification_audit_logs(actor_id);

create index if not exists notification_audit_logs_campaign_id_idx
  on public.notification_audit_logs(campaign_id);

create index if not exists notification_delivery_logs_recipient_id_idx
  on public.notification_delivery_logs(recipient_id);

create index if not exists opportunities_country_entry_id_idx
  on public.opportunities(country_entry_id);

create index if not exists opportunities_created_by_idx
  on public.opportunities(created_by);

create index if not exists opportunities_organization_entry_id_idx
  on public.opportunities(organization_entry_id);

create index if not exists opportunities_source_entry_id_idx
  on public.opportunities(source_entry_id);

create index if not exists saved_opportunities_opportunity_id_idx
  on public.saved_opportunities(opportunity_id);

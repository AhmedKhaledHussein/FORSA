-- Manual release gate: run only after enabling pg_cron + pg_net and configuring
-- FORSA_CRON_SECRET in Edge secrets and a matching secret in Vault named forsa_notification_worker_secret.
-- This is NOT applied automatically. Supabase Vault never stores the VAPID private key here.
select cron.schedule('forsa-notification-worker','*/5 * * * *',$job$
 select net.http_post(
  url := 'https://izxzpkfofblhghcmmnau.supabase.co/functions/v1/forsa-notifications',
  headers := jsonb_build_object('Content-Type','application/json','x-forsa-worker',(select decrypted_secret from vault.decrypted_secrets where name='forsa_notification_worker_secret' limit 1)),
  body := '{"action":"worker"}'::jsonb,
  timeout_milliseconds := 25000
 ) where exists(select 1 from vault.decrypted_secrets where name='forsa_notification_worker_secret');
$job$);

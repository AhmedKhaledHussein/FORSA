# Web Push setup (release gate)
The Edge Function uses automatically injected Supabase server credentials and explicitly verifies the user's bearer token and database admin role. Gateway verify_jwt=false is intentional to support publishable-key projects; the function rejects unauthenticated actions except its separately authenticated worker and OPTIONS.
Configure secrets in Supabase Edge Functions > Secrets:
- FORSA_VAPID_PUBLIC_KEY (P-256 uncompressed public key, base64url)
- FORSA_VAPID_PRIVATE_KEY (P-256 private key, base64url; never in frontend or Git)
- FORSA_VAPID_SUBJECT (verified FORSA contact mailto: or HTTPS URL)
- FORSA_ALLOWED_ORIGINS (comma-separated exact canonical production origins; defaults to the two existing stable Vercel aliases)
- FORSA_CRON_SECRET (cryptographically random worker secret; same value must be configured in Supabase Vault as forsa_notification_worker_secret)
Generate the values on a trusted local machine via node scripts/generate-vapid-keys.mjs 'mailto:YOUR_VERIFIED_CONTACT' 'https://YOUR_CANONICAL_ORIGIN'. It writes a private local .env.forsa-push file with mode 0600; use Supabase CLI secrets set --env-file .env.forsa-push --project-ref gacngkhxuwovpxiehayd or the Dashboard. Do not commit the file, paste it into chat, or log secrets. Keep the VAPID pair stable.
After setup, enable pg_cron and pg_net through Supabase, put the worker secret in Vault, and install the SQL job in supabase/notification_worker_schedule.sql after reviewing it. No cron job is activated automatically before secrets are configured. Each invocation processes at most 10 device deliveries and uses SKIP LOCKED; unknown outcomes are never automatically retried. A successful push-provider HTTP response is not proof of device receipt.
Test a single verified opted-in device first. Admin creates a single-user campaign or draft, then queues it and invokes the worker. Confirm actual device display and click. Do not send a broadcast test.
Known limitations: user-facing notifications are generic on lock screen; full content is in authenticated inbox. Provider allowlist covers FCM, Apple, Mozilla, Windows. Other provider endpoints are rejected until verified. Recurring campaigns, advanced matching and opportunity-change triggers, automatic cleanup beyond rate limits, actual device receipt, and image/action-rich payloads are release gates.

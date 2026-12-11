# FORSA transactional email system (AR/EN)

## Included
- 6 Supabase Auth templates and 7 security-notification templates.
- Arabic/English selection via `auth.users.user_metadata.locale`; English is the default to match FORSA's default UI language.
- Welcome templates and a separate authenticated `send-welcome-email` Edge Function.
- Unique delivery tracking in `public.welcome_email_deliveries`.
- Existing `forsa-notifications` Push function is not modified.

## Apply Supabase Auth templates
Supabase's hosted Auth configuration is managed through the Supabase Management API. The API requires a Supabase Personal Access Token; it is not the project's publishable key.

1. Add a GitHub Actions secret named `SUPABASE_ACCESS_TOKEN` in repository settings.
2. Create the token in Supabase Account → Access Tokens. Never commit or paste it into chat.
3. Open GitHub Actions → **Apply FORSA Supabase email templates** → **Run workflow**.
4. The workflow updates only email subjects, HTML bodies, and the seven security-notification enabled flags. It leaves SMTP, Site URL, and redirect allowlists unchanged.

## Configure the welcome sender
Add these Edge Function secrets in Supabase:
- `RESEND_API_KEY`
- `FORSA_EMAIL_FROM` — a sender identity on a domain verified with Resend, e.g. `FORSA | فرصة <hello@your-verified-domain.com>`.
- Optional: `FORSA_SITE_URL` (defaults to `https://forrsa.vercel.app`).

A `vercel.app` subdomain is not a sender domain you control for DNS verification. Do not invent a From address. The welcome function returns 503 until valid sender credentials are configured.

## Language and flow
- Signup stores the selected language in Auth metadata before Supabase renders the confirmation email.
- The app synchronizes metadata when a signed-in user changes the app language; Google OAuth is included.
- Signup welcome email is requested only after successful OTP verification (or an immediately confirmed signup). First-time Google onboarding also requests it.
- The function validates the caller, checks email verification, skips accounts created before this release, and uses a unique delivery record to prevent duplicates.
- Welcome delivery is non-blocking; email provider failure does not block signup or login.

## SMTP and redirects
The connected Supabase tools cannot read or write hosted SMTP settings or the Auth redirect allowlist. Existing values are intentionally left unchanged. Verify Authentication → Emails → SMTP Settings and Authentication → URL Configuration before production testing. Do not store SMTP passwords or provider keys in Git.

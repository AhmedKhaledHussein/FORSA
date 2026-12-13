# FORSA — Authentication and branded email setup

This repository implements the frontend flow. The following provider settings must be completed in the Supabase Dashboard because OAuth client secrets and SMTP credentials must stay in the provider's secret store and must never be committed to Git.

## Connected production project

- Supabase project: \`FORSA\`
- Project ref: \`izxzpkfofblhghcmmnau\`
- Supabase URL: \`https://izxzpkfofblhghcmmnau.supabase.co\`
- Production site URL: \`https://forrsa.vercel.app\`\n- Vercel production environment variable: \`NEXT_PUBLIC_SITE_URL=https://forrsa.vercel.app\`

## 1. Google sign-in

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create/select the Google Cloud project for FORSA.
3. Configure the OAuth consent screen and create an OAuth Client ID of type **Web application**.
4. Add this exact **Authorized redirect URI** to the Google OAuth client:

   \`https://izxzpkfofblhghcmmnau.supabase.co/auth/v1/callback\`

5. In [Supabase → Authentication → Sign In / Providers](https://supabase.com/dashboard/project/izxzpkfofblhghcmmnau/auth/providers), enable **Google** and enter the Google Client ID and Client Secret.
6. In [Supabase → Authentication → URL Configuration](https://supabase.com/dashboard/project/izxzpkfofblhghcmmnau/auth/url-configuration), set:
   - Site URL: \`https://forrsa.vercel.app\`
   - Additional redirect URLs: \`https://forrsa.vercel.app/**\`
   - Local development (optional): \`http://localhost:3000/**\`
The production client uses `NEXT_PUBLIC_SITE_URL` as the canonical redirect base for signup confirmation, Google OAuth, and password reset. The Vercel Production environment variable is set to `https://forrsa.vercel.app`. Local development falls back to the current origin when the variable is absent.

**Important for mobile testing:** do not open `http://localhost:3000` on an iPhone or Android device. On a phone, `localhost` points to the phone itself, not the Mac running Next.js. Test the live site at `https://forrsa.vercel.app`, or use the Mac's LAN IP for local testing and allowlist that exact URL.

The client code returns Google OAuth to \`/login?oauth=google\`, then continues to onboarding for a first-time profile.

## 2. Branded sender and SMTP

Use the requested platform sender:

- Sender name: \`FORSA | فرصة\`
- Sender email / SMTP username: \`ahmed.khaaledh@gmail.com\` (current configured mailbox)

For Google SMTP, configure a Google App Password (not the normal Google account password). The mailbox should have 2-Step Verification enabled and App Passwords available. Supabase's Google SMTP troubleshooting guide is based on Google Workspace and notes that the sender address and SMTP username must match the Workspace admin mailbox; if `ahmed.khaaledh@gmail.com` is a consumer Gmail account, first confirm that Google exposes App Passwords and permits SMTP for it before relying on it for production.

In [Supabase → Authentication → SMTP Settings](https://supabase.com/dashboard/project/izxzpkfofblhghcmmnau/auth/smtp), enable custom SMTP and enter:

| Setting | Value |
| --- | --- |
| Sender email | \`ahmed.khaaledh@gmail.com\` (the mailbox currently configured in Supabase) |
| Sender name | \`FORSA | فرصة\` |
| SMTP host | \`smtp.gmail.com\` |
| SMTP port | \`465\` (SSL) |
| SMTP username | \`ahmed.khaaledh@gmail.com\` |
| SMTP password | The Google App Password generated for this mailbox |

Alternatively, use port \`587\` with STARTTLS if preferred by the account/provider. Do not put the App Password in this repository, frontend code, or Vercel public environment variables.

**Production note:** consumer Gmail SMTP has sending and reputation limits. It is acceptable for low-volume initial testing if Google allows SMTP access for this mailbox; for a larger production audience, use a transactional SMTP provider and a verified sender domain.

## 3. Enable signup confirmation and use the six-digit OTP

1. In Supabase **Authentication → Sign In / Providers → Email**, keep email/password enabled and turn **Confirm email** on.
2. Set the Email OTP expiry to **600 seconds (10 minutes)** to match the message copy.
3. Open **Authentication → Email Templates → Confirm signup**.
4. Set the subject to: \`رمز التحقق من حسابك على فرصة\`.
5. Paste the contents of [forsa-confirm-signup.html](./email-templates/forsa-confirm-signup.html) into the Confirm signup template and save.
6. Ensure the template uses \`{{ .Token }}\` (the six-digit code), not \`{{ .ConfirmationURL }}\`.

The frontend calls \`signUp()\`, then \`verifyOtp({ email, token, type: 'signup' })\`. The user is not allowed into the workspace until the OTP is verified.

> Supabase's June 3, 2026 change prevents new Free-tier projects from customizing auth templates while using Supabase's default SMTP. Configure custom SMTP first to use the branded template. See the [Supabase changelog](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier).

## 4. Production smoke test

After saving the provider settings:

1. Open \`https://forrsa.vercel.app/register\` in a private browser session.
2. Create an account with an email address you can access.
3. Confirm the message arrives from **FORSA | فرصة** / \`forrsae@gmail.com\`, with the FORSA logo/banner and a six-digit code.
4. Enter the code. Confirm the session is created and the user reaches onboarding.
5. Sign out, then test password login.
6. Test Google sign-in with both a new Google account and an already-registered Google account.
7. Test password reset and verify that it still uses the recovery email template.

Do not mark Google OAuth or branded email delivery as production-verified until the provider credentials/settings have been saved and these live tests pass.

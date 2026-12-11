import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('signup stores the selected locale before Supabase renders the confirmation email', () => {
  const page = read('app/home-client.jsx');
  assert.ok(page.includes("locale:ar?'ar':'en'"));
  assert.ok(page.includes('user.user_metadata?.locale'));
  assert.ok(page.includes("db.auth.updateUser({data:{locale}})"));
});

test('verified signup and first-time Google onboarding request a non-blocking welcome email', () => {
  const page = read('app/home-client.jsx');
  assert.ok(page.includes("void sendWelcomeEmail()"));
  assert.ok(page.includes("db.functions.invoke('send-welcome-email'"));
  assert.ok(page.includes("else if(data)go('dashboard');else{go('onboarding');void sendWelcomeEmail()}"));
});

test('all 13 Supabase Auth and security templates include Arabic and English branches', () => {
  const names = ['forsa-confirm-signup.html','forsa-invite.html','forsa-magic-link.html','forsa-change-email.html','forsa-recovery.html','forsa-reauthentication.html','forsa-password-changed-notification.html','forsa-email-changed-notification.html','forsa-phone-changed-notification.html','forsa-identity-linked-notification.html','forsa-identity-unlinked-notification.html','forsa-mfa-factor-enrolled-notification.html','forsa-mfa-factor-unenrolled-notification.html'];
  for (const name of names) {
    const html = read('docs/email-templates/' + name);
    assert.ok(html.includes('{{ if eq .Data.locale "ar" }}'), name);
    assert.ok(html.includes('{{ else }}'), name);
    assert.ok(html.includes('forrsae@gmail.com'), name);
  }
  assert.ok(read('docs/email-templates/forsa-confirm-signup.html').includes('{{ .Token }}'));
  assert.ok(read('docs/email-templates/forsa-invite.html').includes('{{ .ConfirmationURL }}'));
  assert.ok(read('docs/email-templates/forsa-recovery.html').includes('{{ .ConfirmationURL }}'));
});

test('welcome sender validates identity, skips pre-existing accounts, and is idempotent', () => {
  const fn = read('supabase/functions/send-welcome-email/index.ts');
  assert.ok(fn.includes('admin.auth.getUser(token)'));
  assert.ok(fn.includes('welcome_email_deliveries'));
  assert.ok(fn.includes('created<Date.parse(rolloutAt)'));
  assert.ok(fn.includes('https://api.resend.com/emails'));
  assert.ok(fn.includes('escapeHtml(firstName)'));
  assert.ok(fn.includes('const welcomeAr='));
  assert.ok(fn.includes('const welcomeEn='));
  assert.ok(!fn.includes('Deno.readTextFile'));
});

test('Auth template script only patches email templates and notification toggles', () => {
  const script = read('scripts/apply-supabase-auth-email-templates.mjs');
  assert.ok(script.includes('/config/auth'));
  assert.ok(script.includes('SUPABASE_ACCESS_TOKEN'));
  assert.ok(script.includes('mailer_notifications_password_changed_enabled'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('signup collects names and stores a display name in auth metadata', () => {
  const page = read('app/home-client.jsx');
  assert.ok(page.includes('first_name:first'));
  assert.ok(page.includes('last_name:last'));
  assert.ok(page.includes('full_name:first'));
});

test('signup verification is a six-digit Supabase signup OTP', () => {
  const page = read('app/home-client.jsx');
  const ui = read('app/auth-ui.jsx');
  assert.ok(page.includes("verifyOtp({email:email.trim(),token:otp,type:'signup'})"));
  assert.ok(page.includes("resend({type:'signup',email:email.trim()}"));
  assert.ok(ui.includes('pattern="[0-9]{6}"'));
  assert.ok(ui.includes('autoComplete="one-time-code"'));
});

test('Google OAuth is wired to the production callback and onboarding', () => {
  const page = read('app/home-client.jsx');
  const ui = read('app/auth-ui.jsx');
  assert.ok(page.includes("provider:'google'"));
  assert.ok(page.includes("'/login?oauth=google'"));
  assert.ok(page.includes("get('oauth')==='google'"));
  assert.ok(page.includes("db.from('profiles').select('user_id')"));
  assert.ok(page.includes("else if(data)go('dashboard');else{go('onboarding');void sendWelcomeEmail()}"));
  assert.ok(ui.includes('onClick={onGoogle}'));
});


test('signup, Google OAuth, and password reset use the configured canonical site URL', () => {
  const page = read('app/home-client.jsx');
  assert.ok(page.includes('function authRedirectUrl(path)'));
  assert.ok(page.includes('process.env.NEXT_PUBLIC_SITE_URL||location.origin'));
  assert.ok(page.includes("emailRedirectTo:authRedirectUrl('/login')"));
  assert.ok(page.includes("redirectTo:authRedirectUrl('/login?oauth=google')"));
  assert.ok(page.includes("redirectTo:authRedirectUrl('/reset-password')"));
});

test('signup email template contains a branded six-digit OTP and support address', () => {
  const template = read('docs/email-templates/forsa-confirm-signup.html');
  assert.ok(template.includes('{{ .Token }}'));
  assert.ok(template.includes('https://forrsa.vercel.app/pwa/icon-dark-192.png'));
  assert.ok(template.includes('forrsae@gmail.com'));
  assert.ok(template.includes('{{ if eq .Data.locale "ar" }}'));
  assert.ok(!template.includes('{{ .ConfirmationURL }}'));
});

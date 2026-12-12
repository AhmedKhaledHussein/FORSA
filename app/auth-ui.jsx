'use client';

import React, { useEffect, useState } from 'react';
import {AdminIcon} from './admin-console';

function GoogleMark() {
  return <svg className="auth-google-mark" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/>
    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/>
    <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/>
    <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z"/>
  </svg>;
}

function SparkIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-2.8L12 2Z" fill="currentColor"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" fill="currentColor"/></svg>;
}

export default function AuthPanel({
  mode, ar, email, setEmail, password, setPassword,
  firstName, setFirstName, lastName, setLastName,
  otp, setOtp, onSubmit, onGoogle, onResend, onMode, busy
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const text = (en, arabic) => ar ? arabic : en;
  const isSignup = mode === 'signup';
  const showSocial = mode === 'signup' || mode === 'login';

  useEffect(() => {
    if (mode !== 'verify') return undefined;
    setCooldown(60);
    const timer = window.setInterval(() => setCooldown(value => value > 0 ? value - 1 : 0), 1000);
    return () => window.clearInterval(timer);
  }, [mode]);

  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password) && /[a-z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password)
  ];
  const strength = checks.filter(Boolean).length;
  const strengthLabel = strength <= 1 ? text('Weak password', 'كلمة مرور ضعيفة') : strength <= 2 ? text('Fair password', 'كلمة مرور متوسطة') : strength === 3 ? text('Good password', 'كلمة مرور جيدة') : text('Strong password', 'كلمة مرور قوية');

  const title = mode === 'signup' ? text('Create your FORSA account', 'أنشئ حسابك في فرصة')
    : mode === 'verify' ? text('Verify your email', 'تحقق من بريدك الإلكتروني')
    : mode === 'reset' ? text('Reset your password', 'استعادة كلمة المرور')
    : mode === 'update' ? text('Choose a new password', 'اختر كلمة مرور جديدة')
    : text('Welcome back', 'مرحبًا بعودتك');

  const subtitle = mode === 'signup' ? text('One account to discover opportunities that move you forward.', 'حساب واحد يفتح لك فرصًا تعليمية ومهنية تناسب طموحك.')
    : mode === 'verify' ? text('Enter the six-digit code we sent to your email address.', 'أدخل رمز التحقق المكوّن من 6 أرقام الذي أرسلناه إلى بريدك.')
    : mode === 'reset' ? text('We will send you a secure password reset link.', 'سنرسل إليك رابطًا آمنًا لإعادة تعيين كلمة المرور.')
    : mode === 'update' ? text('Use a strong password you have not used before.', 'استخدم كلمة مرور قوية لم تستخدمها من قبل.')
    : text('Sign in to continue where your ambition takes you.', 'سجّل دخولك وواصل رحلتك نحو فرصتك القادمة.');

  const submitLabel = mode === 'signup' ? text('Create account', 'إنشاء الحساب')
    : mode === 'verify' ? text('Verify and continue', 'تأكيد البريد والمتابعة')
    : mode === 'reset' ? text('Send reset link', 'إرسال رابط الاستعادة')
    : mode === 'update' ? text('Save new password', 'حفظ كلمة المرور الجديدة')
    : text('Sign in', 'تسجيل الدخول');

  async function resend() {
    if (cooldown > 0 || busy) return;
    await onResend();
    setCooldown(60);
  }

  return <section className="auth-experience" aria-label={text('FORSA account access', 'الدخول إلى حساب فرصة')}>
    <aside className="auth-visual">
      <div className="auth-visual-orb auth-visual-orb-one"/>
      <div className="auth-visual-orb auth-visual-orb-two"/>
      <div className="auth-visual-brand">
        <img src="/brand/symbol.svg" alt=""/>
        <span>FORSA <b>| فرصة</b></span>
      </div>
      <div className="auth-visual-copy">
        <span className="auth-kicker"><SparkIcon/>{text('YOUR NEXT CHAPTER STARTS HERE', 'خطوتك القادمة تبدأ من هنا')}</span>
        <h2>{text('Your ambition deserves the right opportunity.', 'طموحك يستحق الفرصة المناسبة.')}</h2>
        <p>{text('Discover verified scholarships, internships, jobs and learning programs — all in one place.', 'اكتشف المنح والتدريبات والوظائف والبرامج التعليمية الموثقة، كلها في مكان واحد.')}</p>
      </div>
      <div className="auth-visual-points">
        <div><span className="auth-point-icon"><AdminIcon name="check" size={18}/></span><span>{text('Verified opportunities', 'فرص موثوقة ومراجعة')}</span></div>
        <div><span className="auth-point-icon"><AdminIcon name="spark" size={18}/></span><span>{text('Personalized recommendations', 'ترشيحات تناسب ملفك')}</span></div>
        <div><span className="auth-point-icon"><AdminIcon name="external" size={18}/></span><span>{text('Track your next steps', 'تابع خطواتك وتقديماتك')}</span></div>
      </div>
      <div className="auth-visual-footer">
        <span>{text('DISCOVER. CONNECT. GROW.', 'اكتشف. تواصل. تطور.')}</span>
        <span className="auth-visual-footer-line"/>
      </div>
    </aside>

    <div className="auth-form-panel">
      <div className="auth-form-inner">
        <div className="auth-form-heading">
          <span className="auth-step-label">{mode === 'verify' ? '02 / 02' : 'FORSA ACCOUNT'}</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        {showSocial && <>
          <button className="auth-google" type="button" onClick={onGoogle} disabled={busy}>
            <GoogleMark/>
            <span>{text('Continue with Google', 'المتابعة باستخدام Google')}</span>
          </button>
          <div className="auth-divider"><span>{text('or continue with email', 'أو المتابعة بالبريد الإلكتروني')}</span></div>
        </>}

        <form className="auth-form" onSubmit={onSubmit}>
          {isSignup && <div className="auth-name-grid">
            <label className="auth-field">
              <span>{text('First name', 'الاسم الأول')}</span>
              <input className="auth-input" type="text" autoComplete="given-name" maxLength={60} required value={firstName} onChange={event => setFirstName(event.target.value)} placeholder={text('Your first name', 'اسمك الأول')}/>
            </label>
            <label className="auth-field">
              <span>{text('Last name', 'اسم العائلة')}</span>
              <input className="auth-input" type="text" autoComplete="family-name" maxLength={60} required value={lastName} onChange={event => setLastName(event.target.value)} placeholder={text('Your family name', 'اسم العائلة')}/>
            </label>
          </div>}

          {mode !== 'update' && mode !== 'verify' && <label className="auth-field">
            <span>{text('Email address', 'البريد الإلكتروني')}</span>
            <input className="auth-input" type="email" autoComplete="email" inputMode="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com"/>
          </label>}

          {mode === 'verify' && <div className="auth-verify-card">
            <span className="auth-verify-icon"><AdminIcon name="mail" size={18}/></span>
            <div><b>{text('Code sent to', 'تم إرسال الرمز إلى')}</b><strong dir="ltr">{email}</strong></div>
          </div>}

          {mode === 'verify' && <label className="auth-field">
            <span>{text('6-digit verification code', 'رمز التحقق المكوّن من 6 أرقام')}</span>
            <input className="auth-input auth-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} minLength={6} required value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" dir="ltr"/>
          </label>}

          {mode !== 'reset' && mode !== 'verify' && <label className="auth-field">
            <span>{text(mode === 'update' ? 'New password' : 'Password', mode === 'update' ? 'كلمة المرور الجديدة' : 'كلمة المرور')}</span>
            <div className="auth-password-wrap">
              <input className="auth-input" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={event => setPassword(event.target.value)} placeholder={text('At least 8 characters', '8 أحرف على الأقل')}/>
              <button className="auth-password-toggle" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? text('Hide password', 'إخفاء كلمة المرور') : text('Show password', 'إظهار كلمة المرور')}><AdminIcon name={showPassword ? 'eye-off' : 'eye'} size={18}/></button>
            </div>
            {isSignup && password.length > 0 && <div className="auth-password-strength" aria-live="polite">
              <div className="auth-strength-track"><span style={{width: (strength * 25) + '%'}}/></div>
              <small>{strengthLabel}</small>
            </div>}
          </label>}

          {mode === 'login' && <button className="auth-text-link auth-forgot" type="button" onClick={() => onMode('reset')}>{text('Forgot password?', 'نسيت كلمة المرور؟')}</button>}

          <button className="auth-submit" type="submit" disabled={busy || (mode === 'verify' && otp.length !== 6)}>
            {busy ? text('Please wait…', 'يرجى الانتظار…') : submitLabel}
            <svg className="auth-submit-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
          </button>
        </form>

        {mode === 'verify' && <div className="auth-resend-row">
          <span>{text("Didn't receive the code?", 'لم يصلك الرمز؟')}</span>
          <button type="button" className="auth-text-link" onClick={resend} disabled={cooldown > 0 || busy}>
            {cooldown > 0 ? text('Resend in ', 'إعادة الإرسال خلال ') + cooldown + 's' : text('Resend code', 'إعادة إرسال الرمز')}
          </button>
        </div>}

        {mode === 'signup' && <p className="auth-terms">{text('By creating an account, you agree to our Terms and Privacy Policy.', 'بإنشاء حساب، أنت توافق على شروط الاستخدام وسياسة الخصوصية.')}</p>}

        {(mode === 'signup' || mode === 'login') && <div className="auth-mode-switch">
          <span>{mode === 'signup' ? text('Already have an account?', 'لديك حساب بالفعل؟') : text('New to FORSA?', 'ليس لديك حساب في فرصة؟')}</span>
          <button type="button" className="auth-text-link" onClick={() => onMode(mode === 'signup' ? 'login' : 'signup')}>{mode === 'signup' ? text('Sign in', 'تسجيل الدخول') : text('Create an account', 'إنشاء حساب')}</button>
        </div>}

        {(mode === 'verify' || mode === 'reset' || mode === 'update') && <button type="button" className="auth-back-link" onClick={() => onMode('login')}>← {text('Back to sign in', 'العودة إلى تسجيل الدخول')}</button>}
      </div>
      <div className="auth-support">{text('Need help?', 'تحتاج إلى مساعدة؟')} <a href="mailto:forrsae@gmail.com">forrsae@gmail.com</a></div>
    </div>
  </section>;
}

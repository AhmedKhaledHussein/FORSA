'use client';

import { useEffect, useState } from 'react';

const VISIT_KEY = 'forsa-social-follow-visits-v1';
const SESSION_KEY = 'forsa-social-follow-session-v1';

const SOCIALS = [
  {
    id: 'tiktok',
    label: 'TikTok',
    handle: '@forrsa.app',
    href: 'https://www.tiktok.com/@forrsa.app',
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.6 7.2a6.8 6.8 0 0 1-4.2-1.5v9.1a6.1 6.1 0 1 1-5.3-6.1v3.2a2.9 2.9 0 1 0 2.1 2.8V2.5h3.2c.2 2 1.8 3.6 4.2 3.8v.9Z"/></svg>,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@forrsa.app',
    href: 'https://www.instagram.com/forrsa.app',
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="17.6" cy="6.7" r="1.2" fill="currentColor"/></svg>,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    handle: 'FORSA | فرصة',
    href: 'https://www.facebook.com/share/1YmmyjFo7D/',
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8h3.4Z"/></svg>,
  },
];

export default function SocialFollowModal() {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const selectedLanguage = params.get('lang');
      const storedLanguage = window.localStorage.getItem('forsa-language');
      const currentLanguage = selectedLanguage === 'ar' || selectedLanguage === 'en'
        ? selectedLanguage
        : storedLanguage === 'ar' || storedLanguage === 'en'
          ? storedLanguage
          : document.documentElement.lang === 'ar' ? 'ar' : 'en';
      setLanguage(currentLanguage);

      // Count one visit per browser tab/session, not on every route change or refresh.
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
      window.sessionStorage.setItem(SESSION_KEY, '1');

      const previousVisits = Number.parseInt(window.localStorage.getItem(VISIT_KEY) || '0', 10);
      const safeVisits = Number.isFinite(previousVisits) && previousVisits >= 0 ? previousVisits : 0;
      if (safeVisits < 3) {
        window.localStorage.setItem(VISIT_KEY, String(safeVisits + 1));
        setOpen(true);
      }
    } catch {
      // If browser storage is unavailable, keep the site usable and show the prompt once.
      setOpen(true);
    }
  }, []);

  if (!open) return null;

  const isArabic = language === 'ar';
  const close = () => setOpen(false);

  return (
    <div className="forsa-social-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) close();
    }}>
      <section
        className="forsa-social-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="forsa-social-title"
        aria-describedby="forsa-social-description"
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        <button className="forsa-social-close" type="button" onClick={close} aria-label={isArabic ? 'إغلاق' : 'Close'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
        </button>

        <div className="forsa-social-brand">
          <img src="/brand/symbol.svg" alt="" />
          <span>FORSA <b>فرصة</b></span>
        </div>

        <div className="forsa-social-orbit" aria-hidden="true"><img src="/brand/symbol.svg" alt="" /></div>
        <p className="forsa-social-eyebrow">{isArabic ? 'كن جزءًا من مجتمع فرصة' : 'BE PART OF THE FORSA COMMUNITY'}</p>
        <h2 id="forsa-social-title">
          {isArabic ? 'فرصتك القادمة تبدأ من هنا' : 'Your next opportunity starts here'}
        </h2>
        <p id="forsa-social-description" className="forsa-social-description">
          {isArabic
            ? 'تابع صفحات فرصة لتصلك أحدث المنح والتدريبات والوظائف والكورسات والفرص الجديدة أولًا بأول.'
            : 'Follow FORSA to discover the latest scholarships, internships, jobs, courses, and opportunities.'}
        </p>

        <div className="forsa-social-links">
          {SOCIALS.map((social) => (
            <a
              className={`forsa-social-link forsa-social-link--${social.id}`}
              href={social.href}
              key={social.id}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${isArabic ? 'تابعنا على' : 'Follow us on'} ${social.label}`}
            >
              <span className="forsa-social-icon">{social.icon}</span>
              <span className="forsa-social-link-copy">
                <strong>{social.label}</strong>
                <small>{social.handle}</small>
              </span>
              <span className="forsa-social-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            </a>
          ))}
        </div>

        <button className="forsa-social-later" type="button" onClick={close}>
          {isArabic ? 'ربما لاحقًا' : 'Maybe later'}
        </button>
        <p className="forsa-social-footnote">
          {isArabic ? 'ستظهر هذه الرسالة خلال أول 3 زيارات فقط.' : 'You’ll only see this message during your first 3 visits.'}
        </p>
      </section>
    </div>
  );
}

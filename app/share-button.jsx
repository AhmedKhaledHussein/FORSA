'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import './share-button.css';

export default function ShareButton() {
  const pathname = usePathname() || '/';
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  async function shareCurrentPage() {
    if (typeof window === 'undefined' || busy) return;
    setBusy(true);
    try {
      const url = new URL(window.location.pathname, window.location.origin);
      const current = new URLSearchParams(window.location.search);
      for (const key of ['q', 'country']) {
        const value = current.get(key);
        if (value) url.searchParams.set(key, value);
      }
      let language = 'en';
      try {
        const saved = window.localStorage.getItem('forsa-language');
        if (saved === 'ar' || saved === 'en') language = saved;
      } catch {}
      url.searchParams.set('lang', language);
      const shareUrl = url.toString();
      const title = language === 'ar' ? 'فرصة | اكتشف فرصتك القادمة' : 'FORSA | Discover Your Next Opportunity';

      if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
        setFeedback(language === 'ar' ? 'تم فتح المشاركة' : 'Ready to share');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setFeedback(language === 'ar' ? 'تم نسخ الرابط' : 'Link copied');
      } else {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand('copy');
        input.remove();
        setFeedback(copied ? (language === 'ar' ? 'تم نسخ الرابط' : 'Link copied') : shareUrl);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setFeedback('Unable to share this page');
    } finally {
      setBusy(false);
      window.setTimeout(() => setFeedback(''), 2600);
    }
  }

  if (/^\/(workspace|admin|login|register|forgot-password|reset-password|verify-email|onboarding)(\/|$)/.test(pathname)) return null;

  return (
    <div className="forsa-share-wrap">
      {feedback ? <span className="forsa-share-feedback" role="status">{feedback}</span> : null}
      <button className="forsa-share-button" type="button" onClick={shareCurrentPage} aria-label="Share this FORSA page" title="Share this page" disabled={busy}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path d="M12 16V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span>Share</span>
      </button>
    </div>
  );
}

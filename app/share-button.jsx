'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import './share-button.css';

const privatePath = /^\/(workspace|admin|login|register|forgot-password|reset-password|verify-email|onboarding)(\/|$)/;

export default function ShareButton() {
  const pathname = usePathname() || '/';
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  async function shareCurrentPage() {
    if (typeof window === 'undefined' || busy || privatePath.test(pathname)) return;
    setBusy(true);
    try {
      const current = new URL(window.location.href);
      const shareUrl = new URL(pathname, window.location.origin);
      for (const key of ['q', 'country', 'category']) {
        const value = current.searchParams.get(key);
        if (value) shareUrl.searchParams.set(key, value);
      }
      let language = current.searchParams.get('lang');
      if (language !== 'ar' && language !== 'en') {
        language = 'en';
        try {
          const saved = window.localStorage.getItem('forsa-language');
          if (saved === 'ar' || saved === 'en') language = saved;
        } catch {}
      }
      shareUrl.searchParams.set('lang', language);
      const url = shareUrl.toString();
      const title = language === 'ar' ? 'فرصة | اكتشف فرصتك القادمة' : 'FORSA | Discover Your Next Opportunity';
      const text = language === 'ar' ? 'اكتشف الفرص التعليمية والمهنية الموثقة على منصة فرصة.' : 'Discover verified educational and career opportunities on FORSA.';

      if (typeof navigator.share === 'function') {
        await navigator.share({ title, text, url });
        setFeedback(language === 'ar' ? 'تم فتح المشاركة' : 'Ready to share');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setFeedback(language === 'ar' ? 'تم نسخ الرابط' : 'Link copied');
      } else {
        const input = document.createElement('textarea');
        input.value = url;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand('copy');
        input.remove();
        setFeedback(copied ? (language === 'ar' ? 'تم نسخ الرابط' : 'Link copied') : url);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setFeedback('Unable to share this page');
    } finally {
      setBusy(false);
      window.setTimeout(() => setFeedback(''), 2600);
    }
  }

  if (privatePath.test(pathname)) return null;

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

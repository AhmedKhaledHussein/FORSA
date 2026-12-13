'use client';

import { useEffect } from 'react';
import { detectInstalled } from '../lib/pwa.mjs';
import {
  APP_LAUNCH_DURATION_MS,
  isMobileStandaloneEnvironment,
} from '../lib/app-launch.mjs';

const OUTER_MARK_PATH =
  'M14 224V112C14 80 29 58 56 43L118 9C169 -19 232 15 232 70V216L183 191V91C183 75 172 70 158 78L95 113C85 119 80 130 80 143V196Z';
const INNER_MARK_PATH =
  'M45 210V125C45 105 56 90 75 79L160 32C190 15 232 39 232 74V216L183 191V91C183 75 172 70 158 78L95 113C85 119 80 130 80 143V196Z';
const STAR_PATH =
  'M133 103C136 117 141 122 154 125C141 128 136 133 133 147C130 133 125 128 112 125C125 122 130 117 133 103Z';

export default function AppLaunchExperience() {
  useEffect(() => {
    const root = document.documentElement;
    const mobileStandalone = isMobileStandaloneEnvironment({
      displayModeStandalone: detectInstalled(),
      iosStandalone: navigator.standalone === true,
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints || 0,
    });

    if (!mobileStandalone) {
      root.removeAttribute('data-forsa-installed');
      return;
    }

    root.dataset.forsaInstalled = 'true';
    const timer = window.setTimeout(() => {
      root.removeAttribute('data-forsa-installed');
    }, APP_LAUNCH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="forsa-launch-screen" aria-hidden="true" role="presentation">
      <div className="forsa-launch-glow" />
      <div className="forsa-launch-lockup">
        <span className="forsa-launch-mark">
          <svg
            viewBox="0 0 252 250"
            xmlns="http://www.w3.org/2000/svg"
            focusable="false"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="forsa-launch-fill-main" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#3210E8" />
                <stop offset=".55" stopColor="#713CFF" />
                <stop offset="1" stopColor="#C18AFF" />
              </linearGradient>
              <linearGradient id="forsa-launch-fill-inner" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#1C16B8" />
                <stop offset="1" stopColor="#9B65FF" />
              </linearGradient>
              <linearGradient id="forsa-launch-outline" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#3210E8" />
                <stop offset=".55" stopColor="#713CFF" />
                <stop offset="1" stopColor="#C18AFF" />
              </linearGradient>
            </defs>
            <path
              className="forsa-launch-shape forsa-launch-shape-outer"
              d={OUTER_MARK_PATH}
              pathLength="1"
            />
            <path
              className="forsa-launch-shape forsa-launch-shape-inner"
              d={INNER_MARK_PATH}
              pathLength="1"
            />
            <path className="forsa-launch-star" d={STAR_PATH} />
          </svg>
        </span>
        <span className="forsa-launch-wordmark">
          <span className="forsa-launch-wordmark-ar" lang="ar" dir="rtl">
            فرصة
          </span>
          <span className="forsa-launch-wordmark-en" lang="en" dir="ltr">
            FORSA
          </span>
        </span>
      </div>
    </div>
  );
}

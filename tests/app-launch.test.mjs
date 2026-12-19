import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  APP_LAUNCH_DURATION_MS,
  isMobileStandaloneEnvironment,
} from '../lib/app-launch.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('only an installed mobile standalone app receives the launch experience', () => {
  assert.equal(isMobileStandaloneEnvironment({
    displayModeStandalone: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
  }), true);
  assert.equal(isMobileStandaloneEnvironment({
    iosStandalone: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)',
  }), true);
  assert.equal(isMobileStandaloneEnvironment({
    displayModeStandalone: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9)',
  }), true);
  assert.equal(isMobileStandaloneEnvironment({
    displayModeStandalone: true,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0)',
    platform: 'MacIntel',
    maxTouchPoints: 0,
  }), false);
  assert.equal(isMobileStandaloneEnvironment({
    displayModeStandalone: false,
    iosStandalone: false,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
  }), false);
  assert.equal(isMobileStandaloneEnvironment({
    displayModeStandalone: true,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  }), false);
});

test('launch duration covers the full drawing, lockup and exit sequence', () => {
  const exit = read('app/app-launch.css').match(/forsa-launch-exit (\d+)ms [^;]*? (\d+)ms both/);
  assert.ok(exit, 'the exit animation states its duration and delay');
  assert.ok(APP_LAUNCH_DURATION_MS >= Number(exit[1]) + Number(exit[2]), 'the launch layer must outlive its exit');
  assert.ok(APP_LAUNCH_DURATION_MS <= 2500, 'opening the app must stay quick');
});

test('standalone detection is bootstrapped before hydration and the launch layer is mounted globally', () => {
  const layout = read('app/layout.jsx');
  assert.ok(layout.includes("display-mode: standalone"));
  assert.ok(layout.includes('navigator.standalone'));
  assert.ok(layout.includes("dataset.forsaInstalled='true'"));
  assert.ok(layout.includes("import AppLaunchExperience from './app-launch'"));
  assert.ok(layout.includes('<AppLaunchExperience />'));
});

test('animated logo geometry matches the official brand symbol paths exactly', () => {
  const official = read('public/brand/symbol.svg');
  const component = read('app/app-launch.jsx');
  const paths = [...official.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(paths.length, 3);
  for (const path of paths) assert.ok(component.includes(path));
  assert.ok(component.includes('فرصة'));
  assert.ok(component.includes('FORSA'));
});

test('launch is hidden on the website, follows both themes and respects language and reduced motion', () => {
  const css = read('app/app-launch.css');
  assert.ok(css.includes('html[data-forsa-installed="true"] .forsa-launch-screen'));
  assert.ok(css.includes('html[data-theme="dark"] .forsa-launch-screen'));
  assert.ok(css.includes('html[data-theme="light"] .forsa-launch-screen'));
  assert.ok(css.includes('html:not([data-theme]) .forsa-launch-screen'));
  assert.ok(css.includes('html[dir="rtl"] .forsa-launch-wordmark'));
  assert.ok(css.includes('html[lang="ar"] .forsa-launch-wordmark-ar'));
  assert.ok(css.includes('html[lang="en"] .forsa-launch-wordmark-en'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('stroke-dashoffset'));
  assert.ok(css.includes('forsa-launch-wordmark-en'));
  assert.ok(css.includes('forsa-launch-wordmark-ar'));
  assert.ok(css.includes('font-family: var(--forsa-brand-latin-font),Outfit,sans-serif;'));
  assert.ok(css.includes('font-family: var(--forsa-brand-arabic-font),Alexandria,Tahoma,sans-serif;'));
  assert.ok(!css.includes('font-family: var(--font-en'));
  assert.ok(!css.includes('font-family: var(--font-ar'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const home = readFileSync(new URL('../app/home-client.jsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const illustration = new URL('../public/illustrations/forsa-opportunity-match.webp', import.meta.url);

test('homepage matching section uses the redesigned bilingual opportunity layout', () => {
  assert.match(home, /data-section="matching" className="home-band matching-opportunity-band"/);
  assert.match(home, /className="feature-banner matching-banner matching-banner-v2"/);
  assert.match(home, /Discover opportunities that match your ambitions/);
  assert.match(home, /اكتشف الفرص التي تتوافق مع طموحاتك/);
  assert.match(home, /باستخدام ملفك المهني/);
  assert.match(home, /كيف تعمل التوصيات؟/);
  assert.match(home, /اكتشف الفرص الآن/);
});

test('matching section uses the generated high-resolution illustration as a real asset', () => {
  assert.match(home, /\/illustrations\/forsa-opportunity-match\.webp/);
  assert.equal(existsSync(illustration), true);
});

test('matching features expose trusted sources, smart alerts and personalized recommendations', () => {
  assert.match(home, /من مصادر موثوقة/);
  assert.match(home, /تنبيهات ذكية/);
  assert.match(home, /فرص مخصصة/);
  assert.match(home, /MatchingFeatureIcon/);
});

test('matching section has dedicated desktop, tablet, mobile and light-theme layouts', () => {
  assert.match(styles, /matching-banner-v2[\s\S]*grid-template-areas:"copy art"/);
  assert.match(styles, /@media\(max-width:850px\)[\s\S]*grid-template-areas:"copy" "art" "features" "actions"/);
  assert.match(styles, /@media\(max-width:650px\)[\s\S]*\.matching-feature-grid\{grid-template-columns:1fr;/);
  assert.match(styles, /html\[data-theme=light\] \.home-layout \.matching-banner-v2/);
  assert.match(styles, /prefers-reduced-motion:reduce\)\{\.home-layout \.matching-art img\{animation:none\}\}/);
});

test('matching primary action preserves the recommendations destination and secondary action opens help', () => {
  assert.match(home, /user\?go\('dashboard'\):goAuth\('signup'\)/);
  assert.match(home, /onClick=\{\(\)=>go\('faq'\)\}/);
});

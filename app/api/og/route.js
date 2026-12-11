import { ImageResponse } from 'next/og';
import React from 'react';
import { getShareContent, getSiteUrl } from '../../../lib/share-metadata.mjs';

export const runtime = 'nodejs';
export const revalidate = 60;
const WIDTH = 1200;
const HEIGHT = 630;
const h = React.createElement;
let fontCache = null;

const safeText = (value, max = 180) => String(value || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/[\u0000-\u001F\u007F]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, max);

function toBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return btoa(binary);
}

async function loadOgFonts(site) {
  if (!fontCache) {
    fontCache = Promise.all([
      '/fonts/Alexandria-Regular.ttf',
      '/fonts/Alexandria-Bold.ttf',
      '/fonts/Outfit-Regular.ttf',
      '/fonts/Outfit-Bold.ttf',
    ].map(async path => {
      const response = await fetch(new URL(path, site), { cache: 'force-cache' });
      if (!response.ok) throw new Error('Required FORSA OG font could not be loaded: ' + path);
      return response.arrayBuffer();
    })).catch(error => { fontCache = null; throw error; });
  }
  return fontCache;
}

function renderText(value, isArabic, style = {}) {
  if (!isArabic) return h('div', { style }, value);
  const words = safeText(value, 240).split(/\s+/).filter(Boolean);
  return h('div', {
    style: {
      ...style, display: 'flex', flexWrap: 'wrap', flexDirection: 'row',
      direction: 'rtl', textAlign: 'right', justifyContent: 'flex-start',
      columnGap: 9, rowGap: 0, alignItems: 'flex-start',
    },
  }, ...words.map((word, index) => h('span', {
    key: String(index),
    style: { display: 'flex', direction: 'rtl' },
  }, word)));
}

async function loadOfficialLogo(site) {
  const url = new URL('/brand/symbol.svg', site);
  const response = await fetch(url, { headers: { Accept: 'image/svg+xml' }, cache: 'force-cache' });
  if (!response.ok) throw new Error('The official FORSA brand symbol could not be loaded.');
  const type = (response.headers.get('content-type') || '').toLowerCase();
  if (!type.includes('image/svg+xml') && !type.includes('image/svg')) throw new Error('The official FORSA symbol response is not SVG.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 40000) throw new Error('The official FORSA symbol has an invalid size.');
  return 'data:image/svg+xml;base64,' + toBase64(bytes);
}

async function loadOpportunityImage(source) {
  if (!source) return null;
  try {
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!configured) return null;
    const expectedHost = new URL(configured).hostname;
    const url = new URL(source);
    if (url.protocol !== 'https:' || url.hostname !== expectedHost || url.username || url.password) return null;
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(2500) });
    if (!response.ok || response.status >= 300) return null;
    const type = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) return null;
    const declared = Number(response.headers.get('content-length') || 0);
    if (declared > 4_000_000) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 4_000_000) return null;
    return 'data:' + type + ';base64,' + toBase64(bytes);
  } catch {
    return null;
  }
}

const themes = {
  home: { accent: '#9B65FF', labelEn: 'DISCOVER YOUR NEXT OPPORTUNITY', labelAr: 'اكتشف فرصتك القادمة', code: '01' },
  opportunities: { accent: '#9B65FF', labelEn: 'OPPORTUNITY DISCOVERY', labelAr: 'استكشف الفرص', code: '02' },
  scholarship: { accent: '#B69BFF', labelEn: 'SCHOLARSHIPS', labelAr: 'المنح الدراسية', code: '03' },
  internship: { accent: '#8F7BFF', labelEn: 'INTERNSHIPS', labelAr: 'التدريبات', code: '04' },
  job: { accent: '#A98AFF', labelEn: 'CAREER OPPORTUNITIES', labelAr: 'الوظائف', code: '05' },
  course: { accent: '#7C8BFF', labelEn: 'LEARNING & COURSES', labelAr: 'الكورسات', code: '06' },
  program: { accent: '#B17AFF', labelEn: 'EDUCATIONAL PROGRAMS', labelAr: 'البرامج التعليمية', code: '07' },
  competition: { accent: '#D09BFF', labelEn: 'CHALLENGES & COMPETITIONS', labelAr: 'المسابقات والتحديات', code: '08' },
  opportunity: { accent: '#9B65FF', labelEn: 'VERIFIED OPPORTUNITY', labelAr: 'فرصة موثقة', code: '09' },
};

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const lang = requestUrl.searchParams.get('lang') === 'ar' ? 'ar' : 'en';
  const requestedType = safeText(requestUrl.searchParams.get('type') || 'home', 24);
  const id = requestUrl.searchParams.get('id') || '';
  const routeMap = {
    home: '/', opportunities: '/opportunities',
    scholarship: '/scholarships', internship: '/internships', job: '/jobs',
    course: '/courses', program: '/programs', competition: '/competitions',
    opportunity: '/opportunities/' + id,
  };
  const pathname = routeMap[requestedType] || '/';
  const info = await getShareContent({ pathname, lang, searchParams: {
    q: requestUrl.searchParams.get('q') || '',
    country: requestUrl.searchParams.get('country') || '',
    category: requestUrl.searchParams.get('category') || '',
  } });
  const site = getSiteUrl();
  const domain = new URL(site).host;
  const theme = themes[info.type] || themes.home;
  const isArabic = lang === 'ar';
  const direction = isArabic ? 'rtl' : 'ltr';
  const align = isArabic ? 'right' : 'left';
  const title = safeText(info.title, 112);
  const description = safeText(info.description, 185);
  const [logo, fonts] = await Promise.all([loadOfficialLogo(site), loadOgFonts(site)]);
  const customImage = await loadOpportunityImage(info.imageUrl);
  const opportunity = info.opportunity || null;
  const visual = customImage
    ? h('img', { src: customImage, width: 300, height: 300, style: { width: 300, height: 300, objectFit: 'cover', borderRadius: 30, border: '1px solid rgba(255,255,255,.16)' } })
    : h('div', { style: { width: 300, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 34, border: '1px solid rgba(185,157,255,.35)', background: 'linear-gradient(145deg,rgba(113,60,255,.30),rgba(28,22,184,.12))', position: 'relative', overflow: 'hidden' } },
        h('div', { style: { position: 'absolute', width: 260, height: 260, borderRadius: 999, border: '1px solid rgba(198,173,255,.32)', top: 18, left: 18, display: 'flex' } }),
        h('div', { style: { position: 'absolute', width: 190, height: 190, borderRadius: 999, border: '1px solid rgba(198,173,255,.28)', top: 53, left: 53, display: 'flex' } }),
        h('div', { style: { position: 'absolute', width: 120, height: 120, borderRadius: 999, border: '1px solid rgba(198,173,255,.24)', top: 88, left: 88, display: 'flex' } }),
        h('div', { style: { width: 112, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 28, background: 'rgba(11,9,32,.8)', boxShadow: '0 18px 60px rgba(0,0,0,.25)' } },
          h('img', { src: logo, width: 86, height: 86, style: { width: 86, height: 86, objectFit: 'contain' } }),
        ),
      );
  const categoryLabel = opportunity
    ? (isArabic ? (themes[opportunity.category]?.labelAr || theme.labelAr) : (themes[opportunity.category]?.labelEn || theme.labelEn))
    : (isArabic ? theme.labelAr : theme.labelEn);
  const titleSize = title.length > 80 ? 43 : title.length > 52 ? 50 : 58;
  const metaItems = opportunity ? [
    opportunity.organization,
    opportunity.country,
    opportunity.deadlineAt ? (isArabic ? 'آخر موعد: ' + new Date(opportunity.deadlineAt).toLocaleDateString('ar-EG') : 'Deadline: ' + new Date(opportunity.deadlineAt).toLocaleDateString('en-US')) : '',
  ].filter(Boolean).slice(0, 3) : [];
  const root = h('div', {
    style: {
      width: WIDTH, height: HEIGHT, display: 'flex', flexDirection: 'column', position: 'relative',
      overflow: 'hidden', padding: '42px 54px 34px', color: '#F5F2FF',
      background: 'linear-gradient(128deg,#0B0920 0%,#151038 56%,#1C16B8 145%)',
      fontFamily: isArabic ? 'Alexandria, Arial, sans-serif' : 'Outfit, Arial, sans-serif',
    },
  },
    h('div', { style: { position: 'absolute', width: 540, height: 540, borderRadius: 999, border: '1px solid rgba(155,101,255,.15)', right: -250, top: -280, display: 'flex' } }),
    h('div', { style: { position: 'absolute', width: 420, height: 420, borderRadius: 999, border: '1px solid rgba(155,101,255,.12)', right: -190, top: -220, display: 'flex' } }),
    h('div', { style: { position: 'absolute', width: 250, height: 250, borderRadius: 999, background: 'rgba(113,60,255,.09)', left: -120, bottom: -140, display: 'flex' } }),
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: 'ltr', minHeight: 74 } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 14 } },
        h('img', { src: logo, width: 56, height: 56, style: { width: 56, height: 56, objectFit: 'contain' } }),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 1 } },
          h('div', { style: { display: 'flex', fontSize: 28, fontWeight: 800, letterSpacing: 1.5, color: '#F5F2FF' } }, 'FORSA'),
          h('div', { style: { display: 'flex', fontSize: 18, fontWeight: 600, color: '#BBA8FF' } }, 'فرصة'),
        ),
      ),
      h('div', { style: { display: 'flex', padding: '10px 18px', border: '1px solid rgba(155,101,255,.38)', borderRadius: 999, background: 'rgba(50,16,232,.16)', color: '#D7C8FF', fontSize: 15, fontWeight: 700, letterSpacing: 1 } }, 'DISCOVER • LEARN • GROW'),
    ),
    h('div', { style: { display: 'flex', flex: 1, alignItems: 'center', gap: 34, direction: isArabic ? 'rtl' : 'ltr', paddingTop: 12 } },
      h('div', { style: { display: 'flex', flexDirection: 'column', flex: 1, gap: 15, direction, textAlign: align, minWidth: 0 } },
        renderText(categoryLabel, isArabic, { width: '100%', fontSize: 17, fontWeight: 700, color: theme.accent, letterSpacing: isArabic ? 0 : 2 }),
        renderText(title, isArabic, { width: '100%', fontSize: titleSize, fontWeight: 700, lineHeight: 1.22, maxHeight: 168, overflow: 'hidden', color: '#FFFFFF' }),
        renderText(description, isArabic, { width: '100%', fontSize: 22, fontWeight: 400, lineHeight: 1.45, maxHeight: 96, overflow: 'hidden', color: '#C7BEDF' }),
        opportunity ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 4, direction: isArabic ? 'rtl' : 'ltr' } },
          ...metaItems.map((item, index) => h('div', { key: String(index), style: { display: 'flex', padding: '8px 13px', borderRadius: 999, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.12)', color: '#E5DFFF', fontSize: 15, maxWidth: 280 } }, safeText(item, 48))),
        ) : null,
      ),
      h('div', { style: { width: 318, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, visual),
    ),
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,.14)', paddingTop: 18, direction: 'ltr' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, color: '#F5F2FF', fontSize: 19, fontWeight: 700 } },
        h('span', { style: { display: 'flex', color: theme.accent, fontSize: 22 } }, '↗'),
        h('span', {}, domain),
      ),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, color: '#B7A9DB', fontSize: 15 } }, isArabic ? renderText('فرصة | اكتشف مستقبلك', true, { fontSize: 15, fontWeight: 500 }) : 'FORSA | Your next opportunity'),
    ),
  );
  return new ImageResponse(root, {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      { name: 'Alexandria', data: fonts[0], weight: 400, style: 'normal' },
      { name: 'Alexandria', data: fonts[1], weight: 700, style: 'normal' },
      { name: 'Outfit', data: fonts[2], weight: 400, style: 'normal' },
      { name: 'Outfit', data: fonts[3], weight: 700, style: 'normal' },
    ],
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

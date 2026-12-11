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
  // Keep Arabic as one shaped text run. Splitting words into flex children
  // breaks natural bidi ordering and creates artificial gaps in Satori.
  return h('div', {
    style: {
      ...style,
      direction: isArabic ? 'rtl' : 'ltr',
      textAlign: isArabic ? 'right' : (style.textAlign || 'left'),
    },
  }, safeText(value, 260));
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

function categoryMotif(type, accent, logo) {
  const line = (width, opacity = 0.28) => h('div', {
    style: { width, height: 7, borderRadius: 8, background: 'rgba(245,242,255,' + opacity + ')', display: 'flex' },
  });
  const page = (reverse = false) => h('div', {
    style: {
      width: 104, height: 138, display: 'flex', flexDirection: 'column',
      justifyContent: 'center', gap: 13, padding: 17,
      border: '2px solid ' + accent + '99',
      borderRadius: reverse ? '8px 20px 20px 8px' : '20px 8px 8px 20px',
      background: 'linear-gradient(145deg,rgba(113,60,255,.25),rgba(255,255,255,.035))',
    },
  }, line(62), line(48), line(56), line(35, 0.18));
  switch (type) {
    case 'scholarship':
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: 3 } },
        page(false), page(true),
        h('div', { style: { position: 'absolute', width: 3, height: 124, borderRadius: 4, background: accent, opacity: 0.75 } }),
      );
    case 'internship':
      return h('div', { style: { width: 210, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' } },
        h('div', { style: { position: 'absolute', width: 146, height: 110, top: 24, borderRadius: 22, border: '2px solid ' + accent + '77', background: 'rgba(113,60,255,.12)' } }),
        h('div', { style: { position: 'absolute', width: 84, height: 32, top: 10, border: '2px solid ' + accent + '99', borderBottom: '0px', borderRadius: '16px 16px 0 0' } }),
        h('div', { style: { width: 180, height: 118, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 15, padding: 22, borderRadius: 20, border: '2px solid ' + accent, background: 'linear-gradient(145deg,rgba(113,60,255,.38),rgba(11,9,32,.8))' } },
          line(94), line(128), line(70),
        ),
      );
    case 'job':
      return h('div', { style: { width: 214, height: 172, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' } },
        h('div', { style: { position: 'absolute', top: 16, width: 90, height: 38, border: '3px solid ' + accent, borderBottom: '0px', borderRadius: '14px 14px 0 0' } }),
        h('div', { style: { width: 206, height: 132, marginTop: 34, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 19, padding: 25, borderRadius: 22, border: '3px solid ' + accent, background: 'linear-gradient(145deg,rgba(113,60,255,.35),rgba(11,9,32,.8))' } },
          h('div', { style: { width: '100%', height: 3, background: accent, opacity: 0.8 } }),
          h('div', { style: { display: 'flex', gap: 12 } }, h('div', { style: { width: 13, height: 13, borderRadius: 99, background: accent } }), h('div', { style: { width: 13, height: 13, borderRadius: 99, background: accent } })),
        ),
      );
    case 'course':
      return h('div', { style: { width: 220, height: 180, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 9, padding: 16 } },
        ...[0, 1, 2].map((n) => h('div', { key: String(n), style: { width: 190 - n * 18, height: 38, display: 'flex', alignItems: 'center', padding: 12, borderRadius: 10, border: '2px solid ' + accent + '99', background: 'linear-gradient(90deg,rgba(113,60,255,.36),rgba(255,255,255,.06))' } }, line(105 - n * 12))),
      );
    case 'program':
      return h('div', { style: { width: 230, height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' } },
        h('div', { style: { position: 'absolute', width: 208, height: 208, borderRadius: 999, border: '2px solid ' + accent + '66' } }),
        h('div', { style: { position: 'absolute', width: 142, height: 142, borderRadius: 999, border: '2px solid ' + accent + '99' } }),
        h('div', { style: { width: 64, height: 64, borderRadius: 999, background: accent, boxShadow: '0 0 40px ' + accent + '66' } }),
        ...[[18, 72], [166, 72], [92, 170]].map(([left, top], n) => h('div', { key: String(n), style: { position: 'absolute', left, top, width: 28, height: 28, borderRadius: 999, background: '#F5F2FF', border: '5px solid ' + accent } })),
      );
    case 'competition':
      return h('div', { style: { width: 210, height: 208, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' } },
        h('div', { style: { width: 104, height: 80, border: '4px solid ' + accent, borderTop: '0px', borderRadius: '0 0 52px 52px', background: 'rgba(113,60,255,.28)' } }),
        h('div', { style: { position: 'absolute', top: 47, left: 25, width: 52, height: 54, border: '4px solid ' + accent, borderRight: '0px', borderRadius: '30px 0 0 30px' } }),
        h('div', { style: { position: 'absolute', top: 47, right: 25, width: 52, height: 54, border: '4px solid ' + accent, borderLeft: '0px', borderRadius: '0 30px 30px 0' } }),
        h('div', { style: { width: 10, height: 44, background: accent } }),
        h('div', { style: { width: 92, height: 13, borderRadius: 8, background: accent } }),
        h('div', { style: { width: 132, height: 14, borderRadius: 8, background: accent, opacity: 0.75 } }),
      );
    case 'opportunity':
      return h('div', { style: { width: 170, height: 208, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 17, padding: 23, borderRadius: 22, border: '2px solid ' + accent, background: 'linear-gradient(145deg,rgba(113,60,255,.32),rgba(11,9,32,.8))' } },
        h('div', { style: { width: 58, height: 58, borderRadius: 16, border: '2px solid ' + accent, display: 'flex', alignItems: 'center', justifyContent: 'center' } },
          h('img', { src: logo, width: 42, height: 42, style: { width: 42, height: 42, objectFit: 'contain' } }),
        ),
        line(112), line(122), line(78),
      );
    default:
      return h('div', { style: { width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 38, background: 'rgba(11,9,32,.8)', border: '1px solid ' + accent + '99', boxShadow: '0 18px 60px rgba(0,0,0,.25)' } },
        h('img', { src: logo, width: 110, height: 110, style: { width: 110, height: 110, objectFit: 'contain' } }),
      );
  }
}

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
  const title = safeText(info.title, 150);
  // The brand is already visible in the header. Removing its suffix/prefix
  // keeps mixed-direction punctuation out of the headline.
  const visualTitle = isArabic
    ? title.replace(/\s*[|｜]\s*فرصة\s*$/u, '').replace(/^فرصة\s*[|｜]\s*/u, '')
    : title.replace(/\s*\|\s*FORSA$/i, '');
  const description = safeText(info.description, 185);
  const [logo, fonts] = await Promise.all([loadOfficialLogo(site), loadOgFonts(site)]);
  const customImage = await loadOpportunityImage(info.imageUrl);
  const opportunity = info.opportunity || null;
  const visualType = opportunity?.category || info.type;
  const visualTheme = themes[visualType] || theme;
  const visual = customImage
    ? h('img', { src: customImage, width: 300, height: 300, style: { width: 300, height: 300, objectFit: 'cover', borderRadius: 30, border: '1px solid rgba(255,255,255,.16)' } })
    : h('div', { style: { width: 300, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 34, border: '1px solid rgba(185,157,255,.35)', background: 'linear-gradient(145deg,rgba(113,60,255,.24),rgba(28,22,184,.10))', position: 'relative', overflow: 'hidden' } },
        h('div', { style: { position: 'absolute', width: 260, height: 260, borderRadius: 999, border: '1px solid rgba(198,173,255,.22)', top: 18, left: 18, display: 'flex' } }),
        categoryMotif(visualType, visualTheme.accent, logo),
      );
  const categoryLabel = opportunity
    ? (isArabic ? (themes[opportunity.category]?.labelAr || theme.labelAr) : (themes[opportunity.category]?.labelEn || theme.labelEn))
    : (isArabic ? theme.labelAr : theme.labelEn);
  const titleSize = isArabic
    ? (visualTitle.length > 62 ? 40 : visualTitle.length > 38 ? 45 : 51)
    : (visualTitle.length > 80 ? 43 : visualTitle.length > 52 ? 50 : 58);
  const metaItems = opportunity ? [
    opportunity.organization,
    opportunity.country,
    opportunity.deadlineAt ? (isArabic ? 'آخر موعد للتقديم: ' + new Date(opportunity.deadlineAt).toLocaleDateString('ar-EG') : 'Deadline: ' + new Date(opportunity.deadlineAt).toLocaleDateString('en-US')) : '',
  ].filter(Boolean).slice(0, 3) : [
    info.filters?.q ? (isArabic ? 'بحث: ' + info.filters.q : 'Search: ' + info.filters.q) : '',
    info.filters?.country ? (isArabic ? 'الدولة: ' + info.filters.country : 'Country: ' + info.filters.country) : '',
    info.filters?.category ? (isArabic ? 'التصنيف: ' + info.filters.category : 'Category: ' + info.filters.category) : '',
  ].filter(Boolean).slice(0, 3);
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
        renderText(visualTitle, isArabic, { width: '100%', fontSize: titleSize, fontWeight: 700, lineHeight: isArabic ? 1.38 : 1.22, maxHeight: 176, overflow: 'hidden', color: '#FFFFFF' }),
        renderText(description, isArabic, { width: '100%', fontSize: isArabic ? 20 : 22, fontWeight: 400, lineHeight: isArabic ? 1.58 : 1.45, maxHeight: 112, overflow: 'hidden', color: '#D0C8E5' }),
        metaItems.length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 5, direction: isArabic ? 'rtl' : 'ltr' } },
          ...metaItems.map((item, index) => h('div', { key: String(index), style: { display: 'flex', padding: '8px 13px', borderRadius: 999, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.12)', color: '#F0EBFF', fontSize: 14, maxWidth: 280 } }, safeText(item, 48))),
        ) : null,
      ),
      h('div', {
        style: {
          width: 330, height: 330, flexShrink: 0, display: 'flex',
          alignItems: 'center', justifyContent: 'center', position: 'relative',
          overflow: 'hidden', borderRadius: 38,
          border: '1px solid rgba(190,164,255,.34)',
          background: 'linear-gradient(145deg,rgba(113,60,255,.20),rgba(28,22,184,.10) 58%,rgba(11,9,32,.44))',
          boxShadow: '0 24px 70px rgba(3,1,24,.28), inset 0 1px 0 rgba(255,255,255,.10)',
        },
      },
        h('div', { style: { position: 'absolute', width: 300, height: 300, borderRadius: 999, border: '1px solid rgba(198,173,255,.20)', display: 'flex' } }),
        h('div', { style: { position: 'absolute', width: 244, height: 244, borderRadius: 999, border: '1px solid rgba(198,173,255,.13)', display: 'flex' } }),
        h('div', { style: { position: 'absolute', width: 180, height: 180, borderRadius: 999, background: 'rgba(113,60,255,.12)', filter: 'blur(24px)', display: 'flex' } }),
        h('div', { style: { position: 'absolute', top: 18, right: 20, display: 'flex', padding: '7px 11px', borderRadius: 999, background: 'rgba(11,9,32,.48)', border: '1px solid rgba(190,164,255,.22)', color: '#D8C9FF', fontSize: 12, fontWeight: 700, letterSpacing: 1 } }, theme.code),
        h('div', { style: { position: 'absolute', bottom: 17, left: 20, display: 'flex', color: '#BFB0E8', fontSize: 11, fontWeight: 700, letterSpacing: 1 } }, 'FORSA • VERIFIED'),
        h('div', { style: { width: 300, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' } }, visual),
      ),
    ),
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,.14)', paddingTop: 18, direction: 'ltr' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, color: '#F5F2FF', fontSize: 19, fontWeight: 700 } },
        h('span', { style: { display: 'flex', color: theme.accent, fontSize: 22 } }, '↗'),
        h('span', {}, domain),
      ),
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, color: '#B7A9DB', fontSize: 15, direction: isArabic ? 'rtl' : 'ltr' } },
        h('img', {
          src: logo,
          width: 34,
          height: 34,
          alt: 'FORSA | فرصة',
          style: {
            width: 34,
            height: 34,
            objectFit: 'contain',
            opacity: 0.98,
            filter: 'drop-shadow(0 2px 8px rgba(113,60,255,.38))',
          },
        }),
        isArabic
          ? renderText('فرصة | اكتشف مستقبلك', true, { fontSize: 15, fontWeight: 500 })
          : h('span', { style: { display: 'flex' } }, 'FORSA | Your next opportunity'),
      ),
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

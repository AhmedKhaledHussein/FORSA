import { ImageResponse } from 'next/og';
import React from 'react';
import { getShareContent, getSiteUrl } from '../../../lib/share-metadata.mjs';

export const runtime = 'edge';
const size = { width: 1200, height: 630 };
const brandMark = (width, height) => h('svg', {
  width, height, viewBox: '0 0 252 250', xmlns: 'http://www.w3.org/2000/svg',
}, 
  h('path', { fill: '#713CFF', d: 'M14 224V112C14 80 29 58 56 43L118 9C169 -19 232 15 232 70V216L183 191V91C183 75 172 70 158 78L95 113C85 119 80 130 80 143V196Z' }),
  h('path', { fill: '#9B65FF', d: 'M45 210V125C45 105 56 90 75 79L160 32C190 15 232 39 232 74V216L183 191V91C183 75 172 70 158 78L95 113C85 119 80 130 80 143V196Z' }),
  h('path', { fill: '#F5F2FF', d: 'M133 103C136 117 141 122 154 125C141 128 136 133 133 147C130 133 125 128 112 125C125 122 130 117 133 103Z' }),
);
const h = React.createElement;
const safeText = (value, max = 150) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);

export async function GET(request) {
  const url = new URL(request.url);
  const lang = url.searchParams.get('lang') === 'ar' ? 'ar' : 'en';
  const id = url.searchParams.get('id') || '';
  const requestedType = url.searchParams.get('type') || 'home';
  const pathname = requestedType === 'opportunity' && id ? '/opportunities/' + id : requestedType === 'home' ? '/' : ({
    scholarship: '/scholarships', internship: '/internships', job: '/jobs',
    course: '/courses', program: '/programs', competition: '/competitions',
    opportunities: '/opportunities',
  }[requestedType] || '/');
  const info = await getShareContent({ pathname, lang });
  const title = safeText(info.title, 112);
  const description = safeText(info.description, 190);
  const label = safeText(info.label, 48);
  const isArabic = lang === 'ar';
  const site = getSiteUrl();
  const domain = new URL(site).host;
  const direction = isArabic ? 'rtl' : 'ltr';
  const align = isArabic ? 'right' : 'left';

  const artwork = h('div', {
    style: {
      width: '1200px', height: '630px', display: 'flex', flexDirection: 'column',
      justifyContent: 'space-between', position: 'relative', overflow: 'hidden',
      padding: '58px 68px', color: '#F5F2FF', background: 'linear-gradient(125deg,#0B0920 0%,#15103B 55%,#24115C 100%)',
      fontFamily: 'Arial, sans-serif',
    },
  },
    h('div', { style: { position: 'absolute', width: '530px', height: '530px', borderRadius: '50%', border: '1px solid rgba(155,101,255,.25)', right: '-145px', top: '-175px', display: 'flex' } }),
    h('div', { style: { position: 'absolute', width: '390px', height: '390px', borderRadius: '50%', border: '1px solid rgba(155,101,255,.18)', right: '-75px', top: '-105px', display: 'flex' } }),
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: 'ltr', zIndex: 1 } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '16px' } },
        brandMark(62, 62),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontSize: 30, fontWeight: 800, letterSpacing: 1.5 } }, 'FORSA'),
          h('span', { style: { fontSize: 18, color: '#C9B9FF' } }, 'فرصة'),
        ),
      ),
      h('div', { style: { display: 'flex', border: '1px solid rgba(193,138,255,.45)', background: 'rgba(113,60,255,.16)', borderRadius: 28, padding: '11px 22px', color: '#E7DCFF', fontSize: 19, fontWeight: 600 } }, label),
    ),
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: '20px', direction, textAlign: align, maxWidth: '930px', zIndex: 1 } },
      h('div', { style: { display: 'flex', color: '#BCA5FF', fontSize: 20, fontWeight: 700, letterSpacing: 2 } }, isArabic ? 'فرصة • اكتشف مستقبلك' : 'DISCOVER YOUR NEXT OPPORTUNITY'),
      h('div', { style: { display: 'flex', fontSize: title.length > 75 ? 43 : title.length > 48 ? 50 : 60, fontWeight: 800, lineHeight: 1.22, maxHeight: 150, overflow: 'hidden', color: '#FFFFFF' } }, title),
      h('div', { style: { display: 'flex', fontSize: 25, lineHeight: 1.45, color: '#D3C9EF', maxHeight: 108, overflow: 'hidden' } }, description),
    ),
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(226,215,255,.18)', paddingTop: 22, zIndex: 1, direction: 'ltr' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, fontSize: 21, fontWeight: 700 } },
        brandMark(30, 30),
        h('span', {}, 'FORSA | فرصة'),
      ),
      h('div', { style: { display: 'flex', fontSize: 19, color: '#BCA5FF' } }, domain),
    ),
  );

  return new ImageResponse(artwork, {
    ...size,
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400', 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' },
  });
}

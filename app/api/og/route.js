import { ImageResponse } from 'next/og';
import React from 'react';
import { getShareContent, getSiteUrl } from '../../../lib/share-metadata.mjs';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';
const size = { width: 1200, height: 630 };
const h = React.createElement;

const safeText = (value, max = 150) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const allowedImageHost = (hostname) => (
  hostname === 'images.unsplash.com' ||
  hostname === 'images.pexels.com' ||
  hostname === 'cdn.pixabay.com' ||
  hostname === 'res.cloudinary.com' ||
  hostname.endsWith('.supabase.co') ||
  hostname.endsWith('.supabase.in') ||
  hostname === 'forrsa.vercel.app'
);

function toBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function loadShareImage(source) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || !allowedImageHost(url.hostname)) return null;
    const response = await fetch(url, { signal: AbortSignal.timeout(3500), redirect: 'follow' });
    if (!response.ok) return null;
    const finalUrl = new URL(response.url || url);
    if (finalUrl.protocol !== 'https:' || !allowedImageHost(finalUrl.hostname)) return null;
    const contentType = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(contentType)) return null;
    const declaredSize = Number(response.headers.get('content-length') || 0);
    if (declaredSize > 5_000_000) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 5_000_000) return null;
    return 'data:' + contentType + ';base64,' + toBase64(bytes);
  } catch {
    return null;
  }
}

const brandMark = (width, height) => h('svg', {
  width, height, viewBox: '0 0 252 250', xmlns: 'http://www.w3.org/2000/svg',
},
  h('path', { fill: '#713CFF', d: 'M14 224V112C14 80 29 58 56 43L118 9C169 -19 232 15 232 70V216L183 191V91C183 75 172 70 158 78L95 113C85 119 80 130 80 143V196Z' }),
  h('path', { fill: '#9B65FF', d: 'M45 210V125C45 105 56 90 75 79L160 32C190 15 232 39 232 74V216L183 191V91C183 75 172 70 158 78L95 113C85 119 80 130 80 143V196Z' }),
  h('path', { fill: '#F5F2FF', d: 'M133 103C136 117 141 122 154 125C141 128 136 133 133 147C130 133 125 128 112 125C125 122 130 117 133 103Z' }),
);

export async function GET(request) {
  const url = new URL(request.url);
  const lang = url.searchParams.get('lang') === 'ar' ? 'ar' : 'en';
  const id = url.searchParams.get('id') || '';
  const requestedType = url.searchParams.get('type') || 'home';
  const pathname = requestedType === 'opportunity' && id
    ? '/opportunities/' + id
    : requestedType === 'home'
      ? '/'
      : ({
        scholarship: '/scholarships', internship: '/internships', job: '/jobs',
        course: '/courses', program: '/programs', competition: '/competitions',
        opportunities: '/opportunities',
      }[requestedType] || '/');
  const info = await getShareContent({ pathname, lang });
  const title = safeText(info.title, 112);
  const description = safeText(info.description, 185);
  const site = getSiteUrl();
  const domain = new URL(site).host;
  const isArabic = lang === 'ar';
  const direction = isArabic ? 'rtl' : 'ltr';
  const align = isArabic ? 'right' : 'left';
  const sourceImage = await loadShareImage(info.imageUrl);
  const panelTop = h('div', {
    style: {
      width: '1200px', height: '354px', display: 'flex', position: 'relative',
      overflow: 'hidden', background: '#17252A',
    },
  },
    sourceImage
      ? h('img', { src: sourceImage, width: 1200, height: 354, style: { width: '1200px', height: '354px', objectFit: 'cover' } })
      : h('div', { style: { width: '1200px', height: '354px', display: 'flex', background: 'linear-gradient(120deg,#17122F,#3B246A)' } }),
    h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 90, display: 'flex', background: 'linear-gradient(0deg,rgba(0,0,0,.28),rgba(0,0,0,0))' } }),
  );
  const panelBottom = h('div', {
    style: {
      width: '1200px', height: '276px', display: 'flex', flexDirection: 'column',
      justifyContent: 'space-between', padding: '26px 36px 22px',
      background: '#064A37', color: '#F7FBF9', direction: 'ltr',
    },
  },
    h('div', {
      style: {
        display: 'flex', flexDirection: 'column', gap: 10, direction,
        textAlign: align, width: '100%', minHeight: 155,
      },
    },
      h('div', {
        style: {
          display: 'flex', fontSize: title.length > 85 ? 31 : title.length > 55 ? 35 : 39,
          fontWeight: 800, lineHeight: 1.3, maxHeight: 100, overflow: 'hidden',
          color: '#FFFFFF',
        },
      }, title),
      h('div', {
        style: {
          display: 'flex', fontSize: 24, fontWeight: 500, lineHeight: 1.42,
          maxHeight: 74, overflow: 'hidden', color: '#B9D0C8',
        },
      }, description),
    ),
    h('div', {
      style: {
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderTop: '1px solid rgba(255,255,255,.12)', paddingTop: 14,
        direction: 'ltr', minHeight: 48,
      },
    },
      h('div', {
        style: { display: 'flex', alignItems: 'center', gap: 12, fontSize: 25, fontWeight: 700, color: '#F3F7F5' },
      },
        h('span', { style: { display: 'flex', fontSize: 26, color: '#E6F1EC' } }, '↗'),
        h('span', {}, domain),
      ),
      h('div', {
        style: { display: 'flex', width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
      }, brandMark(30, 30)),
    ),
  );
  const artwork = h('div', {
    style: {
      width: '1200px', height: '630px', display: 'flex', flexDirection: 'column',
      overflow: 'hidden', background: '#064A37', fontFamily: 'Arial, sans-serif',
    },
  }, panelTop, panelBottom);

  return new ImageResponse(artwork, {
    ...size,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getShareRouteInfo,
  getPublicOpportunity,
  getShareContent,
  generateShareMetadata,
} from '../lib/share-metadata.mjs';

const uuid = '123e4567-e89b-42d3-a456-426614174000';
const originalFetch = globalThis.fetch;
const originalEnv = {
  site: process.env.NEXT_PUBLIC_SITE_URL,
  supabase: process.env.NEXT_PUBLIC_SUPABASE_URL,
  key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
};

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalEnv.site === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = originalEnv.site;
  if (originalEnv.supabase === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = originalEnv.supabase;
  if (originalEnv.key === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalEnv.key;
});

test('homepage metadata is localized and FORSA branded', () => {
  assert.match(getShareRouteInfo('/', 'en').title, /FORSA/);
  assert.match(getShareRouteInfo('/', 'ar').title, /فرصة/);
  assert.equal(getShareRouteInfo('/', 'ar').type, 'home');
  assert.match(getShareRouteInfo('/', 'ar').description, /المنح الدراسية/);
});

test('all six categories resolve to distinct localized preview content', () => {
  const routes = [
    ['/scholarships', 'scholarship', /scholarship|funding/i, /المنح/],
    ['/internships', 'internship', /internship/i, /التدريب/],
    ['/jobs', 'job', /job/i, /الوظائف/],
    ['/courses', 'course', /courses/i, /الكورسات/],
    ['/programs', 'program', /programs/i, /البرامج/],
    ['/competitions', 'competition', /competitions/i, /المسابقات/],
  ];
  for (const [path, type, english, arabic] of routes) {
    assert.equal(getShareRouteInfo(path, 'en').type, type);
    assert.equal(getShareRouteInfo(path, 'ar').type, type);
    assert.match(getShareRouteInfo(path, 'en').title, english);
    assert.match(getShareRouteInfo(path, 'ar').title, arabic);
  }
});

test('individual opportunity paths require a valid UUID', () => {
  assert.equal(getShareRouteInfo('/opportunities/' + uuid, 'en').type, 'opportunity');
  assert.equal(getShareRouteInfo('/opportunities/' + uuid, 'en').id, uuid);
  assert.equal(getShareRouteInfo('/opportunities/not-a-uuid', 'en').noindex, true);
});

test('private routes are excluded from indexing', () => {
  for (const path of ['/workspace', '/workspace/saved', '/admin', '/admin/users', '/login']) {
    assert.equal(getShareRouteInfo(path, 'en').noindex, true);
  }
});

test('public informational pages have their own metadata', () => {
  assert.notEqual(getShareRouteInfo('/about', 'en').title, getShareRouteInfo('/contact', 'en').title);
});

test('canonical and social metadata preserve safe language and search context', async () => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://forrsa.vercel.app';
  const metadata = await generateShareMetadata('/jobs', { lang: 'ar', q: 'developer', country: 'Egypt', utm_source: 'ignore-me' });
  assert.equal(metadata.alternates.canonical, 'https://forrsa.vercel.app/jobs?q=developer&country=Egypt&lang=ar');
  assert.match(metadata.openGraph.images[0].url, /\/api\/og\?/);
  assert.match(metadata.openGraph.images[0].url, /v=5/);
  assert.match(metadata.openGraph.images[0].url, /rev=/);
  assert.match(metadata.openGraph.images[0].url, /q=developer/);
  assert.match(metadata.openGraph.images[0].url, /country=Egypt/);
  assert.equal(metadata.openGraph.siteName, 'FORSA | فرصة');
  assert.equal(metadata.openGraph.images[0].alt, metadata.title);
  assert.equal(metadata.openGraph.images[0].secureUrl, metadata.openGraph.images[0].url);
  assert.equal(metadata.twitter.images[0].alt, metadata.title);
  assert.equal(metadata.openGraph.images[0].type, 'image/png');
  assert.equal(metadata.openGraph.images[0].width, 1200);
  assert.equal(metadata.openGraph.images[0].height, 630);
  assert.equal(metadata.openGraph.locale, 'ar_EG');
  assert.equal(metadata.twitter.card, 'summary_large_image');
});

test('public opportunity lookup uses publishable credentials and public visibility filters', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  let requested;
  globalThis.fetch = async (url, options) => {
    requested = { url: String(url), options };
    return new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  assert.equal(await getPublicOpportunity(uuid), null);
  assert.match(requested.url, /status=eq\.active/);
  assert.match(requested.url, /last_verified_at=not\.is\.null/);
  assert.match(requested.url, /deadline_at/);
  assert.equal(requested.options.headers.apikey, 'sb_publishable_test');
  assert.equal(requested.options.headers.Authorization, 'Bearer sb_publishable_test');
  assert.equal(await getPublicOpportunity('not-a-uuid'), null);
});

test('active verified opportunity metadata is built only from the returned public record', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  const record = {
    id: uuid,
    title: 'Fully Funded Scholarship 2027',
    organization: 'Example University',
    category: 'scholarship',
    summary: 'A verified international scholarship for undergraduate students.',
    country: 'Germany',
    official_url: 'https://university.example/apply',
    eligibility: 'Undergraduate applicants with strong academic records.',
    deadline_at: '2027-08-01T00:00:00.000Z',
    last_verified_at: '2026-12-10T00:00:00.000Z',
    status: 'active',
    share_image_url: null,
  };
  globalThis.fetch = async () => new Response(JSON.stringify([record]), { status: 200, headers: { 'content-type': 'application/json' } });
  const info = await getShareContent({ pathname: '/opportunities/' + uuid, lang: 'en' });
  assert.equal(info.type, 'opportunity');
  assert.match(info.title, /Fully Funded Scholarship 2027/);
  assert.match(info.description, /Example University/);
  assert.match(info.description, /Germany/);
  assert.match(info.description, /academic records/);
  assert.equal(info.opportunity.officialDomain, 'university.example');
  assert.equal(info.noindex, false);
});

test('unavailable and expired opportunities receive safe noindex fallbacks', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  globalThis.fetch = async () => new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } });
  const info = await getShareContent({ pathname: '/opportunities/' + uuid, lang: 'ar' });
  assert.equal(info.noindex, true);
  assert.equal(info.opportunity, null);
  assert.match(info.title, /غير متاحة/);
});

test('expired and suspended records are rejected even if a backend response unexpectedly includes them', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  const expired = {
    id: uuid, title: 'Expired Scholarship', organization: 'Example University',
    category: 'scholarship', summary: 'Expired record', country: 'Germany',
    official_url: 'https://university.example', eligibility: 'Students',
    deadline_at: '2020-01-01T00:00:00.000Z', last_verified_at: '2026-12-10T00:00:00.000Z',
    status: 'active', share_image_url: null,
  };
  globalThis.fetch = async () => new Response(JSON.stringify([expired]), { status: 200, headers: { 'content-type': 'application/json' } });
  assert.equal(await getPublicOpportunity(uuid), null);
  const suspended = { ...expired, deadline_at: '2027-01-01T00:00:00.000Z', status: 'suspended' };
  globalThis.fetch = async () => new Response(JSON.stringify([suspended]), { status: 200, headers: { 'content-type': 'application/json' } });
  assert.equal(await getPublicOpportunity(uuid), null);
});

test('private routes do not advertise a public Open Graph or Twitter image', async () => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://forrsa.vercel.app';
  const metadata = await generateShareMetadata('/workspace', { lang: 'ar' });
  assert.equal(metadata.robots.index, false);
  assert.equal(metadata.openGraph.images, undefined);
  assert.equal(metadata.twitter.images, undefined);
});

test('social preview content retains safe category filters for visual context', async () => {
  const info = await getShareContent({
    pathname: '/jobs',
    lang: 'ar',
    searchParams: { q: 'مهندس برمجيات', country: 'مصر', category: 'تقنية' },
  });
  assert.equal(info.filters.q, 'مهندس برمجيات');
  assert.equal(info.filters.country, 'مصر');
  assert.equal(info.filters.category, 'تقنية');
  assert.match(info.description, /مهندس برمجيات/);
  assert.match(info.description, /مصر/);
});

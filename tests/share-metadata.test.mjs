import test from 'node:test';
import assert from 'node:assert/strict';
import { getShareRouteInfo } from '../lib/share-metadata.mjs';

test('homepage has FORSA-branded metadata in both languages', () => {
  assert.match(getShareRouteInfo('/', 'en').title, /FORSA/);
  assert.match(getShareRouteInfo('/', 'ar').title, /فرصة/);
  assert.equal(getShareRouteInfo('/', 'ar').type, 'home');
});

test('category routes resolve to category-specific preview types', () => {
  for (const [path, type] of [
    ['/scholarships', 'scholarship'],
    ['/internships', 'internship'],
    ['/jobs', 'job'],
    ['/courses', 'course'],
    ['/programs', 'program'],
    ['/competitions', 'competition'],
  ]) {
    assert.equal(getShareRouteInfo(path, 'en').type, type);
    assert.equal(getShareRouteInfo(path, 'ar').type, type);
  }
});

test('opportunity details require a UUID and use an opportunity preview', () => {
  const detail = getShareRouteInfo('/opportunities/123e4567-e89b-12d3-a456-426614174000', 'en');
  assert.equal(detail.type, 'opportunity');
  assert.equal(detail.id, '123e4567-e89b-12d3-a456-426614174000');
  assert.equal(getShareRouteInfo('/opportunities/not-a-uuid', 'en').type, 'opportunities');
});

test('private workspace and admin routes are never indexable', () => {
  for (const path of ['/workspace', '/workspace/saved', '/admin', '/admin/users', '/login']) {
    assert.equal(getShareRouteInfo(path, 'en').noindex, true);
  }
});

test('public informational pages have distinct titles', () => {
  assert.notEqual(getShareRouteInfo('/about', 'en').title, getShareRouteInfo('/contact', 'en').title);
});

test('social preview image URL is versioned and declares a PNG image', async () => {
  const { generateShareMetadata } = await import('../lib/share-metadata.mjs');
  const metadata = await generateShareMetadata('/jobs', { lang: 'ar' });
  assert.match(metadata.openGraph.images[0].url, /\/api\/og\?/);
  assert.match(metadata.openGraph.images[0].url, /v=3/);
  assert.equal(metadata.openGraph.images[0].type, 'image/png');
  assert.equal(metadata.openGraph.images[0].width, 1200);
  assert.equal(metadata.openGraph.images[0].height, 630);
});

test('category previews use editorial photography instead of a logo poster', async () => {
  const { getShareContent } = await import('../lib/share-metadata.mjs');
  const info = await getShareContent({ pathname: '/jobs', lang: 'ar' });
  assert.ok(info.imageUrl.startsWith('https://images.unsplash.com/'));
  assert.match(info.title, /الوظائف/);
});

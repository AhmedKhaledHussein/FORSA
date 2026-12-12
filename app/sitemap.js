import { getSiteUrl } from '../lib/share-metadata.mjs';
import { categoryPaths } from '../lib/routes.mjs';

export const revalidate = 3600;

const staticPages = [
  ['/', 'daily', 1],
  ['/opportunities', 'daily', 0.9],
  ...Object.values(categoryPaths).map(path => ['/' + path, 'daily', 0.8]),
  ['/countries', 'weekly', 0.6],
  ['/organizations', 'weekly', 0.6],
  ['/about', 'monthly', 0.5],
  ['/for-business', 'monthly', 0.5],
  ['/tools', 'monthly', 0.5],
  ['/tools/cv-builder', 'monthly', 0.5],
  ['/learn', 'monthly', 0.4],
  ['/faq', 'monthly', 0.4],
  ['/contact', 'yearly', 0.3],
  ['/privacy', 'yearly', 0.2],
  ['/terms', 'yearly', 0.2],
];

const entry = (site, path, changeFrequency, priority, lastModified) => {
  const url = site + path;
  return {
    url,
    lastModified,
    changeFrequency,
    priority,
    alternates: { languages: { en: url + '?lang=en', ar: url + '?lang=ar' } },
  };
};

async function activeOpportunities() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return [];
  try {
    const endpoint = new URL('/rest/v1/opportunities', base);
    endpoint.searchParams.set('select', 'id,updated_at,last_verified_at');
    endpoint.searchParams.set('status', 'eq.active');
    endpoint.searchParams.set('last_verified_at', 'not.is.null');
    endpoint.searchParams.set('or', '(deadline_at.is.null,deadline_at.gt.' + new Date().toISOString() + ')');
    endpoint.searchParams.set('order', 'updated_at.desc');
    endpoint.searchParams.set('limit', '5000');
    const response = await fetch(endpoint, {
      headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return [];
    const rows = await response.json();
    return Array.isArray(rows) ? rows.filter(row => /^[0-9a-f-]{36}$/i.test(row.id || '')) : [];
  } catch {
    return [];
  }
}

export default async function sitemap() {
  const site = getSiteUrl();
  const now = new Date();
  const opportunities = await activeOpportunities();
  return [
    ...staticPages.map(([path, frequency, priority]) => entry(site, path, frequency, priority, now)),
    ...opportunities.map(row => entry(site, '/opportunities/' + row.id, 'weekly', 0.7, new Date(row.updated_at || row.last_verified_at || now))),
  ];
}

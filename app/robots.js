import { getSiteUrl } from '../lib/share-metadata.mjs';

export default function robots() {
  const site = getSiteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/workspace', '/onboarding', '/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/api/'],
    },
    sitemap: site + '/sitemap.xml',
    host: site,
  };
}

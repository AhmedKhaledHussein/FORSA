export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import Home from '../home-client';
import { resolveRoute } from '../../lib/routes.mjs';
import { generateShareMetadata } from '../../lib/share-metadata.mjs';

export async function generateMetadata({ params, searchParams }) {
  const { segments = [] } = await params;
  const query = await searchParams;
  const pathname = '/' + segments.map(segment => encodeURIComponent(segment)).join('/');
  return generateShareMetadata(pathname, query || {});
}

export default async function RoutedPage({ params, searchParams }) {
  const { segments } = await params;
  const pathname = '/' + segments.map(encodeURIComponent).join('/');
  if (resolveRoute(pathname).page === 'not-found') notFound();
  const query = await searchParams;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (typeof value === 'string') search.set(key, value);
  }
  return <Home initialPath={'/' + segments.map(encodeURIComponent).join('/') + (search.size ? '?' + search.toString() : '')} />;
}

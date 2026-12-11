import Home from './home-client';
import { generateShareMetadata } from '../lib/share-metadata.mjs';

export async function generateMetadata({ searchParams }) {
  return generateShareMetadata('/', (await searchParams) || {});
}

export default async function HomePage({ searchParams }) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const key of ['q', 'country', 'lang']) {
    const value = query?.[key];
    if (typeof value === 'string' && value) params.set(key, value);
  }
  return <Home initialPath={'/' + (params.size ? '?' + params.toString() : '')} />;
}

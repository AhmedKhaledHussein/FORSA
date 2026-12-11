import './globals.css';
import './experience.css';
import './pwa.css';
import './notifications.css';
import './auth.css';
import ShareButton from './share-button';
import { getSiteUrl } from '../lib/share-metadata.mjs';

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'FORSA | Discover Your Next Opportunity',
  description: 'Discover verified scholarships, internships, jobs, courses, and educational opportunities tailored to your future.',
  manifest: '/manifest.webmanifest',
  applicationName: 'FORSA',
  appleWebApp: { capable: true, title: 'FORSA', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/pwa/favicon-light.svg', media: '(prefers-color-scheme: light)' },
      { url: '/pwa/favicon-dark.svg', media: '(prefers-color-scheme: dark)' },
      { url: '/pwa/favicon.ico' },
    ],
    apple: '/pwa/apple-touch-icon.png',
  },
};
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0A0910' },
  ],
};
const initTheme = "try{var a=localStorage.getItem('forsa-appearance');if(!['system','light','dark','purple'].includes(a))a='system';document.documentElement.dataset.theme=a==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):a;var q=new URLSearchParams(location.search).get('lang');var l=q==='ar'||q==='en'?q:localStorage.getItem('forsa-language');if(l==='ar'||l==='en'){document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'}}catch(e){}";
export default function Layout({ children }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: initTheme }} /></head><body>{children}<ShareButton /></body></html>;
}

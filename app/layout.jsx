import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import 'glisse/styles.css';
import './profile-refinements.css';
import './experience.css';
import './pwa.css';
import './app-launch.css';
import './notifications.css';
import './auth.css';
import './admin-reference.css';
import './admin-pages.css';
import './typography.css';
import './social-follow.css';
import './liquid-glass.css';
import SocialFollowModal from './social-follow-modal';
import AppLaunchExperience from './app-launch';
import { getSiteUrl } from '../lib/share-metadata.mjs';

const platformFont = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], display: 'swap', preload: true, variable: '--forsa-platform-font' });
const brandLatinFont = localFont({ src: '../public/fonts/Outfit-Bold.ttf', display: 'swap', preload: false, variable: '--forsa-brand-latin-font', weight: '700' });
const brandArabicFont = localFont({ src: '../public/fonts/Alexandria-Bold.ttf', display: 'swap', preload: false, variable: '--forsa-brand-arabic-font', weight: '700' });

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'FORSA | Discover Your Next Opportunity',
  description: 'Discover verified scholarships, internships, jobs, courses, and educational opportunities tailored to your future.',
  manifest: '/manifest.webmanifest',
  applicationName: 'FORSA',
  appleWebApp: { capable: true, title: 'FORSA', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/favicon.ico?v=4', sizes: '16x16 32x32 48x48 64x64 128x128 256x256', type: 'image/x-icon' },
      { url: '/favicon-32x32.png?v=4', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-48x48.png?v=4', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96x96.png?v=4', sizes: '96x96', type: 'image/png' },
      { url: '/favicon.svg?v=4', type: 'image/svg+xml' },
      { url: '/favicon-transparent.png?v=4', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico?v=4',
    apple: [{ url: '/apple-touch-icon.png?v=4', sizes: '180x180', type: 'image/png' }],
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
const initTheme = "try{var a=localStorage.getItem('forsa-appearance');if(a==='purple')a='dark';if(!['system','light','dark'].includes(a))a='system';document.documentElement.dataset.theme=a==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):a;var q=new URLSearchParams(location.search).get('lang');var l=q==='ar'||q==='en'?q:localStorage.getItem('forsa-language');if(l==='ar'||l==='en'){document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'}}catch(e){}try{var mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);var standalone=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;if(mobile&&standalone)document.documentElement.dataset.forsaInstalled='true'}catch(e){}";
export default function Layout({ children }) {
  return <html lang="en" className={`${platformFont.variable} ${brandLatinFont.variable} ${brandArabicFont.variable}`} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: initTheme }} /></head><body><AppLaunchExperience />{children}<SocialFollowModal /></body></html>;
}

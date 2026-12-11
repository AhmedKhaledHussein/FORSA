import './globals.css';
import './experience.css';
import './pwa.css';
import './notifications.css';
import './auth.css';
export const metadata={title:'FORSA | فرصة',description:'Discover verified opportunities for your next step.',manifest:'/manifest.webmanifest',applicationName:'FORSA',appleWebApp:{capable:true,title:'FORSA',statusBarStyle:'default'},icons:{icon:[{url:'/pwa/favicon-light.svg',media:'(prefers-color-scheme: light)'},{url:'/pwa/favicon-dark.svg',media:'(prefers-color-scheme: dark)'},{url:'/pwa/favicon.ico'}],apple:'/pwa/apple-touch-icon.png'}};
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:[{media:'(prefers-color-scheme: light)',color:'#FFFFFF'},{media:'(prefers-color-scheme: dark)',color:'#0A0910'}]};
const initTheme="try{var a=localStorage.getItem('forsa-appearance');if(!['system','light','dark','purple'].includes(a))a='system';document.documentElement.dataset.theme=a==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):a;var l=localStorage.getItem('forsa-language');if(l==='ar'||l==='en'){document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'}}catch(e){}";
export default function Layout({children}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:initTheme}}/></head><body>{children}</body></html>}

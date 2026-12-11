import './globals.css';
import './experience.css';
export const metadata={title:'FORSA | فرصة',description:'Discover verified opportunities for your next step.',icons:{icon:'/brand/symbol.svg'}};
const initTheme="try{var a=localStorage.getItem('forsa-appearance');if(!['system','light','dark','purple'].includes(a))a='system';document.documentElement.dataset.theme=a==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):a}catch(e){}";
export default function Layout({children}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:initTheme}}/></head><body>{children}</body></html>}
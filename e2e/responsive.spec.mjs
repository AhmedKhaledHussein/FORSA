import {test,expect} from '@playwright/test';
const widths=[320,360,375,390,393,414,430,480,768,1024,1280,1440,1920];
const publicPages=['/','/opportunities','/about','/contact','/for-business','/tools','/tools/cv-builder','/login','/register','/faq','/countries','/organizations'];
for(const width of widths)for(const lang of ['en','ar'])test('responsive public '+width+' '+lang,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.addInitScript(({lang,width})=>{localStorage.setItem('forsa-language',lang);localStorage.setItem('forsa-appearance',width%2?'dark':'light')},{lang,width});
 for(const route of publicPages){
  await page.goto(route,{waitUntil:'domcontentloaded'});await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('main')).toBeVisible();
  const size=await page.evaluate(()=>({actual:document.documentElement.scrollWidth,viewport:innerWidth}));
  expect(size.actual,route+' '+width+' '+lang).toBeLessThanOrEqual(size.viewport+2);
 }
});
test('PWA manifest, service worker, offline page and generated icons',async({page,request})=>{
 const response=await request.get('/manifest.webmanifest');expect(response.ok()).toBeTruthy();const manifest=await response.json();expect(manifest.id).toBe('/');expect(manifest.display).toBe('standalone');
 for(const icon of manifest.icons){const r=await request.get(icon.src);expect(r.ok()).toBeTruthy();expect(r.headers()['content-type']).toContain('image/png')}
 await page.goto('/');await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBeTruthy();
 await expect(page.locator('link[rel=manifest]')).toHaveCount(1);
 const fallback=await page.evaluate(async()=>{
  const response=await caches.match('/offline.html');
  return response?{status:response.status,html:await response.text()}:null;
 });
 expect(fallback?.status).toBe(200);
 expect(fallback?.html).toContain("You're offline");
});
test('system and purple appearance, mobile dock and guest protected route',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'dark'});await page.addInitScript(()=>localStorage.setItem('forsa-appearance','system'));await page.goto('/');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await expect(page.locator('.forsa-glisse-tabbar:not([inert])')).toBeVisible();await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-theme','light');await page.goto('/workspace/notifications');await expect(page.getByRole('heading',{name:'Sign in to continue'})).toBeVisible();
});

// The selection must sit on the selected tab in both directions: Glisse itself only lays it out from the left.
const selectionOffset=dock=>dock.evaluate(bar=>Math.abs(bar.querySelector('.lg-tab[data-selected]').getBoundingClientRect().x-bar.querySelector('.lg-tab-tint').getBoundingClientRect().x));
for(const lang of ['en','ar'])test('glass dock moves its selection to the open page in '+lang.toUpperCase(),async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(lang=>{localStorage.setItem('forsa-language',lang);localStorage.setItem('forsa-appearance','dark');localStorage.setItem('forsa-social-follow-visits-v1','3');sessionStorage.setItem('forsa-social-follow-session-v1','1')},lang);
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const dock=page.locator('.forsa-glisse-tabbar:not([inert])');
 await expect(dock).toBeVisible();
 await expect.poll(()=>selectionOffset(dock)).toBeLessThan(2);
 const explore=dock.getByRole('tab',{name:lang==='ar'?'استكشف':'Explore'});
 await explore.click();
 await expect(page).toHaveURL(/\/opportunities/);
 await expect(explore).toHaveAttribute('aria-selected','true');
 await expect.poll(()=>selectionOffset(dock)).toBeLessThan(2);
 await page.mouse.wheel(0,700);
 await expect(page.locator('.mobile-dock')).toHaveClass(/mobile-dock-compact/);
});

for(const lang of ['en','ar'])test('finger-driven glass dock selection works in '+lang.toUpperCase(),async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(lang=>{localStorage.setItem('forsa-language',lang);localStorage.setItem('forsa-appearance','dark');localStorage.setItem('forsa-social-follow-visits-v1','3');sessionStorage.setItem('forsa-social-follow-session-v1','1')},lang);
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const dock=page.locator('.forsa-glisse-tabbar:not([inert])');
 await expect(dock).toBeVisible();
 const home=dock.getByRole('tab',{name:lang==='ar'?'الرئيسية':'Home'});
 const explore=dock.getByRole('tab',{name:lang==='ar'?'استكشف':'Explore'});
 await expect(home).toHaveAttribute('aria-selected','true');
 const start=await home.boundingBox();
 const target=await explore.boundingBox();
 expect(start).not.toBeNull();
 expect(target).not.toBeNull();
 const sx=start.x+start.width/2,sy=start.y+start.height/2;
 const tx=target.x+target.width/2,ty=target.y+target.height/2;
 await page.mouse.move(sx,sy);
 await page.mouse.down();
 await page.mouse.move((sx+tx)/2,(sy+ty)/2,{steps:5});
 await page.mouse.move(tx,ty,{steps:8});
 await page.mouse.up();
 await expect(explore).toHaveAttribute('aria-selected','true');
});

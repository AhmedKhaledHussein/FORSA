export const paths={home:'/',explore:'/opportunities',dashboard:'/workspace', 'workspace-explore':'/workspace/explore','for-you':'/workspace/recommendations',saved:'/workspace/saved',applications:'/workspace/applications',calendar:'/workspace/calendar',profile:'/workspace/profile',settings:'/workspace/settings',help:'/workspace/help',notifications:'/workspace/notifications',onboarding:'/onboarding',auth:'/login',admin:'/admin','admin-opportunities':'/admin/opportunities','admin-review':'/admin/review','admin-categories':'/admin/categories','admin-organizations':'/admin/organizations','admin-countries':'/admin/countries','admin-sources':'/admin/sources','admin-users':'/admin/users','admin-roles':'/admin/roles','admin-homepage':'/admin/homepage','admin-audit':'/admin/audit','admin-reports':'/admin/reports','admin-health':'/admin/health','admin-eligibility':'/admin/eligibility','admin-courses':'/admin/courses',countries:'/countries',organizations:'/organizations',about:'/about',faq:'/faq',contact:'/contact',business:'/for-business',tools:'/tools','cv-builder':'/tools/cv-builder',privacy:'/privacy',terms:'/terms',learn:'/learn',detail:'/opportunities'};
export const categoryPaths={scholarship:'scholarships',internship:'internships',job:'jobs',course:'courses',program:'programs',competition:'competitions'};
export const authPaths={login:'/login',signup:'/register',reset:'/forgot-password',update:'/reset-password',verify:'/verify-email'};
export function resolveRoute(path='/'){
 const [pathname,search='']=path.split('?');const clean=pathname.replace(/\/$/,'')||'/';const q=new URLSearchParams(search);
 const auth=Object.entries(authPaths).find(([,v])=>v===clean);if(auth)return {page:'auth',mode:auth[0]};
 const category=Object.entries(categoryPaths).find(([,v])=>'/'+v===clean);if(category)return {page:'explore',category:category[0],query:q.get('q')||'',country:q.get('country')||''};
 if(/^\/opportunities\/[0-9a-f-]{36}$/i.test(clean))return {page:'detail',id:clean.split('/').pop()};
 if(clean.startsWith('/countries/')||clean.startsWith('/organizations/')){const isCountry=clean.startsWith('/countries/');let val;try{val=decodeURIComponent(clean.split('/').slice(2).join('/'))}catch{return {page:'not-found'}}return {page:'explore',country:isCountry?val:'',query:isCountry?'':val}}
 if(clean==='/feed')return {page:'home'};
 const found=Object.entries(paths).find(([k,v])=>k!=='detail'&&v===clean);
 return found?{page:found[0],category:q.get('category')||'',query:q.get('q')||'',country:q.get('country')||''}:{page:'not-found'};
}

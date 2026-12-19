import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {nextReleaseVersion} from '../lib/release-version.mjs';
await mkdir('public/pwa',{recursive:true});
const svg=await readFile('public/brand/symbol.svg','utf8');
const light=await readFile('public/brand/symbol-light.svg','utf8');
const star=svg.match(/<path fill="#F5F2FF" d="([^"]+)"/)?.[1];
if(!star)throw Error('Official brand star missing');
const render=async (size,mode,maskable=false)=>{const bg=mode==='light'?'#FFFFFF':'#0A0910';const art=mode==='light'?light:svg;const extent=Math.floor(size*(maskable?.56:.70));const layer=await sharp(Buffer.from(art),{density:Math.max(72,Math.ceil(extent/250*72)+12)}).resize(extent,extent,{fit:'contain',background:'#00000000'}).png().toBuffer();return sharp({create:{width:size,height:size,channels:4,background:bg}}).composite([{input:layer,gravity:'center'}]).png().toBuffer()};
// Root favicons are tightly cropped from the official SVG and retain full alpha transparency.
const renderTransparent=async size=>sharp(Buffer.from(svg),{density:512}).trim({background:{r:0,g:0,b:0,alpha:0},threshold:0}).resize(size-4,size-4,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).extend({top:2,bottom:2,left:2,right:2,background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
// Root favicons are tightly cropped from the official SVG and retain full alpha transparency.
for(const mode of ['light','dark']){
 for(const size of [192,512,1024,2048])await writeFile('public/pwa/icon-'+mode+'-'+size+'.png',await render(size,mode));
 for(const size of [192,512])await writeFile('public/pwa/maskable-icon-'+mode+'-'+size+'.png',await render(size,mode,true));
 await writeFile('public/pwa/apple-touch-icon-'+mode+'.png',await render(180,mode));
 await writeFile('public/pwa/favicon-'+mode+'.svg',mode==='light'?light:svg);
}
await writeFile('public/pwa/apple-touch-icon.png',await render(180,'dark'));
await writeFile('public/pwa/notification-icon.png',await render(192,'dark'));
const mono=svg.replace(/fill="url\(#(?:g|h)\)"/g,'fill="#FFFFFF"').replace('fill="#F5F2FF"','fill="#FFFFFF"');
await writeFile('public/pwa/monochrome-icon.svg',mono);
await writeFile('public/pwa/notification-badge.png',await sharp(Buffer.from(mono),{density:192}).resize(96,96,{fit:'contain',background:'#00000000'}).png().toBuffer());
await writeFile('public/pwa/icon.svg',svg);
// Build a standards-compliant multi-resolution ICO so crawlers and browsers can select a suitable raster size.
const icoSizes=[16,32,48,64,128,256];
const icoImages=await Promise.all(icoSizes.map(size=>renderTransparent(size)));
const icoHeader=Buffer.alloc(6+icoSizes.length*16);
icoHeader.writeUInt16LE(0,0);icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(icoSizes.length,4);
let icoOffset=icoHeader.length;
for(let i=0;i<icoSizes.length;i++){
 const size=icoSizes[i],data=icoImages[i],entry=6+i*16;
 icoHeader[entry]=size===256?0:size;icoHeader[entry+1]=size===256?0:size;
 icoHeader[entry+2]=0;icoHeader[entry+3]=0;icoHeader.writeUInt16LE(1,entry+4);icoHeader.writeUInt16LE(32,entry+6);
 icoHeader.writeUInt32LE(data.length,entry+8);icoHeader.writeUInt32LE(icoOffset,entry+12);icoOffset+=data.length;
}
const multiIco=Buffer.concat([icoHeader,...icoImages]);
await writeFile('public/pwa/favicon.ico',multiIco);
// Publish the same official FORSA symbol in conventional root paths used by browsers and link-preview crawlers.
await writeFile('public/favicon.ico',multiIco);
await writeFile('public/favicon.svg',svg);
await writeFile('public/favicon-transparent.png',await renderTransparent(512));
for(const size of [32,48,96])await writeFile('public/favicon-'+size+'x'+size+'.png',await renderTransparent(size));
await writeFile('public/apple-touch-icon.png',await render(180,'dark'));
const sw=await readFile('scripts/service-worker.template.js','utf8');
const hash=createHash('sha256').update(sw);
async function hashDirectory(dir){for(const item of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const path=dir+'/'+item.name;if(item.isDirectory())await hashDirectory(path);else if(item.isFile()&&path!=='lib/release.mjs')hash.update(path).update(await readFile(path))}}
for(const dir of ['app','lib','public/brand'])await hashDirectory(dir);
for(const path of ['package.json','next.config.mjs','public/manifest.webmanifest','public/offline.html','scripts/generate-pwa-assets.mjs','scripts/generate-pwa-release-manifest.mjs'])hash.update(path).update(await readFile(path));
const version=hash.digest('hex').slice(0,16);
// `--dev` (npm run dev) makes the worker skip caching: dev reuses chunk URLs, so a cache-first worker would serve stale code.
const devMode=process.argv.includes('--dev');
const releasePackage=JSON.parse(await readFile('package.json','utf8'));
// Vercel builds continue from the version that is live; elsewhere package.json is used as is.
const liveSite=process.env.VERCEL?(process.env.NEXT_PUBLIC_SITE_URL||(process.env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:'')):'';
async function readLive(){
 if(!liveSite)return null;
 for(let attempt=0;attempt<3;attempt++){
  try{const response=await fetch(new URL('/app-version.json',liveSite),{cache:'no-store',signal:AbortSignal.timeout(6000)});if(response.ok)return await response.json()}catch{}
 }
 console.warn('FORSA release: the live version could not be read; using '+releasePackage.version);
 return null;
}
const live=await readLive();
const releaseVersion=nextReleaseVersion({base:releasePackage.version,live:live?.version,sameBuild:live?.build===version});
const releaseNotes=JSON.parse(await readFile('release-notes.json','utf8'));
// Notes that are already live describe an earlier release; a routine fix gets none of its own.
const notesId=createHash('sha256').update(JSON.stringify(releaseNotes)).digest('hex').slice(0,12);
const notes=live&&live.notesId===notesId&&live.build!==version?null:releaseNotes;
const worker=sw.replaceAll('__BUILD_VERSION__',version).replaceAll('__APP_VERSION__',releaseVersion).replace('__DEV_MODE__',String(devMode));
await writeFile('public/sw.js',worker);
console.log('FORSA PWA assets generated from official SVGs: '+releaseVersion+' ('+version+')');
await writeFile('public/app-version.json',JSON.stringify({version:releaseVersion,build:version,updatedAt:new Date().toISOString(),notesId,notes},null,2)+'\n');
await writeFile('lib/release.mjs','export const RELEASE_VERSION = '+JSON.stringify(releaseVersion)+';\nexport const RELEASE_BUILD = '+JSON.stringify(version)+';\n');

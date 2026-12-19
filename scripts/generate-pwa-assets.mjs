import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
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
const releaseVersion=releasePackage.version;
const worker=sw.replaceAll('__BUILD_VERSION__',version).replaceAll('__APP_VERSION__',releaseVersion).replace('__DEV_MODE__',String(devMode));
await writeFile('public/sw.js',worker);
console.log('FORSA PWA assets generated from official SVGs: '+releaseVersion+' ('+version+')');
await writeFile('public/app-version.json',JSON.stringify({version:releaseVersion,build:version,updatedAt:new Date().toISOString()},null,2)+'\n');
await writeFile('lib/release.mjs','export const RELEASE_VERSION = '+JSON.stringify(releaseVersion)+';\nexport const RELEASE_BUILD = '+JSON.stringify(version)+';\n');

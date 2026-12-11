import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
await mkdir('public/pwa',{recursive:true});
const svg=await readFile('public/brand/symbol.svg','utf8');
const light=await readFile('public/brand/symbol-light.svg','utf8');
const star=svg.match(/<path fill="#F5F2FF" d="([^"]+)"/)?.[1];
if(!star)throw Error('Official brand star missing');
const render=async (size,mode,maskable=false)=>{const bg=mode==='light'?'#FFFFFF':'#0A0910';const art=mode==='light'?light:svg;const extent=Math.floor(size*(maskable?.56:.70));const layer=await sharp(Buffer.from(art),{density:Math.max(72,Math.ceil(extent/250*72)+12)}).resize(extent,extent,{fit:'contain',background:'#00000000'}).png().toBuffer();return sharp({create:{width:size,height:size,channels:4,background:bg}}).composite([{input:layer,gravity:'center'}]).png().toBuffer()};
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
const ico=await render(48,'dark');const header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header[6]=48;header[7]=48;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(ico.length,14);header.writeUInt32LE(22,18);await writeFile('public/pwa/favicon.ico',Buffer.concat([header,ico]));
// Publish standard root-level icons for browsers and social crawlers that request /favicon.ico directly.
await writeFile('public/favicon.ico',Buffer.concat([header,ico]));
await writeFile('public/favicon.svg',svg);
await writeFile('public/apple-touch-icon.png',await render(180,'dark'));
const sw=await readFile('scripts/service-worker.template.js','utf8');
const hash=createHash('sha256').update(sw);
async function hashDirectory(dir){for(const item of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const path=dir+'/'+item.name;if(item.isDirectory())await hashDirectory(path);else if(item.isFile())hash.update(path).update(await readFile(path))}}
for(const dir of ['app','lib','public/brand'])await hashDirectory(dir);
for(const path of ['package.json','next.config.mjs','public/manifest.webmanifest','public/offline.html','scripts/generate-pwa-assets.mjs'])hash.update(path).update(await readFile(path));
const version=hash.digest('hex').slice(0,16);
await writeFile('public/sw.js',sw.replace('__BUILD_VERSION__',version));
console.log('FORSA PWA assets generated from official SVGs: '+version);

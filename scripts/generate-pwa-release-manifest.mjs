import {readdir,stat,readFile,writeFile} from 'node:fs/promises';
import {join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';

const staticRoot='.next/static';
const assetPattern=/\.(?:js|css|woff2?|ttf|otf|png|svg|webp|avif|jpe?g)$/i;
async function walk(directory){
 const entries=(await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name));
 const files=[];
 for(const entry of entries){
  const fullPath=join(directory,entry.name);
  if(entry.isDirectory())files.push(...await walk(fullPath));
  else if(entry.isFile()&&assetPattern.test(entry.name)&&!entry.name.endsWith('.map'))files.push(fullPath);
 }
 return files;
}
const release=JSON.parse(await readFile('public/app-version.json','utf8'));
if(!release.version||!release.build)throw new Error('The app version file is missing release metadata');
const paths=await walk(staticRoot);
const assets=[];
for(const filePath of paths){
 const info=await stat(filePath);
 if(!info.isFile()||info.size<=0)continue;
 const relativePath=relative(staticRoot,filePath).split(sep).join('/');
 const content=await readFile(filePath);
 assets.push({url:'/_next/static/'+relativePath,size:info.size,sha256:createHash('sha256').update(content).digest('hex')});
}
assets.sort((a,b)=>a.url.localeCompare(b.url));
if(!assets.length)throw new Error('No production static assets were found for the update manifest');
const totalBytes=assets.reduce((sum,asset)=>sum+asset.size,0);
const manifest={schemaVersion:2,version:release.version,build:release.build,updatedAt:release.updatedAt,notes:release.notes||null,assetCount:assets.length,totalBytes,assets};
await writeFile('public/update-manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('FORSA update manifest: '+assets.length+' SHA-256 verified assets, '+totalBytes+' bytes');

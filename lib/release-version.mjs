// The number people see in the app. Nobody has to remember to raise it: each production build
// asks the live site which version it is running and publishes the next one. Raising the
// version in package.json (for a bigger release) always wins.
const parse=value=>{const match=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(value||'').trim());return match?match.slice(1).map(Number):null};
const newer=(a,b)=>{for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];return false};
export function nextReleaseVersion({base,live,sameBuild=false}){
 const declared=parse(base),running=parse(live);
 if(!declared)throw new Error('package.json needs a version such as 1.2.3');
 if(!running||newer(declared,running))return declared.join('.');
 return (sameBuild?running:[running[0],running[1],running[2]+1]).join('.');
}

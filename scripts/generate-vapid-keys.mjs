import {createECDH,randomBytes} from 'node:crypto';import {writeFileSync} from 'node:fs';
const [subject,origin]=process.argv.slice(2);
if(!subject||!/^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$|^https:\/\/[^\s]+$/.test(subject)||!origin||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Use a verified mailto/HTTPS contact and exact HTTPS production origin');
const key=createECDH('prime256v1');key.generateKeys();
const contents=['FORSA_VAPID_PUBLIC_KEY='+key.getPublicKey().toString('base64url'),'FORSA_VAPID_PRIVATE_KEY='+key.getPrivateKey().toString('base64url'),'FORSA_VAPID_SUBJECT='+subject,'FORSA_ALLOWED_ORIGINS='+origin,'FORSA_CRON_SECRET='+randomBytes(32).toString('hex')].join('\n')+'\n';
writeFileSync('.env.forsa-push',contents,{flag:'wx',mode:0o600});console.log('Created .env.forsa-push securely. Upload through the authorized Supabase secrets interface. Keep it out of Git.');

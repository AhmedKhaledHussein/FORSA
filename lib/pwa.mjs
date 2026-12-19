export const CACHE_PREFIX='forsa-static-';
export function safeDestination(path){return typeof path==='string'&&path.startsWith('/')&&!path.startsWith('//')&&!/[\\\\\u0000-\u001f]/.test(path)&&path.length<=512?path:'/workspace/notifications'}
export function detectInstalled(){return typeof window!=='undefined'&&(['standalone','fullscreen','minimal-ui','window-controls-overlay'].some(mode=>window.matchMedia('(display-mode: '+mode+')').matches)||window.navigator.standalone===true)}
export function base64UrlBytes(value){const s=String(value).replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0))}
export function normalizeAppVersion(value){const raw=String(value??'').trim().replace(/^v/i,'');if(!raw||raw==='—')return '—';const match=raw.match(/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?:\+[0-9A-Za-z.-]+)?$/);return match?.[1]||'—'}

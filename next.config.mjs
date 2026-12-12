const isDev=process.env.NODE_ENV!=='production';
const supabase=(()=>{try{return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||'').origin}catch{return ''}})();
const csp=[
 "default-src 'self'",
 "script-src 'self' 'unsafe-inline'"+(isDev?" 'unsafe-eval'":''),
 "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
 "font-src 'self' data: https://fonts.gstatic.com",
 "img-src 'self' data: blob:"+(supabase?' '+supabase:''),
 "connect-src 'self'"+(supabase?' '+supabase+' '+supabase.replace('https://','wss://'):'')+(isDev?' ws: http://localhost:*':''),
 "worker-src 'self'",
 "manifest-src 'self'",
 "frame-src 'none'",
 "frame-ancestors 'none'",
 "object-src 'none'",
 "base-uri 'self'",
 "form-action 'self'",
 ...(isDev?[]:['upgrade-insecure-requests']),
].join('; ');
const securityHeaders=[
 {key:'Content-Security-Policy',value:csp},
 {key:'X-Frame-Options',value:'DENY'},
 {key:'X-Content-Type-Options',value:'nosniff'},
 {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
 {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'},
 {key:'Cross-Origin-Opener-Policy',value:'same-origin'},
];
const config={async headers(){return [{source:'/:path*',headers:securityHeaders},{source:'/sw.js',headers:[{key:'Cache-Control',value:'no-cache, no-store, must-revalidate'},{key:'Service-Worker-Allowed',value:'/'},{key:'X-Content-Type-Options',value:'nosniff'}]},{source:'/manifest.webmanifest',headers:[{key:'Cache-Control',value:'no-cache'},{key:'Content-Type',value:'application/manifest+json'}]},{source:'/favicon.ico',headers:[{key:'Cache-Control',value:'public, max-age=3600, stale-while-revalidate=86400'},{key:'X-Content-Type-Options',value:'nosniff'}]},{source:'/favicon-:size.png',headers:[{key:'Cache-Control',value:'public, max-age=3600, stale-while-revalidate=86400'},{key:'X-Content-Type-Options',value:'nosniff'}]},{source:'/favicon.svg',headers:[{key:'Cache-Control',value:'public, max-age=3600, stale-while-revalidate=86400'},{key:'X-Content-Type-Options',value:'nosniff'}]},{source:'/apple-touch-icon.png',headers:[{key:'Cache-Control',value:'public, max-age=3600, stale-while-revalidate=86400'},{key:'X-Content-Type-Options',value:'nosniff'}]}]}};export default config;

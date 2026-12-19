'use client';

export function AdminIcon({name='grid',size=18}){
 const common={fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round'};
 const shapes={
  home:<><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/></>,
  bars:<><path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/></>,
  bookmark:<path d="M6 4h12v17l-6-4-6 4z"/>,
  grid:<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  briefcase:<><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/></>,
  review:<><path d="m5 12 4 4L19 6"/><path d="M21 12a9 9 0 1 1-5.6-8.35"/></>,
  database:<><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></>,
  tags:<><path d="M20 13 11 22 2 13V4h9l9 9Z"/><circle cx="7" cy="9" r="1"/></>,
  building:<><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M10 21v-3h4v3"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></>,
  language:<><path d="M3 5h12M9 3v2m3 0c-.3 5-3.2 8.8-8 11m2-7c1.3 2.7 3.8 5.1 7 7"/><path d="m14 21 4-10 4 10m-6.5-3h5"/></>,
  key:<><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9 2 2-2 2-2-2-2 2 2 2-5 5"/></>,
  send:<><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
  save:<><path d="M4 3h14l3 3v15H3V3zM7 3v6h10V3M7 21v-8h10v8"/></>,
  'eye-off':<><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.2 3.8M6.2 6.2C3.5 8.1 2 12 2 12s3.6 7 10 7c1.1 0 2.1-.2 3-.5"/></>,
  eye:<><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></>,
  rocket:<><path d="M14 4c3-2 6-2 8-2 0 2 0 5-2 8l-7 7-6-6 7-7ZM7 11l-4 1-1 5 5-1m6 1-1 4-5 1 1-4M7 17l-3 3m11-13h.01"/></>,
  trash:<><path d="M3 6h18m-2 0-1 15H6L5 6m3 0V3h8v3M10 10v7m4-7v7"/></>,
  graduation:<><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c4 3 8 3 12 0v-5m4-2v7"/></>,
  book:<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M4 6v16m4-15h8m-8 4h8"/></>,
  archive:<><path d="M3 4h18v4H3z"/><path d="M5 8v12h14V8"/><path d="M10 12h4"/></>,
  copy:<><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  'chevron-down':<path d="m6 9 6 6 6-6"/>,
  'chevron-up':<path d="m6 15 6-6 6 6"/>,
  sliders:<><path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
  brain:<><path d="M12 4a3 3 0 0 0-5.8 1.2A3.5 3.5 0 0 0 4 11a3.5 3.5 0 0 0 2 6.1A3 3 0 0 0 12 19V4Zm0 0a3 3 0 0 1 5.8 1.2A3.5 3.5 0 0 1 20 11a3.5 3.5 0 0 1-2 6.1A3 3 0 0 1 12 19V4Z"/><path d="M8 9h2m4 3h2M8 15h2"/></>,
  users:<><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
  shield:<><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  flag:<><path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  panels:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M9 9h12"/></>,
  chart:<><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/></>,
  history:<><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5m4-1v5l4 2"/></>,
  activity:<><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="M10.3 3h3.4l.5 2.6 1.7.9 2.5-.8 1.7 2.9-2 1.8v2.2l2 1.8-1.7 2.9-2.5-.8-1.7.9-.5 2.6h-3.4l-.5-2.6-1.7-.9-2.5.8-1.7-2.9 2-1.8v-2.2l-2-1.8 1.7-2.9 2.5.8 1.7-.9.5-2.6Z"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  refresh:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></>,
  check:<><path d="m5 12 4 4L19 6"/></>,
  alert:<><path d="M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></>,
  external:<><path d="M14 4h6v6m0-6-9 9"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
  close:<><path d="m18 6-12 12M6 6l12 12"/></>,
  chevron:<path d="m9 18 6-6-6-6"/>,
  filter:<><path d="M4 5h16M7 12h10m-7 7h4"/></>,
  headset:<><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.7-2 2.5-5 2.5"/></>,
  plus:<path d="M12 5v14M5 12h14"/>,
  download:<><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v3h16v-3"/></>,
  layers:<><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></>,
  loader:<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1"/>,
  'check-circle':<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
  user:<><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-1.5A5.5 5.5 0 0 1 10.5 14h3a5.5 5.5 0 0 1 5.5 5.5V21"/></>,
  sort:<path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/>,
  more:<><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  target:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  smile:<><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></>,
  trend:<path d="M7 17 17 7m0 0H9m8 0v8"/>,
  folder:<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>,
  phone:<><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/></>,
  send:<><path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4 18-7Z"/></>,
  file:<><path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></>,
  list:<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>,
  spark:<><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></>
 };
 shapes.help=<><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1-1.9 1.4-1.9 3"/><path d="M12 17.5h.01"/></>;
 shapes.system=<><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>;
 shapes.light=<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>;
 shapes.dark=<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>;
 shapes.sparkles=shapes.spark;
 shapes.dashboard=shapes.grid;
 shapes.link=<><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.4l1-1"/></>;
 shapes.info=<><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/></>;
 shapes.lock=<><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></>;
 shapes.edit=<><path d="m15 5 4 4"/><path d="M4 20l4.2-.8L20 7.4 16.6 4 4.8 15.8 4 20Z"/><path d="M13.5 6.5 17.5 10.5"/></>;
 shapes['map-pin']=<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>;
 shapes.trophy=<><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4M12 14v5m-4 2h8m-7-2h6"/></>;
 shapes.medal=<><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1 7 4.5-2.5 4.5 2.5-1-7"/><path d="m10 9 1.4 1.4L14.5 7"/></>;
 shapes.compass=<><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.3 5.2-4.7 1.8 1.8-4.7 5.2-2.3Z"/></>;
 shapes.chevron=<path d="m6 9 6 6 6-6"/>;
 shapes.graduate=shapes.graduation;
 shapes.logout=<><path d="M10 4H5v16h5m3-13 5 5-5 5m-5-5h13"/></>;
 shapes.arrow=<path d="M4 12h15m-6-6 6 6-6 6"/>;
 shapes.mail=<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></>;
 shapes.download=<><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>;
 shapes.circle=<circle cx="12" cy="12" r="9"/>;
 if(!Object.prototype.hasOwnProperty.call(shapes,name))return null;return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{shapes[name]}</svg>;
}

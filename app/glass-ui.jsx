'use client';
import React,{useEffect,useRef,useState} from 'react';
import {Button,Switch} from 'glisse';

// FORSA's shared Liquid Glass controls. Every action goes through <Action>, so shape,
// height and colour are decided once (see liquid-glass.css) rather than per page.
export const Action=React.forwardRef(function Action({tone='glass',className='',...props},ref){
 return <Button ref={ref} variant={tone==='primary'?'filled':'glass'} destructive={tone==='danger'} className={('fx-action '+className).trim()} {...props}/>;
});

// Directional glyphs flip with the page's direction in CSS.
const Glyph=({d,size=18,className=''})=><svg className={'fx-directional '+className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
export const ArrowIcon=props=><Glyph d="M5 12h14m-6-6 6 6-6 6" {...props}/>;
export const BackIcon=props=><Glyph d="M19 12H5m6 6-6-6 6-6" {...props}/>;
export const NextIcon=props=><Glyph d="m9 5 7 7-7 7" {...props}/>;
export const PreviousIcon=props=><Glyph d="m15 5-7 7 7 7" {...props}/>;
export const ShareIcon=({size=18})=><svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4"/><path d="M7 10.5H6a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.5a2 2 0 0 0-2-2h-1"/></svg>;
export const BookmarkIcon=({size=20,filled=false})=><svg width={size} height={size} viewBox="0 0 24 24" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6.5 3.5h11a1 1 0 0 1 1 1V20.5L12 16l-6.5 4.5V4.5a1 1 0 0 1 1-1Z"/></svg>;

// A setting that is on or off: a labelled row with the glass switch at its end.
export function SwitchRow({checked,onChange,disabled,children,className=''}){
 const id=React.useId();
 return <div className={('fx-switch-row '+className).trim()} data-disabled={disabled?'':undefined}><span id={id}>{children}</span><Switch aria-labelledby={id} checked={!!checked} disabled={disabled} onCheckedChange={onChange}/></div>;
}

// Horizontal shelf. Arrows float over its edges on desktop and hide where there is nothing
// further to show; touch screens swipe.
export function GlassRail({children,label,variant='',t}){
 // The home page has a dozen shelves: each one mounts its cards as the reader gets near it.
 const wrap=useRef(null),[near,setNear]=useState(false);
 useEffect(()=>{
  if(typeof IntersectionObserver==='undefined'){setNear(true);return}
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setNear(true);observer.disconnect()}},{rootMargin:'700px 0px'});
  observer.observe(wrap.current);return()=>observer.disconnect();
 },[]);
 const rail=useRef(null),[edge,setEdge]=useState({start:true,end:true});
 useEffect(()=>{
  const el=rail.current;if(!el)return;
  let frame=0;
  const sync=()=>{frame=0;const at=Math.abs(el.scrollLeft),room=el.scrollWidth-el.clientWidth;setEdge(old=>{const next={start:at<8,end:at>room-8};return old.start===next.start&&old.end===next.end?old:next})};
  const queue=()=>{if(!frame)frame=requestAnimationFrame(sync)};
  sync();el.addEventListener('scroll',queue,{passive:true});
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(queue):null;observer?.observe(el);
  return()=>{el.removeEventListener('scroll',queue);observer?.disconnect();if(frame)cancelAnimationFrame(frame)};
 },[children,near]);
 const move=direction=>{const el=rail.current;el?.scrollBy({left:direction*(getComputedStyle(el).direction==='rtl'?-1:1)*Math.max(el.clientWidth*.75,180),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
 return <div className={near?'rail-wrap':'rail-wrap rail-waiting'} ref={wrap}>{near&&<>
  <Action className="rail-arrow rail-arrow--previous" hidden={edge.start} aria-label={t('Previous','السابق')} icon={<PreviousIcon/>} onClick={()=>move(-1)}/>
  <div className={`home-rail ${variant}`} ref={rail} role="group" aria-label={label} tabIndex={0}>{children}</div>
  <Action className="rail-arrow rail-arrow--next" hidden={edge.end} aria-label={t('Next','التالي')} icon={<NextIcon/>} onClick={()=>move(1)}/></>}
 </div>;
}

// Bending the live page is most of what glass costs: on a slow phone it cuts scrolling to a
// third of its frames. While the page moves, glass keeps its frost, tint and rim; the bend
// comes back as soon as it rests.
export function useSteadyScroll(){
 useEffect(()=>{
  const root=document.documentElement;let timer=0;
  const rest=()=>{timer=0;root.removeAttribute('data-glisse-refraction')};
  const moving=()=>{if(!timer)root.setAttribute('data-glisse-refraction','off');clearTimeout(timer);timer=setTimeout(rest,180)};
  window.addEventListener('scroll',moving,{passive:true});
  return()=>{window.removeEventListener('scroll',moving);clearTimeout(timer);rest()};
 },[]);
}

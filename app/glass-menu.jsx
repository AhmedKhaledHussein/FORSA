'use client';
import React,{useCallback,useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Glass} from 'glisse';
import {AdminIcon} from './admin-icon';

// Frost, tint and lit rim only: bending the page behind a card this large is what made menus
// slow to open on phones.
// Every menu and drop-down list in FORSA opens through this layer. It lives on <body>, not in
// the header or card that opened it: those blur their own backdrop, and glass nested inside
// them can only see their background, so it comes out flat instead of showing the page.
export function GlassLayer({anchor,onClose,children,className='',matchWidth=false,...props}){
 const card=useRef(null),[box,setBox]=useState(null),close=useRef(onClose);
 useEffect(()=>{close.current=onClose});
 useLayoutEffect(()=>{
  const place=()=>{
   const trigger=anchor.current,el=card.current;if(!trigger||!el)return;
   const r=trigger.getBoundingClientRect(),view=window.visualViewport,vw=document.documentElement.clientWidth,vh=view?.height||window.innerHeight,gap=8,edge=10;
   const rtl=getComputedStyle(trigger).direction==='rtl',width=matchWidth?Math.max(r.width,200):el.offsetWidth,natural=el.scrollHeight;
   const below=vh-r.bottom-gap-edge,above=r.top-gap-edge,up=below<Math.min(natural,240)&&above>below;
   // Grow from the trigger's reading edge unless that would leave the screen.
   let left=rtl?r.right-width:r.left;if(left<edge)left=r.left;if(left+width>vw-edge)left=r.right-width;
   left=Math.max(edge,Math.min(left,vw-width-edge));
   setBox({left,width:matchWidth?width:undefined,maxHeight:Math.max(120,Math.min(up?above:below,matchWidth?400:600)),...(up?{bottom:window.innerHeight-r.top+gap}:{top:r.bottom+gap}),transformOrigin:`${r.left+r.width/2-left}px ${up?'100%':'0%'}`});
  };
  place();
  const outside=e=>{if(!card.current?.contains(e.target)&&!anchor.current?.contains(e.target))close.current(false)};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();close.current(true)}else if(e.key==='Tab')close.current(false)};
  const scrolled=e=>{if(!card.current?.contains(e.target))place()};
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);
  window.addEventListener('resize',place);window.addEventListener('scroll',scrolled,true);window.visualViewport?.addEventListener('resize',place);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',place);window.removeEventListener('scroll',scrolled,true);window.visualViewport?.removeEventListener('resize',place)};
 },[anchor,matchWidth]);
 // Keep what happens in the list out of the form, dialog or card it was opened from.
 const own=e=>e.stopPropagation();
 return createPortal(<Glass ref={card} variant="regular" className={('fx-menu '+className).trim()} style={{position:'fixed',visibility:box?'visible':'hidden',...box}} data-glisse-refraction="off" onClick={own} onPointerDown={own} onKeyDown={own} {...props}>{children}</Glass>,document.body);
}

// A button that opens a list of actions. `items`: {key,icon,label,onSelect,danger,checked} or 'separator'.
export function GlassMenu({label,trigger,items,header,className='',triggerProps={},as:Trigger='button'}){
 const [open,setOpen]=useState(false),button=useRef(null),list=useRef(null);
 const close=useCallback(back=>{setOpen(false);if(back)button.current?.focus()},[]);
 useEffect(()=>{if(open)requestAnimationFrame(()=>(list.current?.querySelector('[aria-checked=true]')||list.current?.querySelector('button'))?.focus({preventScroll:true}))},[open]);
 const move=e=>{
  const all=[...list.current.querySelectorAll('button:not(:disabled)')],at=all.indexOf(document.activeElement);
  const to={ArrowDown:(at+1)%all.length,ArrowUp:(at-1+all.length)%all.length,Home:0,End:all.length-1}[e.key];
  if(to!==undefined){e.preventDefault();all[to].focus()}
 };
 return <span className={('fx-menu-root '+className).trim()}>
  <Trigger ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} {...triggerProps} onClick={()=>setOpen(v=>!v)}>{typeof trigger==='function'?trigger(open):trigger}</Trigger>
  {open&&<GlassLayer anchor={button} onClose={close}><div ref={list} role="menu" aria-label={label} onKeyDown={move}>{header}{items.filter(Boolean).map((item,i)=>item==='separator'?<hr key={'s'+i}/>:<button type="button" key={item.key||item.label} role={item.checked===undefined?'menuitem':'menuitemradio'} aria-checked={item.checked} disabled={item.disabled} className={'fx-menu-item '+(item.danger?'is-danger':'')} onClick={()=>{close(true);item.onSelect()}}>{item.icon&&<AdminIcon name={item.icon} size={19}/>}<span>{item.label}</span>{item.checked&&<AdminIcon name="check" size={17}/>}</button>)}</div></GlassLayer>}
 </span>;
}

// Drop-in for <select>: takes the same <option> children, value, name, required and onChange.
const optionsOf=children=>React.Children.toArray(children).flatMap(node=>!React.isValidElement(node)?[]:node.type==='option'?[{value:String(node.props.value??React.Children.toArray(node.props.children).join('')),label:React.Children.toArray(node.props.children).join(''),disabled:node.props.disabled}]:optionsOf(node.props.children));
export function GlassSelect({value,onChange,children,className='',disabled,name,required,id,'aria-label':label,...props}){
 const options=useMemo(()=>optionsOf(children),[children]),current=String(value??''),chosen=options.find(o=>o.value===current)||options.find(o=>!o.value);
 const [open,setOpen]=useState(false),[active,setActive]=useState(0),button=useRef(null),list=useRef(null),typed=useRef({text:'',at:0}),listId=useId();
 const close=useCallback(back=>{setOpen(false);if(back)button.current?.focus({preventScroll:true})},[]);
 const show=()=>{setActive(Math.max(0,options.findIndex(o=>o.value===current)));setOpen(true)};
 const pick=option=>{if(!option||option.disabled)return;close(true);if(option.value!==current)onChange?.({target:{value:option.value,name},currentTarget:{value:option.value,name}})};
 useEffect(()=>{if(open)list.current?.children[active]?.scrollIntoView({block:'nearest'})},[open,active]);
 const key=e=>{
  if(!open){if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){e.preventDefault();show()}return}
  const last=options.length-1,to={ArrowDown:Math.min(last,active+1),ArrowUp:Math.max(0,active-1),Home:0,End:last}[e.key];
  if(to!==undefined){e.preventDefault();setActive(to)}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(options[active])}
  else if(e.key.length===1){const now=Date.now(),text=(now-typed.current.at<700?typed.current.text:'')+e.key.toLowerCase();typed.current={text,at:now};const hit=options.findIndex(o=>o.label.toLowerCase().startsWith(text));if(hit>=0)setActive(hit)}
 };
 return <span className={('fx-select '+className).trim()} data-open={open?'':undefined}>
  <button {...props} ref={button} id={id} type="button" role="combobox" className="ghost fx-select-button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-required={required||undefined} aria-activedescendant={open?listId+active:undefined} disabled={disabled} onClick={()=>open?close(true):show()} onKeyDown={key}><span className={chosen?.value?'':'is-placeholder'}>{chosen?.label||'—'}</span><AdminIcon name="chevron-down" size={17}/></button>
  {/* Keeps native form submission and "please choose" validation working. */}
  {(required||name)&&<input className="fx-select-value" tabIndex={-1} aria-hidden="true" name={name} required={required} value={current} onChange={()=>{}} onFocus={()=>button.current?.focus()}/>}
  {open&&<GlassLayer anchor={button} onClose={close} matchWidth><div ref={list} id={listId} role="listbox" aria-label={label}>{options.map((option,i)=><div key={option.value+i} id={listId+i} role="option" aria-selected={option.value===current} aria-disabled={option.disabled||undefined} className={'fx-menu-item '+(i===active?'is-active':'')} onPointerMove={()=>i!==active&&setActive(i)} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(option)}><span>{option.label}</span>{option.value===current&&<AdminIcon name="check" size={17}/>}</div>)}</div></GlassLayer>}
 </span>;
}

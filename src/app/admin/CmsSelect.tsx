'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {FiCheck,FiChevronDown} from 'react-icons/fi';
import styles from './editor.module.css';
type Option={value:string;label:string};
export function CmsSelect({label,value,options,onChange,placeholder='Choose an option',disabled=false,showLabel=true}:{label:string;value:string;options:Option[];onChange:(v:string)=>void;placeholder?:string;disabled?:boolean;showLabel?:boolean}){
 const [open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const id=useId();
 const refs=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{
  if(!open)return;
  const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 function focusOption(index:number){requestAnimationFrame(()=>refs.current[index]?.focus());}
 function close(){setOpen(false);trigger.current?.focus();}
 return <div className={styles.customSelect} ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();close();}}}>
 {showLabel&&<span id={id+'-label'} className={styles.selectLabel}>{label}</span>}
 <button ref={trigger} type="button" className={styles.selectTrigger} aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} disabled={disabled||!options.length} onClick={()=>setOpen(o=>!o)} onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);focusOption(Math.max(0,options.findIndex(o=>o.value===value)));}}}>
 <span>{options.find(o=>o.value===value)?.label??placeholder}</span><FiChevronDown aria-hidden="true"/>
 </button>
 {open&&<div className={styles.selectMenu} id={id} role="listbox" aria-label={label}>{options.map((o,i)=><button type="button" key={o.value} ref={el=>{refs.current[i]=el;}} role="option" aria-selected={o.value===value} className={styles.selectOption} onClick={()=>{onChange(o.value);close();}} onKeyDown={e=>{let target=-1;if(e.key==='ArrowDown')target=(i+1)%options.length;if(e.key==='ArrowUp')target=(i+options.length-1)%options.length;if(e.key==='Home')target=0;if(e.key==='End')target=options.length-1;if(target>=0){e.preventDefault();focusOption(target);}}}><span>{o.label}</span>{o.value===value&&<FiCheck/>}</button>)}</div>}
 </div>;
}
